import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { AppSignalsService, AppTab } from '../../core/services/app-signals.service';
import { TrainerGraphqlService } from '../../core/services/trainer-graphql.service';
import { TrainerStore } from '../../state/trainer.store';
import { PokemonGraphqlService } from '../../core/services/pokemon-graphql.service';
import { PokemonStore } from '../../state/pokemon.store';
import { BattleFeedService } from '../../core/services/battle-feed.service';
import { routeAnimations } from '../../core/animations/route.animations';
import { ToastComponent } from '../../shared/components/toast/toast.component';

/**
 * Application shell with sidebar navigation and trainer switcher.
 */
@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ToastComponent],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
  animations: [routeAnimations],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShellComponent implements OnInit {
  readonly ui = inject(AppSignalsService);
  private readonly trainerApi = inject(TrainerGraphqlService);
  private readonly pokemonApi = inject(PokemonGraphqlService);
  private readonly pokemonStore = inject(PokemonStore);
  private readonly battleFeed = inject(BattleFeedService);
  private readonly trainerStore = inject(TrainerStore);

  readonly trainers = toSignal(
    this.trainerStore.getState$().pipe(map((s) => s.trainers)),
    { initialValue: [] },
  );

  readonly mobileNavOpen = signal(false);

  readonly navItems: { path: string; label: string; icon: string; tab: AppTab }[] = [
    { path: '/pokedex', label: 'Pokédex', icon: '📖', tab: 'pokedex' },
    { path: '/teams', label: 'Teams', icon: '🛡️', tab: 'teams' },
    { path: '/battles', label: 'Battle Log', icon: '⚔️', tab: 'battles' },
    { path: '/profile', label: 'Profile', icon: '👤', tab: 'profile' },
  ];

  readonly pageTitle = computed(() => {
    const titles: Record<AppTab, string> = {
      pokedex: 'Pokédex',
      teams: 'Teams',
      battles: 'Battle Log',
      profile: 'Profile',
    };
    return titles[this.ui.activeTab()] ?? 'Trainer HQ';
  });

  /**
   * Bootstraps trainer data, initial Pokémon batch, and battle feed polling.
   */
  ngOnInit(): void {
    this.trainerApi.loadTrainers().subscribe();
    this.battleFeed.start();
    this.refreshTrainerData();
    this.loadPokemonBatch(0);
    this.pokemonApi.fetchTypeMatchups().subscribe((efficacies) => {
      this.pokemonStore.patch({ typeEfficacies: efficacies });
    });
  }

  /**
   * Closes the mobile navigation drawer.
   */
  closeMobileNav(): void {
    if (this.mobileNavOpen()) {
      this.mobileNavOpen.set(false);
    }
  }

  /**
   * Reloads teams and battles when trainer changes.
   */
  refreshTrainerData(): void {
    const id = this.ui.currentTrainerId();
    this.trainerApi.loadTeams(id).subscribe();
    this.trainerApi.loadBattles(id).subscribe();
  }

  /**
   * Loads the next Pokémon batch for virtual scroll cache.
   *
   * @param offset - List offset
   */
  loadPokemonBatch(offset: number): void {
    this.ui.loading.set(true);
    this.pokemonApi.fetchPokemonPage(20, offset).subscribe({
      next: (batch) => {
        this.pokemonStore.upsertPokemon(batch);
        this.ui.loading.set(false);
      },
      error: () => this.ui.loading.set(false),
    });
  }
}
