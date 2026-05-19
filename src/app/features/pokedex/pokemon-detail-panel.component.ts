import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { catchError, distinctUntilChanged, filter, finalize, of, switchMap, tap } from 'rxjs';
import { POKEMON_VIDEO_MAP } from '../../core/constants/api.constants';
import { Pokemon, PokemonDetail, StatName } from '../../core/models/pokemon.model';
import { PokemonGraphqlService } from '../../core/services/pokemon-graphql.service';
import { TypeBadgeComponent } from '../../shared/components/type-badge/type-badge.component';

/** Display label and value for a base stat bar. */
export interface StatRow {
  key: StatName;
  label: string;
  value: number;
}

/**
 * Slide-in side panel with full Pokémon detail fetched on selection.
 */
@Component({
  selector: 'app-pokemon-detail-panel',
  standalone: true,
  imports: [TypeBadgeComponent],
  templateUrl: './pokemon-detail-panel.component.html',
  styleUrl: './pokemon-detail-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PokemonDetailPanelComponent {
  /** Lightweight row data used until the full fetch completes. */
  readonly pokemon = input<Pokemon | null>(null);
  readonly closed = output<void>();

  private readonly sanitizer = inject(DomSanitizer);
  private readonly pokemonApi = inject(PokemonGraphqlService);

  readonly detail = signal<PokemonDetail | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  videoPlaying = false;

  /** Merged view: full detail when loaded, otherwise the list row preview. */
  readonly display = computed(() => this.detail() ?? this.previewDetail());

  readonly statRows = computed<StatRow[]>(() => {
    const p = this.display();
    if (!p) {
      return [];
    }
    return [
      { key: 'hp', label: 'HP', value: p.stats.hp },
      { key: 'attack', label: 'Attack', value: p.stats.attack },
      { key: 'defense', label: 'Defense', value: p.stats.defense },
      { key: 'special-attack', label: 'Sp. Atk', value: p.stats['special-attack'] },
      { key: 'special-defense', label: 'Sp. Def', value: p.stats['special-defense'] },
      { key: 'speed', label: 'Speed', value: p.stats.speed },
    ];
  });

  constructor() {
    toObservable(computed(() => this.pokemon()?.id ?? null))
      .pipe(
        distinctUntilChanged(),
        tap((id) => {
          if (!id) {
            this.detail.set(null);
            this.error.set(null);
          }
        }),
        filter((id): id is number => id !== null),
        tap(() => {
          this.loading.set(true);
          this.error.set(null);
        }),
        switchMap((id) =>
          this.pokemonApi.fetchPokemonDetail(id).pipe(
            catchError((err) => {
              this.error.set(err?.message ?? 'Could not load Pokémon');
              return of(null);
            }),
            finalize(() => this.loading.set(false)),
          ),
        ),
      )
      .subscribe((full) => {
        if (full) {
          this.detail.set(full);
        }
      });
  }

  /**
   * Builds a minimal detail object from the list row while loading.
   *
   * @returns Preview detail or null
   */
  private previewDetail(): PokemonDetail | null {
    const p = this.pokemon();
    if (!p) {
      return null;
    }
    return {
      ...p,
      baseExperience: 0,
      captureRate: 0,
      flavorText: '',
      evolutionLine: [],
      abilities: p.abilities ?? [],
      moves: p.moves ?? [],
    };
  }

  /**
   * Returns max stat value for bar width scaling.
   *
   * @returns Highest base stat on the current Pokémon
   */
  maxStat(): number {
    return Math.max(...this.statRows().map((s) => s.value), 1);
  }

  /**
   * Builds a trusted YouTube embed URL for the current Pokémon.
   *
   * @returns SafeResourceUrl for iframe src
   */
  videoUrl(): SafeResourceUrl | null {
    const p = this.display();
    if (!p) {
      return null;
    }
    const url = POKEMON_VIDEO_MAP[p.id] ?? null;
    if (!url) {
      return null;
    }
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  /**
   * Returns whether a mapped video exists for this Pokémon.
   *
   * @returns True when a custom video mapping exists
   */
  hasMappedVideo(): boolean {
    const p = this.display();
    return !!p && !!POKEMON_VIDEO_MAP[p.id];
  }

  /**
   * Returns the cry audio URL for the active Pokémon.
   *
   * @returns OGG cry URL
   */
  cryUrl(): string {
    const id = this.display()?.id ?? 0;
    return `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${id}.ogg`;
  }

  /**
   * Formats height from decimeters to meters.
   *
   * @param decimeters - PokéAPI height value
   * @returns Human-readable height
   */
  formatHeight(decimeters: number): string {
    return `${(decimeters / 10).toFixed(1)} m`;
  }

  /**
   * Formats weight from hectograms to kilograms.
   *
   * @param hectograms - PokéAPI weight value
   * @returns Human-readable weight
   */
  formatWeight(hectograms: number): string {
    return `${(hectograms / 10).toFixed(1)} kg`;
  }

  /**
   * Toggles custom video overlay play state.
   */
  toggleVideo(): void {
    this.videoPlaying = !this.videoPlaying;
  }

  /**
   * Emits close to parent shell.
   */
  close(): void {
    this.closed.emit();
  }
}
