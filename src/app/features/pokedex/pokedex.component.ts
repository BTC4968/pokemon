import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { FormsModule } from '@angular/forms';
import { PokemonSelectors } from '../../state/pokemon.selectors';
import { PokemonStore } from '../../state/pokemon.store';
import { AppSignalsService } from '../../core/services/app-signals.service';
import { PokemonGraphqlService } from '../../core/services/pokemon-graphql.service';
import { TypeBadgeComponent } from '../../shared/components/type-badge/type-badge.component';
import { TypeHighlightDirective } from '../../shared/directives/type-highlight.directive';
import { PokemonDetailPanelComponent } from './pokemon-detail-panel.component';
import { Pokemon } from '../../core/models/pokemon.model';
import { switchMap, tap } from 'rxjs';

/**
 * Virtual-scrolling Pokédex table with filters and bulk team actions.
 */
@Component({
  selector: 'app-pokedex',
  standalone: true,
  imports: [
    ScrollingModule,
    FormsModule,
    TypeBadgeComponent,
    TypeHighlightDirective,
    PokemonDetailPanelComponent,
  ],
  templateUrl: './pokedex.component.html',
  styleUrl: './pokedex.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PokedexComponent implements OnInit {
  private readonly selectors = inject(PokemonSelectors);
  readonly store = inject(PokemonStore);
  readonly ui = inject(AppSignalsService);
  private readonly pokemonApi = inject(PokemonGraphqlService);
  private readonly destroyRef = inject(DestroyRef);

  readonly list = toSignal(this.selectors.sortedPokemon$, { initialValue: [] as Pokemon[] });
  readonly loadingMore = signal(false);
  private offset = 0;

  readonly typeOptions = ['', 'fire', 'water', 'grass', 'electric', 'psychic', 'dragon'];

  /**
   * Initializes debounced search binding and first lazy batch.
   */
  ngOnInit(): void {
    this.ui.activeTab.set('pokedex');
    this.loadMore();

    toObservable(this.ui.highlightType)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }

  /**
   * Updates the name search term in the store.
   *
   * @param value - Search input value
   */
  onSearch(value: string): void {
    this.store.patch({ searchTerm: value });
  }

  /**
   * Updates the selected type filter.
   *
   * @param value - Type slug or empty
   */
  onTypeFilter(value: string): void {
    this.store.patch({ typeFilter: value });
  }

  /**
   * Updates total stat range filter from slider.
   *
   * @param min - Minimum BST
   * @param max - Maximum BST
   */
  onTotalRange(min: number, max: number): void {
    this.store.patch({ totalMin: min, totalMax: max });
  }

  /**
   * Toggles sort direction for a stat column.
   *
   * @param key - Sort key
   */
  sortBy(key: keyof Pokemon | 'total'): void {
    const state = this.store.snapshot();
    const dir = state.sortKey === key && state.sortDir === 'asc' ? 'desc' : 'asc';
    this.store.patch({ sortKey: key, sortDir: dir });
  }

  /**
   * Opens the detail side panel for a Pokémon row.
   *
   * @param pokemon - Selected row
   */
  openDetail(pokemon: Pokemon): void {
    this.ui.selectPokemon(pokemon);
    this.pokemonApi.fetchPokemonById(pokemon.id).subscribe((detail) => {
      this.store.upsertPokemon([detail]);
      this.ui.selectPokemon(detail);
    });
  }

  /**
   * Lazy-loads the next Pokémon batch for virtual scroll.
   */
  loadMore(): void {
    if (this.loadingMore()) {
      return;
    }
    this.loadingMore.set(true);
    this.pokemonApi
      .fetchPokemonPage(20, this.offset)
      .pipe(
        tap((batch) => {
          this.store.upsertPokemon(batch);
          this.offset += 20;
          this.loadingMore.set(false);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }

  /**
   * Adds all selected rows to the team builder draft.
   */
  addSelectedToTeam(): void {
    const ids = this.store.snapshot().selectedIds;
    const merged = Array.from(new Set([...this.ui.teamPokemonIds(), ...ids])).slice(0, 6);
    this.ui.teamPokemonIds.set(merged);
    this.store.clearSelection();
  }

  /**
   * Tracks virtual scroll rows by Pokémon id.
   *
   * @param _ - Index
   * @param item - Pokémon row
   * @returns Track id
   */
  trackById(_: number, item: Pokemon): number {
    return item.id;
  }
}
