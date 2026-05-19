/** A clickable page in the paginator. */
export interface PaginationPage {
  type: 'page';
  index: number;
  label: number;
}

/** Non-interactive gap between distant page groups. */
export interface PaginationEllipsis {
  type: 'ellipsis';
  id: string;
}

export type PaginationControl = PaginationPage | PaginationEllipsis;

/**
 * Builds a compact paginator model: first/last, current ± siblings, ellipses for gaps.
 *
 * @param currentIndex - Zero-based active page
 * @param totalPages - Total page count
 * @param siblingCount - Pages shown on each side of the current page
 * @returns Controls for rendering
 */
export function buildPaginationWindow(
  currentIndex: number,
  totalPages: number,
  siblingCount = 1,
): PaginationControl[] {
  if (totalPages <= 0) {
    return [];
  }

  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => ({
      type: 'page' as const,
      index,
      label: index + 1,
    }));
  }

  const last = totalPages - 1;
  const current = Math.max(0, Math.min(currentIndex, last));
  const pages = new Set<number>([0, last]);

  for (let i = current - siblingCount; i <= current + siblingCount; i++) {
    if (i >= 0 && i <= last) {
      pages.add(i);
    }
  }

  const sorted = [...pages].sort((a, b) => a - b);
  const items: PaginationControl[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const page = sorted[i];
    const prev = sorted[i - 1];
    if (i > 0 && page - prev > 1) {
      items.push({ type: 'ellipsis', id: `gap-${prev}-${page}` });
    }
    items.push({ type: 'page', index: page, label: page + 1 });
  }

  return items;
}
