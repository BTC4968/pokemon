import { TestBed } from '@angular/core/testing';
import { AppSignalsService } from './app-signals.service';
import { TrainerStore } from '../../state/trainer.store';
import { PokemonStore } from '../../state/pokemon.store';

describe('AppSignalsService', () => {
  it('computes team total base stats from selected ids', () => {
    TestBed.configureTestingModule({});
    const pokemonStore = TestBed.inject(PokemonStore);
    const ui = TestBed.inject(AppSignalsService);

    pokemonStore.upsertPokemon([
      {
        id: 25,
        name: 'pikachu',
        height: 4,
        weight: 60,
        types: ['electric'],
        sprite: '',
        stats: {
          hp: 35,
          attack: 55,
          defense: 40,
          'special-attack': 50,
          'special-defense': 50,
          speed: 90,
        },
        total: 320,
      },
    ]);

    ui.teamPokemonIds.set([25]);
    expect(ui.teamTotalBaseStats()).toBe(320);
  });
});
