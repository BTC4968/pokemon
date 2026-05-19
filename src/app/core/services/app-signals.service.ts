import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Pokemon } from '../models/pokemon.model';
import { TRAINER_STORAGE_KEY } from '../constants/api.constants';
import { TrainerStore } from '../../state/trainer.store';
import { PokemonStore } from '../../state/pokemon.store';

/** UI tabs available in the shell navigation. */
export type AppTab = 'pokedex' | 'teams' | 'battles' | 'profile';

/**
 * Central signal-based UI state shared across feature components.
 */
@Injectable({ providedIn: 'root' })
export class AppSignalsService {
  private readonly trainerStore = inject(TrainerStore);
  private readonly pokemonStore = inject(PokemonStore);

  readonly selectedPokemon = signal<Pokemon | null>(null);
  readonly activeTab = signal<AppTab>('pokedex');
  readonly sidebarOpen = signal(true);
  readonly loading = signal(false);
  readonly currentTrainerId = signal(
    Number(localStorage.getItem(TRAINER_STORAGE_KEY) ?? 1) || 1,
  );
  readonly highlightType = signal('fire');
  readonly detailPanelOpen = signal(false);
  readonly competitiveMode = signal(false);

  readonly teamPokemonIds = signal<number[]>([]);

  readonly teamTotalBaseStats = computed(() => {
    const ids = this.teamPokemonIds();
    const pokemon = this.pokemonStore.snapshot().pokemon;
    return ids.reduce((sum, id) => sum + (pokemon.find((p) => p.id === id)?.total ?? 0), 0);
  });

  readonly winLossRatio = computed(() => {
    const trainerId = this.currentTrainerId();
    const battles = this.trainerStore
      .snapshot()
      .battles.filter((b) => Number(b.trainer_id) === Number(trainerId));
    const wins = battles.filter((b) => b.result === 'win').length;
    const losses = battles.length - wins;
    return { wins, losses, total: battles.length, ratio: battles.length ? wins / battles.length : 0 };
  });

  readonly teamTypeCoverage = computed(() => {
    const ids = this.teamPokemonIds();
    const pokemon = this.pokemonStore.snapshot().pokemon;
    const counts: Record<string, number> = {};
    ids.forEach((id) => {
      pokemon
        .find((p) => p.id === id)
        ?.types.forEach((t) => {
          counts[t] = (counts[t] ?? 0) + 1;
        });
    });
    return counts;
  });

  constructor() {
    effect(() => {
      localStorage.setItem(TRAINER_STORAGE_KEY, String(this.currentTrainerId()));
    });

    effect(() => {
      const pokemon = this.selectedPokemon();
      if (pokemon) {
        // Analytics stub required by assessment brief
        console.info('[analytics] pokemon_view', pokemon.id, pokemon.name);
      }
    });
  }

  /**
   * Sets the globally selected Pokémon for charts and optional detail panel.
   *
   * @param pokemon - Selected Pokémon or null
   * @param options - When openPanel is false, only updates charts (table stays clickable)
   */
  selectPokemon(pokemon: Pokemon | null, options?: { openPanel?: boolean }): void {
    this.selectedPokemon.set(pokemon);
    const openPanel = options?.openPanel ?? !!pokemon;
    this.detailPanelOpen.set(!!pokemon && openPanel);
  }

  /**
   * Toggles sidebar visibility for responsive layout.
   */
  toggleSidebar(): void {
    this.sidebarOpen.update((v) => !v);
  }
}
