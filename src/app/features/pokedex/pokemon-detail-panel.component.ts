import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Pokemon } from '../../core/models/pokemon.model';
import {
  DEFAULT_POKEMON_VIDEO,
  POKEMON_VIDEO_MAP,
} from '../../core/constants/api.constants';
import { TypeBadgeComponent } from '../../shared/components/type-badge/type-badge.component';
import { PokemonGraphqlService } from '../../core/services/pokemon-graphql.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { of, switchMap } from 'rxjs';

/**
 * Slide-in side panel with Pokémon details, video, and cry audio.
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
  readonly pokemon = input<Pokemon | null>(null);
  readonly closed = output<void>();

  private readonly sanitizer = inject(DomSanitizer);
  private readonly pokemonApi = inject(PokemonGraphqlService);

  videoPlaying = false;
  audioPlaying = false;

  readonly abilities = toSignal(
    of(null).pipe(
      switchMap(() => {
        const p = this.pokemon();
        return p ? this.pokemonApi.fetchAbilities(p.id) : of([]);
      }),
    ),
    { initialValue: [] },
  );

  /**
   * Builds a trusted YouTube embed URL for the current Pokémon.
   *
   * @returns SafeResourceUrl for iframe src
   */
  videoUrl(): SafeResourceUrl | null {
    const p = this.pokemon();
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
    const p = this.pokemon();
    return !!p && !!POKEMON_VIDEO_MAP[p.id];
  }

  /**
   * Returns the cry audio URL for the active Pokémon.
   *
   * @returns OGG cry URL
   */
  cryUrl(): string {
    const id = this.pokemon()?.id ?? 0;
    return `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${id}.ogg`;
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
