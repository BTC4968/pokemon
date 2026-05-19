import { inject, Injectable } from '@angular/core';
import {
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  map,
  shareReplay,
  switchMap,
} from 'rxjs';
import { Pokemon, TypeEfficacy } from '../core/models/pokemon.model';
import { PokemonStore } from './pokemon.store';
import { PokemonGraphqlService } from '../core/services/pokemon-graphql.service';

/**
 * Derived observables for filtered, sorted Pokémon data.
 */
@Injectable({ providedIn: 'root' })
export class PokemonSelectors {
  private readonly store = inject(PokemonStore);
  private readonly pokemonApi = inject(PokemonGraphqlService);
  private readonly state$ = this.store.getState$();

  /** All cached Pokémon. */
  readonly allPokemon$ = this.state$.pipe(
    map((s) => s.pokemon),
    distinctUntilChanged((a, b) => a.length === b.length),
  );

  /** Debounced search pipeline for name filtering. */
  readonly searchTerm$ = this.state$.pipe(
    map((s) => s.searchTerm),
    debounceTime(300),
    distinctUntilChanged(),
  );

  /** Filtered list after search, type, and stat range filters. */
  readonly filteredPokemon$ = combineLatest([
    this.allPokemon$,
    this.searchTerm$,
    this.state$.pipe(
      map((s) => ({ type: s.typeFilter, min: s.totalMin, max: s.totalMax })),
      distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
    ),
  ]).pipe(
    map(([pokemon, term, filters]) => {
      const q = term.trim().toLowerCase();
      return pokemon.filter((p) => {
        const matchesName = !q || p.name.includes(q);
        const matchesType = !filters.type || p.types.includes(filters.type);
        const matchesTotal = p.total >= filters.min && p.total <= filters.max;
        return matchesName && matchesType && matchesTotal;
      });
    }),
    shareReplay(1),
  );

  /** Sorted view of the filtered Pokémon list. */
  readonly sortedPokemon$ = combineLatest([
    this.filteredPokemon$,
    this.state$.pipe(
      map((s) => ({ key: s.sortKey, dir: s.sortDir })),
      distinctUntilChanged((a, b) => a.key === b.key && a.dir === b.dir),
    ),
  ]).pipe(
    map(([list, sort]) => {
      const sorted = [...list].sort((a, b) => {
        const key = sort.key === 'total' ? 'total' : sort.key;
        const av = a[key as keyof Pokemon] as number | string;
        const bv = b[key as keyof Pokemon] as number | string;
        if (av < bv) {
          return sort.dir === 'asc' ? -1 : 1;
        }
        if (av > bv) {
          return sort.dir === 'asc' ? 1 : -1;
        }
        return 0;
      });
      return sorted;
    }),
    shareReplay(1),
  );

  /** Type effectiveness matrix with shareReplay for expensive derivation. */
  readonly typeEffectiveness$ = this.state$.pipe(
    map((s) => s.typeEfficacies),
    map((efficacies) => this.buildEffectivenessMap(efficacies)),
    shareReplay(1),
  );

  /** Remote search when cache is empty for the debounced term. */
  readonly remoteSearch$ = this.searchTerm$.pipe(
    switchMap((term) => {
      if (!term || term.length < 2) {
        return this.allPokemon$;
      }
      const cached = this.store.snapshot().pokemon;
      const local = cached.filter((p) => p.name.includes(term));
      if (local.length >= 5) {
        return [local];
      }
      return this.pokemonApi.searchPokemon(term);
    }),
  );

  /**
   * Builds a lookup map for type matchup damage factors.
   *
   * @param efficacies - Flat efficacy list
   * @returns Nested damage factor map
   */
  private buildEffectivenessMap(
    efficacies: TypeEfficacy[],
  ): Record<string, Record<string, number>> {
    const map: Record<string, Record<string, number>> = {};
    efficacies.forEach((e) => {
      if (!map[e.type]) {
        map[e.type] = {};
      }
      map[e.type][e.targetType] = e.damageFactor;
    });
    return map;
  }
}
