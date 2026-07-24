/** Partners whose authors appear in `contactUserIds` (e.g. existing DM threads) sort first. */
export function sortPartnersByContactHistory<
  T extends { author: { id: string } | null | undefined },
>(partners: T[], contactUserIds: Set<string>): T[] {
  return [...partners].sort((a, b) => {
    const aPrior = a.author?.id != null && contactUserIds.has(a.author.id);
    const bPrior = b.author?.id != null && contactUserIds.has(b.author.id);
    if (aPrior === bPrior) return 0;
    return aPrior ? -1 : 1;
  });
}
