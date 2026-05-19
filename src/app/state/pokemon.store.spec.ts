import { PokemonStore } from './pokemon.store';

describe('PokemonStore', () => {
  it('upserts pokemon by id without duplicates', () => {
    const store = new PokemonStore();
    store.upsertPokemon([
      {
        id: 1,
        name: 'bulbasaur',
        height: 7,
        weight: 69,
        types: ['grass', 'poison'],
        sprite: '',
        stats: {
          hp: 45,
          attack: 49,
          defense: 49,
          'special-attack': 65,
          'special-defense': 65,
          speed: 45,
        },
        total: 318,
      },
    ]);
    store.upsertPokemon([
      {
        id: 1,
        name: 'bulbasaur',
        height: 7,
        weight: 69,
        types: ['grass', 'poison'],
        sprite: '',
        stats: {
          hp: 45,
          attack: 49,
          defense: 49,
          'special-attack': 65,
          'special-defense': 65,
          speed: 45,
        },
        total: 320,
      },
    ]);
    expect(store.snapshot().pokemon.length).toBe(1);
    expect(store.snapshot().pokemon[0].total).toBe(320);
  });
});
