import { ChangeDetectionStrategy, Component, computed, inject, OnInit } from '@angular/core';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { toSignal } from '@angular/core/rxjs-interop';
import { AppSignalsService } from '../../core/services/app-signals.service';
import { TrainerSelectors } from '../../state/trainer.selectors';
import { Pokemon } from '../../core/models/pokemon.model';

/**
 * Analytics dashboard with animated Chart.js visualizations.
 */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [BaseChartDirective],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent implements OnInit {
  readonly ui = inject(AppSignalsService);
  private readonly trainerSelectors = inject(TrainerSelectors);

  readonly monthly = toSignal(this.trainerSelectors.battlesByMonth$, { initialValue: [] });
  readonly teams = toSignal(this.trainerSelectors.teamsWithStats$, { initialValue: [] });

  /**
   * Sets the active tab when dashboard loads.
   */
  ngOnInit(): void {
    this.ui.activeTab.set('dashboard');
  }

  readonly radarData = computed<ChartConfiguration<'radar'>['data']>(() => {
    const p = this.ui.selectedPokemon();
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
        },
      ],
    };
  });

  readonly barData = computed<ChartConfiguration<'bar'>['data']>(() => {
    const rows = this.monthly();
    return {
      labels: rows.map((r) => r.month),
      datasets: [
        { label: 'Wins', data: rows.map((r) => r.wins), backgroundColor: '#22c55e' },
        { label: 'Losses', data: rows.map((r) => r.losses), backgroundColor: '#ef4444' },
      ],
    };
  });

  readonly doughnutData = computed<ChartConfiguration<'doughnut'>['data']>(() => {
    const coverage = this.ui.teamTypeCoverage();
    const labels = Object.keys(coverage);
    return {
      labels,
      datasets: [
        {
          data: labels.map((l) => coverage[l]),
          backgroundColor: ['#f97316', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#ec4899'],
        },
      ],
    };
  });

  readonly radarOptions: ChartConfiguration<'radar'>['options'] = {
    responsive: true,
    animation: { duration: 600 },
    scales: { r: { suggestedMin: 0, suggestedMax: 160 } },
  };

  readonly barOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    animation: { duration: 600 },
    scales: { x: { stacked: false }, y: { beginAtZero: true } },
  };

  readonly doughnutOptions: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    animation: { duration: 600 },
  };

  /**
   * Picks a sample Pokémon for radar preview when none selected.
   *
   * @param list - Cached Pokémon
   */
  ensureSelection(list: Pokemon[]): void {
    if (!this.ui.selectedPokemon() && list[0]) {
      this.ui.selectPokemon(list[0]);
    }
  }
}
