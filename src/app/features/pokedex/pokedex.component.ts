import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { PokemonSelectors } from '../../state/pokemon.selectors';
import { PageSize, PokemonSortKey, PokemonStore } from '../../state/pokemon.store';
import { AppSignalsService } from '../../core/services/app-signals.service';
import { PokemonGraphqlService } from '../../core/services/pokemon-graphql.service';
import { TypeBadgeComponent } from '../../shared/components/type-badge/type-badge.component';
import { TypeHighlightDirective } from '../../shared/directives/type-highlight.directive';
import { PokemonDetailPanelComponent } from './pokemon-detail-panel.component';
import { PokedexChartsComponent } from './pokedex-charts.component';
import { Pokemon, StatName } from '../../core/models/pokemon.model';
import { tap } from 'rxjs';
import {
  buildPaginationWindow,
  PaginationControl,
} from '../../core/utils/pagination-window';

/** Page size options shown in the paginator. */
const PAGE_SIZES: PageSize[] = [10, 25, 50];

/**
 * Paginated Pokédex table with filters, sorting, and bulk team actions.
 */
@Component({
  selector: 'app-pokedex',
  standalone: true,
  imports: [
    FormsModule,
    TypeBadgeComponent,
    TypeHighlightDirective,
    PokemonDetailPanelComponent,
    PokedexChartsComponent,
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

  readonly pageSizes = PAGE_SIZES;
  readonly list = toSignal(this.selectors.paginatedPokemon$, { initialValue: [] as Pokemon[] });
  readonly pagination = toSignal(this.selectors.paginationMeta$, {
    initialValue: { total: 0, totalPages: 1, pageIndex: 0, pageSize: 10, from: 0, to: 0 },
  });
  readonly loading = signal(false);
  private apiOffset = 0;
  private readonly targetCount = 151;

  readonly typeOptions = ['', 'fire', 'water', 'grass', 'electric', 'psychic', 'dragon'];

  /**
   * Loads the first page of data and additional API batches for client pagination.
   */
  ngOnInit(): void {
    this.ui.activeTab.set('pokedex');
    this.loadFromApi();
  }

  /**
   * Updates the name search term and resets pagination.
   *
   * @param value - Search input value
   */
  onSearch(value: string): void {
    this.store.patch({ searchTerm: value });
    this.store.resetPage();
  }

  /**
   * Updates the selected type filter and resets pagination.
   *
   * @param value - Type slug or empty
   */
  onTypeFilter(value: string): void {
    this.store.patch({ typeFilter: value });
    this.store.resetPage();
  }

  /**
   * Updates total stat range filter from slider.
   *
   * @param min - Minimum BST
   * @param max - Maximum BST
   */
  onTotalRange(min: number, max: number): void {
    this.store.patch({ totalMin: min, totalMax: max });
    this.store.resetPage();
  }

  /**
   * Changes rows per page (10, 25, or 50).
   *
   * @param value - Page size from select
   */
  onPageSizeChange(value: string | number): void {
    this.store.setPageSize(Number(value) as PageSize);
  }

  /**
   * Goes to a specific page index.
   *
   * @param pageIndex - Zero-based page
   */
  goToPage(pageIndex: number): void {
    this.store.setPage(pageIndex, this.pagination().totalPages);
  }

  /**
   * Moves to the previous page if possible.
   */
  prevPage(): void {
    this.goToPage(this.pagination().pageIndex - 1);
  }

  /**
   * Moves to the next page if possible.
   */
  nextPage(): void {
    this.goToPage(this.pagination().pageIndex + 1);
  }

  /**
   * Toggles sort direction for a column.
   *
   * @param key - Sort key (stat name, total, name, id)
   */
  sortBy(key: PokemonSortKey): void {
    const state = this.store.snapshot();
    const dir = state.sortKey === key && state.sortDir === 'asc' ? 'desc' : 'asc';
    this.store.patch({ sortKey: key, sortDir: dir });
    this.store.resetPage();
  }

  /**
   * Sort helper for stat column headers.
   *
   * @param stat - Base stat slug
   */
  sortByStat(stat: StatName): void {
    this.sortBy(stat);
  }

  /**
   * Selects a Pokémon for the radar chart without opening the detail panel.
   *
   * @param pokemon - Selected row
   */
  selectForCharts(pokemon: Pokemon): void {
    this.ui.selectPokemon(pokemon, { openPanel: false });
  }

  /**
   * Opens the full detail side panel for a Pokémon row.
   *
   * @param pokemon - Selected row
   */
  openDetailPanel(pokemon: Pokemon): void {
    this.ui.selectPokemon(pokemon, { openPanel: true });
    this.pokemonApi.fetchPokemonDetail(pokemon.id).subscribe((detail) => {
      this.store.upsertPokemon([detail]);
    });
  }

  /**
   * Fetches Pokémon from the API until the cache reaches targetCount.
   */
  loadFromApi(): void {
    if (this.loading() || this.apiOffset >= this.targetCount) {
      return;
    }
    this.loading.set(true);
    const limit = 50;
    this.pokemonApi
      .fetchPokemonPage(limit, this.apiOffset)
      .pipe(
        tap((batch) => {
          this.store.upsertPokemon(batch);
          this.apiOffset += limit;
          this.loading.set(false);
          if (this.apiOffset < this.targetCount && batch.length === limit) {
            this.loadFromApi();
          }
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
   * Returns a compact paginator model (pages + ellipses).
   *
   * @returns Pagination controls for the template
   */
  pageControls(): PaginationControl[] {
    const { pageIndex, totalPages } = this.pagination();
    return buildPaginationWindow(pageIndex, totalPages);
  }

  /**
   * TrackBy for pagination control items.
   *
   * @param _ - Index
   * @param item - Page or ellipsis control
   * @returns Stable track key
   */
  trackPageControl(_: number, item: PaginationControl): string | number {
    return item.type === 'page' ? item.index : item.id;
  }

  /**
   * Tracks table rows by Pokémon id.
   *
   * @param _ - Index
   * @param item - Pokémon row
   * @returns Track id
   */
  trackById(_: number, item: Pokemon): number {
    return item.id;
  }
}
