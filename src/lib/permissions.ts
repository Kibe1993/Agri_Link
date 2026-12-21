import type { Session } from "@/types/auth.types";
import { AuthorizationError } from "@/types/auth.types";

export type AdminRole = "super_admin" | "admin" | "moderator" | "support";

export type Permission =
  | "moderation:queue:read"
  | "moderation:decide"
  | "moderation:comment:read"
  | "moderation:comment:decide"
  | "admin:overview:read"
  | "admin:users:read"
  | "admin:users:manage"
  | "admin:listings:read"
  | "admin:payments:read"
  | "admin:payments:manage"
  | "admin:pricing:read"
  | "admin:pricing:update"
  | "admin:pricing:bracket:manage"
  | "admin:category:mapping:manage"
  | "admin:token:rate:manage"
  | "admin:audit:read"
  | "admin:audit:trigger"
  | "admin:reports:read"
  | "admin:reports:update"
  | "admin:verification:read"
  | "admin:verification:decide"
  | "admin:organisations:read"
  | "admin:organisations:manage"
  | "admin:services:read"
  | "admin:services:manage"
  | "admin:institutional:read"
  | "admin:institutional:manage"
  | "admin:credits:manage"
  | "admin:credits:bypass";

const SUPER_ADMIN_PERMISSIONS: ReadonlySet<Permission> = new Set<Permission>([
  "moderation:queue:read",
  "moderation:decide",
  "moderation:comment:read",
  "moderation:comment:decide",
  "admin:overview:read",
  "admin:users:read",
  "admin:users:manage",
  "admin:listings:read",
  "admin:payments:read",
  "admin:payments:manage",
  "admin:pricing:read",
  "admin:pricing:update",
  "admin:pricing:bracket:manage",
  "admin:category:mapping:manage",
  "admin:token:rate:manage",
  "admin:audit:read",
  "admin:audit:trigger",
  "admin:reports:read",
  "admin:reports:update",
  "admin:verification:read",
  "admin:verification:decide",
  "admin:organisations:read",
  "admin:organisations:manage",
  "admin:services:read",
  "admin:services:manage",
  "admin:institutional:read",
  "admin:institutional:manage",
  "admin:credits:manage",
  "admin:credits:bypass",
]);

const ADMIN_PERMISSIONS: ReadonlySet<Permission> = SUPER_ADMIN_PERMISSIONS;

const MODERATOR_PERMISSIONS: ReadonlySet<Permission> = new Set<Permission>([
  "moderation:queue:read",
  "moderation:decide",
  "moderation:comment:read",
  "moderation:comment:decide",
  "admin:reports:read",
  "admin:reports:update",
  "admin:verification:read",
  "admin:verification:decide",
  "admin:organisations:read",
  "admin:services:read",
  "admin:institutional:read",
]);

const SUPPORT_PERMISSIONS: ReadonlySet<Permission> = new Set<Permission>([
  "admin:overview:read",
  "admin:users:read",
  "admin:listings:read",
]);

export const ROLE_PERMISSIONS: Readonly<Record<AdminRole, ReadonlySet<Permission>>> = {
  super_admin: SUPER_ADMIN_PERMISSIONS,
  admin: ADMIN_PERMISSIONS,
  moderator: MODERATOR_PERMISSIONS,
  support: SUPPORT_PERMISSIONS,
};

export function hasPermission(session: Session, permission: Permission): boolean {
  if (!session.role) return false;
  const permissions = ROLE_PERMISSIONS[session.role as AdminRole];
  if (!permissions) return false;
  return permissions.has(permission);
}

export function requirePermission(session: Session, permission: Permission): void {
  if (!hasPermission(session, permission)) {
    throw new AuthorizationError(
      `Missing required permission: ${permission}`,
      403,
    );
  }
}