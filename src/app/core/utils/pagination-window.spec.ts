import { buildPaginationWindow } from './pagination-window';

describe('buildPaginationWindow', () => {
  it('shows all pages when total is small', () => {
    const items = buildPaginationWindow(2, 5);
    expect(items).toEqual([
      { type: 'page', index: 0, label: 1 },
      { type: 'page', index: 1, label: 2 },
      { type: 'page', index: 2, label: 3 },
      { type: 'page', index: 3, label: 4 },
      { type: 'page', index: 4, label: 5 },
    ]);
  });

  it('collapses many pages with ellipses on the last page', () => {
    const items = buildPaginationWindow(20, 21);
    expect(items.map((i) => (i.type === 'page' ? i.label : '…'))).toEqual([1, '…', 20, 21]);
  });

  it('shows middle window with both ellipses', () => {
    const items = buildPaginationWindow(10, 21);
    expect(items.map((i) => (i.type === 'page' ? i.label : '…'))).toEqual([
      1,
      '…',
      10,
      11,
      12,
      '…',
      21,
    ]);
  });
});
