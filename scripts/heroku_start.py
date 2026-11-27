"""Start FastAPI and Next.js processes for Heroku single-dyno or split-app deployment."""

import importlib.util
import json
import os
import shutil
import signal
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
API_DIR = ROOT / "services" / "api"


def normalize_cors(env: dict[str, str]) -> None:
    """Ensure CORS_ORIGINS is a valid JSON list for pydantic-settings."""
    raw = env.get("CORS_ORIGINS", "").strip()
    if raw:
        if not raw.startswith("["):
            origins = [item.strip() for item in raw.split(",") if item.strip()]
            env["CORS_ORIGINS"] = json.dumps(origins)
        return

    site_origin = env.get("WAKEELNOW_SITE_ORIGIN", "").strip()
    if site_origin:
        env["CORS_ORIGINS"] = json.dumps([site_origin.rstrip("/")])
        return

    app_name = env.get("HEROKU_APP_NAME", "").strip()
    if app_name:
        env["CORS_ORIGINS"] = json.dumps([f"https://{app_name}.herokuapp.com"])


def wait_for_api(port: str, proc: subprocess.Popen[bytes], timeout: float = 25.0) -> None:
    """Wait until FastAPI responds on loopback health endpoint or exits."""
    url = f"http://127.0.0.1:{port}/api/v1/health"
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if proc.poll() is not None:
            raise RuntimeError(f"FastAPI exited early with status {proc.returncode}")
        try:
            with urllib.request.urlopen(url, timeout=1.0) as resp:
                if resp.status == 200:
                    return
        except (urllib.error.URLError, TimeoutError, OSError):
            time.sleep(0.25)
    raise RuntimeError("Timed out waiting for FastAPI health endpoint")


def terminate_all(procs: list[subprocess.Popen[bytes]]) -> None:
    """Send SIGTERM and wait briefly before forcing termination."""
    for proc in procs:
        if proc.poll() is None:
            proc.terminate()
    deadline = time.monotonic() + 10.0
    for proc in procs:
        remaining = max(0.1, deadline - time.monotonic())
        if proc.poll() is None:
            try:
                proc.wait(timeout=remaining)
            except subprocess.TimeoutExpired:
                proc.kill()


def run_migrations_async(api_dir: Path, env: dict[str, str]) -> None:
    """Run Alembic migrations in the background without delaying web port binding."""
    if importlib.util.find_spec("alembic") is None or not env.get("DATABASE_URL", "").strip():
        return

    def _worker() -> None:
        try:
            cmd = [
                sys.executable,
                "-c",
                (
                    "import subprocess, sys; "
                    "from app.core.config import Settings; "
                    "from app.core.database import postgres_url; "
                    "raw = Settings().database_url; "
                    "t = postgres_url(raw.get_secret_value()); "
                    "exp = f'{t.host}:{t.port or 5432}/{t.database}'; "
                    "sys.exit(subprocess.call([sys.executable, '-m', 'alembic', '-x', f'approved_target={exp}', 'upgrade', 'head']))"
                ),
            ]
            subprocess.run(cmd, cwd=api_dir, env=env, timeout=30, check=True)
        except Exception as mig_exc:
            print(f"Warning: Alembic migration skipped/failed on startup: {mig_exc}", file=sys.stderr)

    threading.Thread(target=_worker, daemon=True).start()


def main() -> int:
    role = os.environ.get("WAKEELNOW_HEROKU_ROLE", "all").strip().lower()
    if role not in {"all", "api", "web"}:
        print(f"Unsupported WAKEELNOW_HEROKU_ROLE: {role}", file=sys.stderr)
        return 1

    port = os.environ.get("PORT", "3000").strip() or "3000"
    default_api_port = "8001" if port == "8000" else "8000"
    api_port = os.environ.get("WAKEELNOW_INTERNAL_API_PORT", default_api_port).strip() or default_api_port

    env = os.environ.copy()
    normalize_cors(env)

    if role == "all" and not env.get("WAKEELNOW_INTERNAL_API_ORIGIN", "").strip():
        env["WAKEELNOW_INTERNAL_API_ORIGIN"] = f"http://127.0.0.1:{api_port}"
    env.setdefault("NODE_OPTIONS", "--max-old-space-size=320")

    procs: list[subprocess.Popen[bytes]] = []
    shutting_down = False

    def handle_signal(_signum: int, _frame: object) -> None:
        nonlocal shutting_down
        shutting_down = True
        terminate_all(procs)

    signal.signal(signal.SIGTERM, handle_signal)
    signal.signal(signal.SIGINT, handle_signal)

    try:
        if role in {"all", "api"}:
            if importlib.util.find_spec("uvicorn") is None:
                print(
                    "Missing Python dependencies (uvicorn). Ensure the heroku/python buildpack is configured.",
                    file=sys.stderr,
                )
                return 1
            api_host = "0.0.0.0" if role == "api" else "127.0.0.1"
            target_api_port = port if role == "api" else api_port
            api_proc = subprocess.Popen(
                [
                    sys.executable,
                    "-m",
                    "uvicorn",
                    "app.main:create_app",
                    "--factory",
                    "--host",
                    api_host,
                    "--port",
                    target_api_port,
                    "--proxy-headers",
                    "--forwarded-allow-ips",
                    "*",
                ],
                cwd=API_DIR,
                env=env,
            )
            procs.append(api_proc)
            if role == "all":
                wait_for_api(target_api_port, api_proc)
            run_migrations_async(API_DIR, env)

        if role in {"all", "web"}:
            npm = shutil.which("npm")
            if not npm:
                print(
                    "Missing npm executable. Ensure the heroku/nodejs buildpack is configured.",
                    file=sys.stderr,
                )
                terminate_all(procs)
                return 1
            web_proc = subprocess.Popen(
                [npm, "run", "start", "--workspace", "apps/web", "--", "-H", "0.0.0.0", "-p", port],
                cwd=ROOT,
                env=env,
            )
            procs.append(web_proc)

        while not shutting_down:
            for proc in procs:
                code = proc.poll()
                if code is not None:
                    terminate_all(procs)
                    if shutting_down:
                        return 0
                    return code if code != 0 else 1
            time.sleep(0.5)
        return 0
    except Exception as exc:
        print(f"Startup failure: {exc}", file=sys.stderr)
        terminate_all(procs)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
