/** Le niveau « support » a les mêmes droits que « super » : seuls ces menus techniques lui sont masqués. */
const SUPPORT_HIDDEN = ["/admin/erreurs", "/admin/scanner", "/admin/feature-flags"];

export function isMenuHidden(adminLevel: string | null | undefined, path: string): boolean {
  return adminLevel === "support" && SUPPORT_HIDDEN.some((p) => path === p || path.startsWith(`${p}/`));
}
