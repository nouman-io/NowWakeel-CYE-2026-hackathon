module.exports = [
"[externals]/crypto [external] (crypto, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("crypto", () => require("crypto"));

module.exports = mod;
}),
"[externals]/next/dist/build/adapter/setup-node-env.external.js [external] (next/dist/build/adapter/setup-node-env.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/build/adapter/setup-node-env.external.js", () => require("next/dist/build/adapter/setup-node-env.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/compiled/@opentelemetry/api [external] (next/dist/compiled/@opentelemetry/api, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/@opentelemetry/api", () => require("next/dist/compiled/@opentelemetry/api"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/action-async-storage.external.js [external] (next/dist/server/app-render/action-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/action-async-storage.external.js", () => require("next/dist/server/app-render/action-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/after-task-async-storage.external.js [external] (next/dist/server/app-render/after-task-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/after-task-async-storage.external.js", () => require("next/dist/server/app-render/after-task-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-async-storage.external.js [external] (next/dist/server/app-render/work-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/work-async-storage.external.js", () => require("next/dist/server/app-render/work-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-unit-async-storage.external.js [external] (next/dist/server/app-render/work-unit-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/work-unit-async-storage.external.js", () => require("next/dist/server/app-render/work-unit-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/lib/incremental-cache/memory-cache.external.js [external] (next/dist/server/lib/incremental-cache/memory-cache.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/lib/incremental-cache/memory-cache.external.js", () => require("next/dist/server/lib/incremental-cache/memory-cache.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/lib/incremental-cache/shared-cache-controls.external.js [external] (next/dist/server/lib/incremental-cache/shared-cache-controls.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/lib/incremental-cache/shared-cache-controls.external.js", () => require("next/dist/server/lib/incremental-cache/shared-cache-controls.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/lib/incremental-cache/tags-manifest.external.js [external] (next/dist/server/lib/incremental-cache/tags-manifest.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/lib/incremental-cache/tags-manifest.external.js", () => require("next/dist/server/lib/incremental-cache/tags-manifest.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/lib/router-utils/instrumentation-globals.external.js [external] (next/dist/server/lib/router-utils/instrumentation-globals.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/lib/router-utils/instrumentation-globals.external.js", () => require("next/dist/server/lib/router-utils/instrumentation-globals.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/runtime-reacts.external.js [external] (next/dist/server/runtime-reacts.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/runtime-reacts.external.js", () => require("next/dist/server/runtime-reacts.external.js"));

module.exports = mod;
}),
"[externals]/node:async_hooks [external] (node:async_hooks, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("node:async_hooks", () => require("node:async_hooks"));

module.exports = mod;
}),
"[externals]/node:path [external] (node:path, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("node:path", () => require("node:path"));

module.exports = mod;
}),
"[externals]/node:stream [external] (node:stream, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("node:stream", () => require("node:stream"));

module.exports = mod;
}),
"[externals]/path [external] (path, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("path", () => require("path"));

module.exports = mod;
}),
"[project]/apps/web/src/lib/auth/config.ts [middleware] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SESSION_MAX_AGE_SECONDS",
    ()=>SESSION_MAX_AGE_SECONDS,
    "authConfig",
    ()=>authConfig,
    "sessionOptions",
    ()=>sessionOptions,
    "siteOrigin",
    ()=>siteOrigin
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$config$2e$ts__$5b$middleware$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/web/src/lib/config.ts [middleware] (ecmascript)");
;
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 10; // 10 days
function authConfig() {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key?.startsWith("sb_publishable_")) return null;
    const project = URL.parse(url);
    if (!project) return null;
    if (project.protocol !== "https:" || project.origin !== url.replace(/\/$/, "")) return null;
    return {
        url: project.origin,
        key
    };
}
function siteOrigin() {
    const configured = process.env.WAKEELNOW_SITE_ORIGIN?.trim();
    if (configured) return (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$config$2e$ts__$5b$middleware$5d$__$28$ecmascript$29$__["parseApiOrigin"])(configured);
    const herokuApp = process.env.HEROKU_APP_NAME?.trim();
    if (herokuApp) return (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$config$2e$ts__$5b$middleware$5d$__$28$ecmascript$29$__["parseApiOrigin"])(`https://${herokuApp}.herokuapp.com`);
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$config$2e$ts__$5b$middleware$5d$__$28$ecmascript$29$__["parseApiOrigin"])("http://localhost:3000");
}
function sessionOptions() {
    return {
        httpOnly: true,
        sameSite: "lax",
        secure: siteOrigin().startsWith("https://"),
        path: "/",
        maxAge: SESSION_MAX_AGE_SECONDS
    };
}
}),
"[project]/apps/web/src/lib/auth/identity.ts [middleware] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "homeFor",
    ()=>homeFor,
    "identityRequest",
    ()=>identityRequest
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$config$2e$ts__$5b$middleware$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/web/src/lib/config.ts [middleware] (ecmascript)");
;
async function identityRequest(path, token, method = "GET", body) {
    const origin = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$config$2e$ts__$5b$middleware$5d$__$28$ecmascript$29$__["parseApiOrigin"])(process.env.WAKEELNOW_INTERNAL_API_ORIGIN || process.env.NEXT_PUBLIC_API_ORIGIN);
    try {
        const response = await fetch(`${origin}/api/v1${path}`, {
            method,
            cache: "no-store",
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: "application/json",
                ...body ? {
                    "Content-Type": "application/json"
                } : {}
            },
            body: body ? JSON.stringify(body) : undefined,
            signal: AbortSignal.timeout(6500)
        });
        if (!response.ok) return {
            data: null,
            status: response.status
        };
        return {
            data: await response.json(),
            status: 200
        };
    } catch  {
        return {
            data: null,
            status: 503
        };
    }
}
function homeFor(identity) {
    if (identity.profileComplete) return "/client/dashboard";
    if (identity.permissions.roles.some((role)=>role === "admin" || role === "reviewer")) return "/admin/dashboard";
    if (identity.permissions.roles.includes("lawyer")) return "/lawyer/dashboard";
    if (identity.permissions.capabilities.includes("lawyer:onboarding")) return "/lawyer/onboarding";
    return "/auth/complete-profile";
}
}),
"[project]/apps/web/src/lib/auth/return-path.ts [middleware] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "returnPath",
    ()=>returnPath
]);
const destinations = [
    /^\/client\/non-emergency\/intake\?area=[a-z0-9-]{1,120}$/,
    /^\/client\/(?:dashboard|profile|settings|bookings|notifications|support|cases|payments)$/,
    /^\/client\/non-emergency\/(?:start|intake|lawyers|appointment|review)$/,
    /^\/client\/emergency\/(?:start|details|location|available-lawyers|requests)$/,
    /^\/admin\/client-verifications(?:\/[0-9a-f-]{36})?$/i,
    /^(?:\/client\/(?:cases|payments|support|non-emergency\/(?:lawyers|requests)|emergency\/(?:lawyers|requests))|\/lawyer\/(?:cases|requests|urgent)|\/admin\/(?:verifications|users))\/[0-9a-f-]{36}(?:\/(?:messages|documents|feedback|tracking))?$/i,
    /^\/lawyer\/(?:onboarding|verification|dashboard|services|requests|urgent|calendar|cases|earnings|settings|notifications)$/,
    /^\/admin\/(?:dashboard|verifications|users|catalog|operations|disputes|payments|audit|settings|metrics|support|content)$/
];
function returnPath(value) {
    if (typeof value !== "string" || value.length > 200) return null;
    return destinations.some((pattern)=>pattern.test(value)) ? value : null;
}
}),
"[project]/apps/web/src/lib/config.ts [middleware] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "parseApiOrigin",
    ()=>parseApiOrigin
]);
function parseApiOrigin(value) {
    const input = value?.trim() || "http://localhost:8000";
    let url;
    try {
        url = new URL(input);
    } catch  {
        throw new Error("NEXT_PUBLIC_API_ORIGIN must be an HTTP(S) origin.");
    }
    const loopback = [
        "localhost",
        "127.0.0.1",
        "[::1]"
    ].includes(url.hostname);
    if (url.protocol !== "https:" && !(loopback && url.protocol === "http:") || ![
        url.origin,
        `${url.origin}/`
    ].includes(input)) {
        throw new Error("NEXT_PUBLIC_API_ORIGIN must be an HTTPS or loopback HTTP origin.");
    }
    return url.origin;
}
}),
"[project]/apps/web/src/proxy.ts [middleware] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "config",
    ()=>config,
    "proxy",
    ()=>proxy
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$ssr$2f$dist$2f$module$2f$createServerClient$2e$js__$5b$middleware$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@supabase/ssr/dist/module/createServerClient.js [middleware] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$middleware$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [middleware] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$auth$2f$config$2e$ts__$5b$middleware$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/web/src/lib/auth/config.ts [middleware] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$auth$2f$identity$2e$ts__$5b$middleware$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/web/src/lib/auth/identity.ts [middleware] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$auth$2f$return$2d$path$2e$ts__$5b$middleware$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/web/src/lib/auth/return-path.ts [middleware] (ecmascript)");
;
;
;
;
;
async function proxy(request) {
    const path = request.nextUrl.pathname;
    const area = request.nextUrl.searchParams.get("area");
    const destination = (path === "/client/non-emergency/intake" && area ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$auth$2f$return$2d$path$2e$ts__$5b$middleware$5d$__$28$ecmascript$29$__["returnPath"])(`${path}?area=${area}`) : null) ?? (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$auth$2f$return$2d$path$2e$ts__$5b$middleware$5d$__$28$ecmascript$29$__["returnPath"])(path);
    let response = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$middleware$5d$__$28$ecmascript$29$__["NextResponse"].next({
        request
    });
    function move(pathname, params = {}) {
        const target = request.nextUrl.clone();
        target.pathname = pathname;
        target.search = new URLSearchParams(params).toString();
        const redirect = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$middleware$5d$__$28$ecmascript$29$__["NextResponse"].redirect(target, 303);
        for (const cookie of response.cookies.getAll())redirect.cookies.set(cookie);
        redirect.headers.set("Cache-Control", "private, no-store");
        return redirect;
    }
    const login = ()=>move("/auth/login", destination ? {
            next: destination
        } : {});
    const config = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$auth$2f$config$2e$ts__$5b$middleware$5d$__$28$ecmascript$29$__["authConfig"])();
    if (!config) return login();
    const auth = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$ssr$2f$dist$2f$module$2f$createServerClient$2e$js__$5b$middleware$5d$__$28$ecmascript$29$__["createServerClient"])(config.url, config.key, {
        cookieOptions: (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$auth$2f$config$2e$ts__$5b$middleware$5d$__$28$ecmascript$29$__["sessionOptions"])(),
        cookies: {
            getAll: ()=>request.cookies.getAll(),
            setAll: (cookies)=>{
                for (const { name, value } of cookies)request.cookies.set(name, value);
                const previous = response.cookies.getAll();
                response = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$middleware$5d$__$28$ecmascript$29$__["NextResponse"].next({
                    request
                });
                for (const cookie of previous)response.cookies.set(cookie);
                for (const { name, value, options } of cookies){
                    response.cookies.set(name, value, {
                        ...(0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$auth$2f$config$2e$ts__$5b$middleware$5d$__$28$ecmascript$29$__["sessionOptions"])(),
                        ...options,
                        maxAge: options?.maxAge === 0 ? 0 : __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$auth$2f$config$2e$ts__$5b$middleware$5d$__$28$ecmascript$29$__["SESSION_MAX_AGE_SECONDS"]
                    });
                }
            }
        }
    });
    const { data, error } = await auth.auth.getSession();
    if (error || !data.session) return login();
    // The cookie supplies a token only. FastAPI verifies it and reads current roles.
    const identity = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$auth$2f$identity$2e$ts__$5b$middleware$5d$__$28$ecmascript$29$__["identityRequest"])("/me", data.session.access_token);
    if (!identity.data) {
        if (identity.status === 401) return login();
        return move("/auth/verify", {
            error: identity.status === 403 ? "restricted" : "unavailable"
        });
    }
    const { roles, bookingsRestricted } = identity.data.permissions;
    if (path.startsWith("/client/")) {
        if (!identity.data.profileComplete) return move("/auth/complete-profile", destination ? {
            next: destination
        } : {});
        if (bookingsRestricted && /^\/client\/(?:non-emergency|emergency)(?:\/|$)/.test(path)) {
            return move("/client/dashboard", {
                error: "bookings"
            });
        }
    }
    if (path.startsWith("/lawyer/") && !roles.includes("lawyer") && path !== "/lawyer/onboarding" && path !== "/lawyer/verification") {
        return move("/lawyer/verification");
    }
    if (path.startsWith("/admin/") && !roles.includes("admin")) {
        const reviewerPage = path === "/admin/dashboard" || /^\/admin\/verifications(?:\/|$)/.test(path);
        if (!roles.includes("reviewer") || !reviewerPage) return move("/auth/verify", {
            error: "role"
        });
    }
    response.headers.set("Cache-Control", "private, no-store");
    return response;
}
const config = {
    matcher: [
        "/client/:path*",
        "/lawyer/:path*",
        "/admin/:path*",
        "/auth/complete-profile"
    ]
};
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__1d8co_4ci1-uf._.js.map