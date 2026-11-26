import type { NavigationLink } from "./navigation";

export const clientLinks = [
  { href: "/client/dashboard", label: "Dashboard" },
  { href: "/client/profile", label: "Profile" },
  { href: "/client/non-emergency/start", label: "Non-Emergency" },
  { href: "/client/emergency/start", label: "Emergency" },
  { href: "/client/bookings", label: "Bookings" },
  { href: "/client/cases", label: "Cases" },
  { href: "/client/payments", label: "Payments" },
  { href: "/client/notifications", label: "Notifications" },
  { href: "/client/support", label: "Support" },
  { href: "/client/settings", label: "Settings" },
] satisfies NavigationLink[];

export const lawyerLinks = [
  { href: "/lawyer/dashboard", label: "Dashboard" },
  { href: "/lawyer/onboarding", label: "Onboarding" },
  { href: "/lawyer/verification", label: "Verification" },
  { href: "/lawyer/services", label: "Services" },
  { href: "/lawyer/calendar", label: "Availability" },
  { href: "/lawyer/requests", label: "Planned requests" },
  { href: "/lawyer/urgent", label: "Emergency requests" },
  { href: "/lawyer/cases", label: "Cases" },
  { href: "/lawyer/earnings", label: "Earnings" },
  { href: "/lawyer/notifications", label: "Notifications" },
  { href: "/lawyer/settings", label: "Settings" },
] satisfies NavigationLink[];

export const adminLinks = [
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: "/admin/verifications", label: "Lawyer verification" },
  { href: "/admin/client-verifications", label: "Client verification" },
  { href: "/admin/users", label: "Users and lawyers" },
  { href: "/admin/operations#planned", label: "Bookings" },
  { href: "/admin/operations#urgent", label: "Emergency monitoring" },
  { href: "/admin/disputes", label: "Disputes" },
  { href: "/admin/payments", label: "Payments" },
  { href: "/admin/audit", label: "Audit logs" },
  { href: "/admin/settings", label: "Settings" },
  { href: "/admin/catalog", label: "Catalog" },
  { href: "/admin/metrics", label: "Metrics" },
  { href: "/admin/support", label: "Support" },
  { href: "/admin/content", label: "Content" },
] satisfies NavigationLink[];
