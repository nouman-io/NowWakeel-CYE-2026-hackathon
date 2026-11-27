"use client";

import { usePathname } from "next/navigation";
import { WorkspaceIcon } from "./icons";
import { workspaceDestination, workspaceRole } from "./navigation";
import styles from "./admin-heading-art.module.css";

export function AdminHeadingArt() {
  const pathname = usePathname();
  if (workspaceRole(pathname) !== "admin") return null;

  const icon = workspaceDestination("admin", pathname)?.icon ?? "shield";
  return (
    <span className={styles.art} data-admin-heading-art aria-hidden="true">
      <span className={styles.sheet}>
        <span className={styles.symbol}><WorkspaceIcon name={icon} /></span>
        <span className={styles.lines} />
      </span>
      <span className={styles.accent} />
    </span>
  );
}
