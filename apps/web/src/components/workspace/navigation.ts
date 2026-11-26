import type { WorkspaceIconName } from "./icons";

export type Destination = { href: string; label: string; icon: WorkspaceIconName };
type NavGroup = { label: string; links: Destination[] };

const clientNav: NavGroup[] = [
  { label: "Workspace", links: [
    { href: "/client/dashboard", label: "Overview", icon: "dashboard" },
    { href: "/client/profile", label: "Profile", icon: "user" },
  ] },
  { label: "Legal services", links: [
    { href: "/client/non-emergency/start", label: "Non-emergency", icon: "briefcase" },
    { href: "/client/emergency/start", label: "Emergency", icon: "siren" },
    { href: "/client/bookings", label: "Bookings", icon: "calendar" },
    { href: "/client/cases", label: "My cases", icon: "folder" },
    { href: "/client/payments", label: "Payments", icon: "wallet" },
  ] },
  { label: "Preferences", links: [
    { href: "/client/notifications", label: "Notifications", icon: "bell" },
    { href: "/client/support", label: "Support", icon: "support" },
    { href: "/client/settings", label: "Settings", icon: "settings" },
  ] },
];

const lawyerNav: NavGroup[] = [
  { label: "Workspace", links: [
    { href: "/lawyer/dashboard", label: "Overview", icon: "dashboard" },
    { href: "/lawyer/profile", label: "Profile", icon: "user" },
    { href: "/lawyer/onboarding", label: "Onboarding", icon: "user" },
    { href: "/lawyer/verification", label: "Verification", icon: "shield" },
  ] },
  { label: "Legal practice", links: [
    { href: "/lawyer/services", label: "Services", icon: "briefcase" },
    { href: "/lawyer/calendar", label: "Availability", icon: "calendar" },
    { href: "/lawyer/requests", label: "Planned requests", icon: "clipboard" },
    { href: "/lawyer/urgent", label: "Emergency requests", icon: "siren" },
    { href: "/lawyer/cases", label: "My cases", icon: "folder" },
    { href: "/lawyer/earnings", label: "Earnings", icon: "wallet" },
  ] },
  { label: "Preferences", links: [
    { href: "/lawyer/notifications", label: "Notifications", icon: "bell" },
    { href: "/lawyer/settings", label: "Settings", icon: "settings" },
  ] },
];

export type WorkspaceRole = "client" | "lawyer" | "admin";

const adminNav: NavGroup[] = [
  { label: "Workspace", links: [
    { href: "/admin/dashboard", label: "Overview", icon: "dashboard" },
    { href: "/admin/profile", label: "Profile", icon: "user" },
    { href: "/admin/verifications", label: "Lawyer verification", icon: "shield" },
    { href: "/admin/client-verifications", label: "Client verification", icon: "shield" },
    { href: "/admin/users", label: "Users and lawyers", icon: "user" },
  ] },
  { label: "Operations", links: [
    { href: "/admin/operations", label: "Booking operations", icon: "calendar" },
    { href: "/admin/disputes", label: "Disputes", icon: "support" },
    { href: "/admin/payments", label: "Payments", icon: "wallet" },
    { href: "/admin/audit", label: "Audit logs", icon: "clipboard" },
    { href: "/admin/support", label: "Support", icon: "support" },
  ] },
  { label: "Platform", links: [
    { href: "/admin/catalog", label: "Catalog", icon: "briefcase" },
    { href: "/admin/metrics", label: "Metrics", icon: "dashboard" },
    { href: "/admin/content", label: "Content", icon: "clipboard" },
    { href: "/admin/settings", label: "Settings", icon: "settings" },
  ] },
];

export const workspaceNav: Record<WorkspaceRole, NavGroup[]> = {
  client: clientNav,
  lawyer: lawyerNav,
  admin: adminNav,
};

export function workspaceRole(pathname: string): WorkspaceRole | null {
  const segment = pathname.split("/")[1];
  return segment === "client" || segment === "lawyer" || segment === "admin" ? segment : null;
}

export function workspaceDestination(role: WorkspaceRole, pathname: string) {
  const links = workspaceNav[role].flatMap(group => group.links);
  const sectionPath = (href: string) => href.replace(/\/start$/, "");
  return links.filter(({ href }) => pathname === sectionPath(href) || pathname.startsWith(sectionPath(href) + "/"))
    .sort((a, b) => sectionPath(b.href).length - sectionPath(a.href).length)[0];
}
