import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Pokemon, StatName, TypeEfficacy } from '../core/models/pokemon.model';

/** Allowed page sizes for the Pokédex table. */
export type PageSize = 10 | 25 | 50;

/** Column keys used for sorting the Pokédex table. */
export type PokemonSortKey = keyof Pokemon | 'total' | StatName;

/** Pokémon cache and filter state shape. */
export interface PokemonState {
  pokemon: Pokemon[];
  loading: boolean;
  error: string | null;
  searchTerm: string;
  typeFilter: string;
  totalMin: number;
  totalMax: number;
  sortKey: PokemonSortKey;
  sortDir: 'asc' | 'desc';
  pageSize: PageSize;
  pageIndex: number;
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
  pageSize: 10,
  pageIndex: 0,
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
    let changed = false;
    incoming.forEach((p) => {
      const prev = map.get(p.id);
      if (!prev || prev.total !== p.total || prev.sprite !== p.sprite) {
        changed = true;
      }
      map.set(p.id, p);
    });
    if (changed) {
      this.patch({ pokemon: Array.from(map.values()).sort((a, b) => a.id - b.id) });
    }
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

  /**
   * Resets to the first page (e.g. after filter changes).
   */
  resetPage(): void {
    this.patch({ pageIndex: 0 });
  }

  /**
   * Updates page size and returns to page one.
   *
   * @param pageSize - Rows per page (10, 25, or 50)
   */
  setPageSize(pageSize: PageSize): void {
    this.patch({ pageSize, pageIndex: 0 });
  }

  /**
   * Navigates to a zero-based page index within valid bounds.
   *
   * @param pageIndex - Target page
   * @param totalPages - Total available pages
   */
  setPage(pageIndex: number, totalPages: number): void {
    const next = Math.max(0, Math.min(pageIndex, Math.max(0, totalPages - 1)));
    this.patch({ pageIndex: next });
  }
}
