/** Count notifications where `read === false` (tab badge). */
export function countUnreadNotifications(items: readonly { read: boolean }[]): number {
  return items.reduce((n, item) => (item.read ? n : n + 1), 0);
}
