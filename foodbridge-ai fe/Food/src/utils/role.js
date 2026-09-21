/**
 * Shared Role Normalizer and Dashboard Routing Mapping for FoodBridge AI
 */

export function normalizeRole(input) {
  if (!input) return "";
  let raw = "";
  if (typeof input === "string") {
    raw = input;
  } else if (typeof input === "object") {
    raw = input.role || input.user?.role || input.authorities?.[0]?.authority || input.roles?.[0] || "";
  }
  return String(raw)
    .trim()
    .toUpperCase()
    .replace(/^ROLE_/, "");
}

export const ROLE_DASHBOARDS = {
  DONOR: "/donor",
  NGO: "/ngo",
  VOLUNTEER: "/volunteer/dashboard",
  ADMIN: "/admin/dashboard"
};

export function getRoleDashboardPath(input) {
  const role = normalizeRole(input);
  return ROLE_DASHBOARDS[role] || "/";
}
