import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Pokemon, TypeEfficacy } from '../core/models/pokemon.model';

/** Pokémon cache and filter state shape. */
export interface PokemonState {
  pokemon: Pokemon[];
  loading: boolean;
  error: string | null;
  searchTerm: string;
  typeFilter: string;
  totalMin: number;
  totalMax: number;
  sortKey: keyof Pokemon | 'total';
  sortDir: 'asc' | 'desc';
  typeEfficacies: TypeEfficacy[];
  selectedIds: number[];
}

const INITIAL_STATE: PokemonState = {
  pokemon: [],
  loading: false,
  error: null,
  searchTerm: '',
  typeFilter: '',
  totalMin: 0,
  totalMax: 900,
  sortKey: 'id',
  sortDir: 'asc',
  typeEfficacies: [],
  selectedIds: [],
};

/**
 * BehaviorSubject-based store for Pokémon list cache and UI filters.
 */
@Injectable({ providedIn: 'root' })
export class PokemonStore {
  private readonly state$ = new BehaviorSubject<PokemonState>(INITIAL_STATE);

  /**
   * Exposes the full state stream for selectors.
   *
   * @returns BehaviorSubject state observable source
   */
  getState$(): BehaviorSubject<PokemonState> {
    return this.state$;
  }

  /**
   * Returns a snapshot of the current state.
   *
   * @returns Current PokemonState
   */
  snapshot(): PokemonState {
    return this.state$.getValue();
  }

  /**
   * Merges partial state updates immutably.
   *
   * @param patch - Partial state patch
   */
  patch(patch: Partial<PokemonState>): void {
    this.state$.next({ ...this.snapshot(), ...patch });
  }

  /**
   * Appends or replaces Pokémon in the cache by id.
   *
   * @param incoming - Pokémon to merge
   */
  upsertPokemon(incoming: Pokemon[]): void {
    const map = new Map(this.snapshot().pokemon.map((p) => [p.id, p]));
    incoming.forEach((p) => map.set(p.id, p));
    this.patch({ pokemon: Array.from(map.values()).sort((a, b) => a.id - b.id) });
  }

  /**
   * Toggles a Pokémon id in the multi-select set.
   *
   * @param id - Pokémon id
   */
  toggleSelected(id: number): void {
    const selected = new Set(this.snapshot().selectedIds);
    if (selected.has(id)) {
      selected.delete(id);
    } else {
      selected.add(id);
    }
    this.patch({ selectedIds: Array.from(selected) });
  }

  /**
   * Clears all selected Pokémon ids.
   */
  clearSelection(): void {
    this.patch({ selectedIds: [] });
  }
}
