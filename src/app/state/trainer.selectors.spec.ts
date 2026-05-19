import { TestBed } from '@angular/core/testing';
import { TrainerSelectors } from './trainer.selectors';
import { TrainerStore } from './trainer.store';
import { PokemonStore } from './pokemon.store';
import { firstValueFrom } from 'rxjs';

describe('TrainerSelectors', () => {
  let selectors: TrainerSelectors;
  let trainerStore: TrainerStore;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    selectors = TestBed.inject(TrainerSelectors);
    trainerStore = TestBed.inject(TrainerStore);
  });

  it('computes win rate from battles', async () => {
    trainerStore.patch({
      battles: [
        {
          id: 1,
          trainer_id: 1,
          opponent_name: 'A',
          team_id: 1,
          result: 'win',
          date: '2024-06-01',
          score_trainer: 3,
          score_opponent: 1,
        },
        {
          id: 2,
          trainer_id: 1,
          opponent_name: 'B',
          team_id: 1,
          result: 'loss',
          date: '2024-07-01',
          score_trainer: 1,
          score_opponent: 3,
        },
      ],
    });
    const rate = await firstValueFrom(selectors.winRate$);
    expect(rate).toBe(0.5);
  });
});
