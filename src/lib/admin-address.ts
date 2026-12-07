export const adminEntry = "/admin-5452/";
export function adminAddress(path: string) {
  return adminEntry + path.replace(/^\/admin\/?/, "");
}
