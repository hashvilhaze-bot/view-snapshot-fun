import type { MenuItem, MenuLink } from "@/lib/site-controls";

// These keys belong to the editing session only. An open submenu follows its row.
const keys = new WeakMap<MenuItem, string>();
let serial = 0;
export function menuKey(item: MenuItem) {
  let key = keys.get(item);
  if (!key) {
    key = "row-" + ++serial;
    keys.set(item, key);
  }
  return key;
}
export function editedItem<T extends MenuItem>(original: T, next: T) {
  keys.set(next, menuKey(original));
  return next;
}
export type MenuGroup = Extract<MenuItem, { children: MenuLink[] }>;
export type MenuRow = { parent: MenuGroup | null; item: MenuItem };
export type Placement = "before" | "after" | "inside";

export function moveMenuRow(root: MenuItem[], from: MenuRow, to: MenuRow, place: Placement) {
  const group = place === "inside" && "children" in to.item ? to.item : to.parent;
  const oldList = from.parent?.children ?? root;
  const newList = group?.children ?? root;
  if (
    from.item === to.item ||
    ("children" in from.item && group) ||
    (oldList !== newList && newList.length >= 40)
  )
    return root;
  function editList(list: MenuItem[]) {
    if (list !== oldList && list !== newList) return list;
    const result = list.filter((item) => item !== from.item);
    if (list === newList) {
      const index =
        place === "inside" ? result.length : result.indexOf(to.item) + Number(place === "after");
      result.splice(index, 0, from.item);
    }
    return result;
  }
  return editList(root).map((item) =>
    "children" in item && (item === from.parent || item === group)
      ? editedItem(item, { ...item, children: editList(item.children) as MenuLink[] })
      : item,
  );
}
