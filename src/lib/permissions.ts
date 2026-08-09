export type PermissionKey =
  | "manageLetters"
  | "createProforma"
  | "approveProforma"
  | "manageCompanies"
  | "manageEquipment"
  | "manageSettings"
  | "manageUsers";

export const PERMISSION_LABELS: Record<PermissionKey, string> = {
  manageLetters: "مدیریت نامه‌ها",
  createProforma: "صدور پیش فاکتور",
  approveProforma: "تایید پیش فاکتور (مدیریت)",
  manageCompanies: "مدیریت شرکت‌ها",
  manageEquipment: "مدیریت تجهیزات",
  manageSettings: "تنظیمات سیستم",
  manageUsers: "مدیریت کاربران و واحدها",
};

export const ROLE_DEFAULT_PERMISSIONS: Record<string, Record<PermissionKey, boolean>> = {
  admin: {
    manageLetters: true,
    createProforma: true,
    approveProforma: true,
    manageCompanies: true,
    manageEquipment: true,
    manageSettings: true,
    manageUsers: true,
  },
  manager: {
    manageLetters: true,
    createProforma: true,
    approveProforma: true,
    manageCompanies: true,
    manageEquipment: true,
    manageSettings: true,
    manageUsers: false,
  },
  commercial: {
    manageLetters: true,
    createProforma: true,
    approveProforma: false,
    manageCompanies: true,
    manageEquipment: true,
    manageSettings: false,
    manageUsers: false,
  },
  user: {
    manageLetters: true,
    createProforma: false,
    approveProforma: false,
    manageCompanies: false,
    manageEquipment: false,
    manageSettings: false,
    manageUsers: false,
  },
};

export function getPermissions(role: string, customPermissions?: Record<string, boolean> | null): Record<PermissionKey, boolean> {
  const defaults = ROLE_DEFAULT_PERMISSIONS[role] || ROLE_DEFAULT_PERMISSIONS["user"];
  if (customPermissions) {
    return { ...defaults, ...customPermissions } as Record<PermissionKey, boolean>;
  }
  return defaults;
}

export function hasPermission(
  user: { role: string; permissions?: Record<string, boolean> | null },
  key: PermissionKey
): boolean {
  const perms = getPermissions(user.role, user.permissions);
  return !!perms[key];
}
