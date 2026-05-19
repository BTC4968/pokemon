import { ChangeDetectionStrategy, Component, computed, inject, OnInit } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { catchError, combineLatest, forkJoin, map, of } from 'rxjs';
import { AppSignalsService } from '../../core/services/app-signals.service';
import { PokemonGraphqlService } from '../../core/services/pokemon-graphql.service';
import { TrainerGraphqlService } from '../../core/services/trainer-graphql.service';
import { Pokemon } from '../../core/models/pokemon.model';
import { PokemonStore } from '../../state/pokemon.store';
import { TrainerSelectors } from '../../state/trainer.selectors';
import { TrainerStore } from '../../state/trainer.store';
import { getTypeColor } from '../../core/utils/type-colors';

/**
 * Chart panel embedded in the Pokédex page (radar, battles, team types).
 */
@Component({
  selector: 'app-pokedex-charts',
  standalone: true,
  imports: [BaseChartDirective],
  templateUrl: './pokedex-charts.component.html',
  styleUrl: './pokedex-charts.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PokedexChartsComponent implements OnInit {
  readonly ui = inject(AppSignalsService);
  private readonly trainerSelectors = inject(TrainerSelectors);
  private readonly trainerApi = inject(TrainerGraphqlService);
  private readonly pokemonApi = inject(PokemonGraphqlService);
  private readonly pokemonStore = inject(PokemonStore);
  private readonly trainerStore = inject(TrainerStore);

  private readonly currentTrainerId$ = toObservable(this.ui.currentTrainerId);

  readonly monthly = toSignal(this.trainerSelectors.battlesByMonth$, { initialValue: [] });
  readonly teams = toSignal(
    combineLatest([this.trainerSelectors.teamsWithStats$, this.currentTrainerId$]).pipe(
      map(([teams, trainerId]) => teams.filter((t) => Number(t.trainer_id) === Number(trainerId))),
    ),
    { initialValue: [] },
  );

  readonly radarPokemon = computed(() => this.ui.selectedPokemon());

  readonly chartTeam = computed(() => {
    const list = this.teams();
    return list.find((t) => t.pokemon_ids.length > 0) ?? null;
  });

  readonly radarData = computed<ChartConfiguration<'radar'>['data']>(() => {
    const p = this.radarPokemon();
    if (!p) {
      return { labels: ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'], datasets: [] };
    }
    return {
      labels: ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'],
      datasets: [
        {
          label: p.name,
          data: [
            p.stats.hp,
            p.stats.attack,
            p.stats.defense,
            p.stats['special-attack'],
            p.stats['special-defense'],
            p.stats.speed,
          ],
          borderColor: '#60a5fa',
          backgroundColor: 'rgba(96, 165, 250, 0.35)',
          pointBackgroundColor: '#93c5fd',
        },
      ],
    };
  });

  readonly barData = computed<ChartConfiguration<'bar'>['data']>(() => {
    const rows = this.monthly();
    return {
      labels: rows.map((r) => this.formatMonthLabel(r.month)),
      datasets: [
        { label: 'Wins', data: rows.map((r) => r.wins), backgroundColor: '#22c55e' },
        { label: 'Losses', data: rows.map((r) => r.losses), backgroundColor: '#ef4444' },
      ],
    };
  });

  readonly doughnutData = computed<ChartConfiguration<'doughnut'>['data']>(() => {
    const coverage = this.teamTypeCoverageChart();
    const labels = Object.keys(coverage);
    return {
      labels,
      datasets: [
        {
          data: labels.map((l) => coverage[l]),
          backgroundColor: labels.map((l) => getTypeColor(l)),
          borderColor: '#0f172a',
          borderWidth: 2,
        },
      ],
    };
  });

  readonly radarOptions: ChartConfiguration<'radar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 600 },
    layout: { padding: { top: 8, bottom: 8, left: 12, right: 12 } },
    scales: {
      r: {
        suggestedMin: 0,
        suggestedMax: 200,
        ticks: {
          stepSize: 50,
          color: '#94a3b8',
          backdropColor: 'transparent',
          font: { size: 11 },
        },
        grid: { color: 'rgba(148, 163, 184, 0.25)' },
        angleLines: { color: 'rgba(148, 163, 184, 0.2)' },
        pointLabels: {
          color: '#e2e8f0',
          font: { size: 13, weight: 'bold' },
        },
      },
    },
    plugins: {
      legend: { display: false },
    },
  };

  readonly barOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 600 },
    scales: {
      x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148, 163, 184, 0.12)' } },
      y: { beginAtZero: true, ticks: { color: '#94a3b8', stepSize: 1 }, grid: { color: 'rgba(148, 163, 184, 0.12)' } },
    },
    plugins: { legend: { labels: { color: '#e2e8f0' } } },
  };

  readonly doughnutOptions: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 600 },
    layout: { padding: { top: 4, bottom: 16, left: 8, right: 8 } },
    plugins: {
      legend: {
        position: 'bottom',
        align: 'start',
        labels: {
          color: '#e2e8f0',
          padding: 14,
          boxWidth: 14,
          boxHeight: 14,
          usePointStyle: true,
          pointStyle: 'rectRounded',
        },
      },
    },
  };

  /**
   * Loads trainer battles/teams for chart data.
   */
  ngOnInit(): void {
    const trainerId = this.ui.currentTrainerId();
    this.trainerApi.loadBattles(trainerId).subscribe();
    this.trainerApi.loadTeams(trainerId).subscribe(() => this.prefetchTeamPokemon());
  }

  /**
   * Type counts from saved team or builder draft.
   *
   * @returns Type slug to count map
   */
  teamTypeCoverageChart(): Record<string, number> {
    const fromTeam = this.chartTeam()?.typeCounts ?? {};
    if (Object.keys(fromTeam).length) {
      return fromTeam;
    }
    return this.ui.teamTypeCoverage();
  }

  /**
   * Whether the doughnut chart has data.
   *
   * @returns True when type coverage exists
   */
  hasTeamCoverage(): boolean {
    return Object.keys(this.teamTypeCoverageChart()).length > 0;
  }

  private formatMonthLabel(monthKey: string): string {
    const [year, month] = monthKey.split('-').map(Number);
    if (!year || !month) {
      return monthKey;
    }
    return new Date(year, month - 1, 1).toLocaleDateString('en-US', {
      month: 'short',
      year: '2-digit',
    });
  }

  private prefetchTeamPokemon(): void {
    const trainerId = this.ui.currentTrainerId();
    const teams = this.trainerStore
      .snapshot()
      .teams.filter((t) => Number(t.trainer_id) === trainerId);
    const ids = [...new Set(teams.flatMap((t) => t.pokemon_ids))];
    const cached = new Set(this.pokemonStore.snapshot().pokemon.map((p) => p.id));
    const missing = ids.filter((id) => !cached.has(id));
    if (!missing.length) {
      return;
    }

    forkJoin(
      missing.map((id) =>
        this.pokemonApi.fetchPokemonById(id).pipe(catchError(() => of(null as Pokemon | null))),
      ),
    ).subscribe((batch) => {
      const loaded = batch.filter((p): p is Pokemon => !!p);
      if (loaded.length) {
        this.pokemonStore.upsertPokemon(loaded);
      }
    });
  }
}
