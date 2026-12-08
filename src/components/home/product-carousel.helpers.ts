export const parseProductIdFromCarouselItemId = (itemId: string): number | undefined => {
  const match = itemId.match(/(\d+)$/);
  if (!match || !match[1]) {
    return undefined;
  }

  const parsed = Number.parseInt(match[1], 10);
  if (!Number.isFinite(parsed)) {
    return undefined;
  }

  return parsed;
};
