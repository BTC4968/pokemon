import { inject, Injectable } from '@angular/core';
import { combineLatest, distinctUntilChanged, map, shareReplay } from 'rxjs';
import { PokemonStore } from './pokemon.store';
import { TrainerStore } from './trainer.store';

/**
 * Derived trainer analytics: win rate, team stats, battle history.
 */
@Injectable({ providedIn: 'root' })
export class TrainerSelectors {
  private readonly trainerStore = inject(TrainerStore);
  private readonly pokemonStore = inject(PokemonStore);
  private readonly trainerState$ = this.trainerStore.getState$();
  private readonly pokemonState$ = this.pokemonStore.getState$();

  /** Battles for the active trainer id stream. */
  readonly battlesForTrainer$ = combineLatest([
    this.trainerState$.pipe(map((s) => s.battles), distinctUntilChanged()),
  ]).pipe(map(([battles]) => battles), shareReplay(1));

  /** Win rate as a fraction between 0 and 1. */
  readonly winRate$ = this.battlesForTrainer$.pipe(
    map((battles) => {
      if (!battles.length) {
        return 0;
      }
      const wins = battles.filter((b) => b.result === 'win').length;
      return wins / battles.length;
    }),
    distinctUntilChanged(),
    shareReplay(1),
  );

  /** Monthly grouped battle results for bar charts. */
  readonly battlesByMonth$ = this.battlesForTrainer$.pipe(
    map((battles) => {
      const months = new Map<string, { wins: number; losses: number }>();
      battles.forEach((b) => {
        const month = b.date.slice(0, 7);
        const bucket = months.get(month) ?? { wins: 0, losses: 0 };
        if (b.result === 'win') {
          bucket.wins += 1;
        } else {
          bucket.losses += 1;
        }
        months.set(month, bucket);
      });
      return Array.from(months.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, data]) => ({ month, ...data }));
    }),
    shareReplay(1),
  );

  /** Teams enriched with total base stats from cached Pokémon. */
  readonly teamsWithStats$ = combineLatest([
    this.trainerState$.pipe(map((s) => s.teams)),
    this.pokemonState$.pipe(map((s) => s.pokemon)),
  ]).pipe(
    map(([teams, pokemon]) =>
      teams.map((team) => {
        const members = team.pokemon_ids
          .map((id) => pokemon.find((p) => p.id === id))
          .filter(Boolean);
        const totalStats = members.reduce((sum, p) => sum + (p?.total ?? 0), 0);
        const typeCounts: Record<string, number> = {};
        members.forEach((p) =>
          p?.types.forEach((t) => {
            typeCounts[t] = (typeCounts[t] ?? 0) + 1;
          }),
        );
        return { ...team, totalStats, typeCounts, members };
      }),
    ),
    shareReplay(1),
  );
}
