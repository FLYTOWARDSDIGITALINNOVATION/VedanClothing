/**
 * Sort orders so the most recently placed order appears first.
 * Falls back to MongoDB ObjectId ordering when timestamps are equal or missing.
 */
export function sortOrdersNewestFirst(orders) {
  if (!Array.isArray(orders)) return [];

  return [...orders].sort((a, b) => {
    const timeA = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
    const timeB = b?.createdAt ? new Date(b.createdAt).getTime() : 0;
    if (timeB !== timeA) {
      return timeB - timeA;
    }
    return String(b?._id || "").localeCompare(String(a?._id || ""));
  });
}
