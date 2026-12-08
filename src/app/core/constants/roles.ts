export const ROLES = {
  admin: 'Admin',
  catalogEditor: 'CatalogEditor',
  sales: 'Sales',
  customer: 'Customer',
} as const;

export type AppRole = (typeof ROLES)[keyof typeof ROLES];

export const STAFF_ROLES: AppRole[] = [ROLES.admin, ROLES.catalogEditor, ROLES.sales];

export const ROLE_LABELS: Record<AppRole, string> = {
  Admin: 'Administrador',
  CatalogEditor: 'Catálogo',
  Sales: 'Ventas',
  Customer: 'Cliente',
};

export const CATALOG_MANAGERS: AppRole[] = [ROLES.admin, ROLES.catalogEditor];
export const ORDER_MANAGERS: AppRole[] = [ROLES.admin, ROLES.sales];

/** Primera pantalla del personal al entrar. */
export function homeFor(roles: readonly AppRole[]): string {
  if (roles.some((role) => CATALOG_MANAGERS.includes(role))) return '/admin';
  return roles.some((role) => ORDER_MANAGERS.includes(role)) ? '/admin/orders' : '/';
}
