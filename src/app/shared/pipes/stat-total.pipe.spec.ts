import { StatTotalPipe } from './stat-total.pipe';

describe('StatTotalPipe', () => {
  it('returns zero for null pokemon', () => {
    const pipe = new StatTotalPipe();
    expect(pipe.transform(null)).toBe(0);
  });

  it('returns pokemon total when provided', () => {
    const pipe = new StatTotalPipe();
    expect(
      pipe.transform({
        id: 1,
        name: 'a',
        height: 1,
        weight: 1,
        types: [],
        sprite: '',
        stats: {
          hp: 10,
          attack: 10,
          defense: 10,
          'special-attack': 10,
          'special-defense': 10,
          speed: 10,
        },
        total: 60,
      }),
    ).toBe(60);
  });
});
