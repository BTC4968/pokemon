import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { combineLatest, map } from 'rxjs';
import { AppSignalsService } from '../../core/services/app-signals.service';
import { TrainerGraphqlService } from '../../core/services/trainer-graphql.service';
import { TrainerStore } from '../../state/trainer.store';
import { ToastService } from '../../core/services/toast.service';

/**
 * Battle history view with live log feed and battle logging form.
 */
@Component({
  selector: 'app-battles',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe, DecimalPipe],
  templateUrl: './battles.component.html',
  styleUrl: './battles.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BattlesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly ui = inject(AppSignalsService);
  private readonly trainerApi = inject(TrainerGraphqlService);
  private readonly store = inject(TrainerStore);
  private readonly toast = inject(ToastService);

  readonly battles = toSignal(
    combineLatest([
      this.store.getState$().pipe(map((s) => s.battles)),
      toObservable(this.ui.currentTrainerId),
    ]).pipe(
      map(([battles, trainerId]) => battles.filter((b) => Number(b.trainer_id) === Number(trainerId))),
    ),
    { initialValue: [] },
  );

  readonly teams = toSignal(
    combineLatest([
      this.store.getState$().pipe(map((s) => s.teams)),
      toObservable(this.ui.currentTrainerId),
    ]).pipe(
      map(([teams, trainerId]) => teams.filter((t) => Number(t.trainer_id) === Number(trainerId))),
    ),
    { initialValue: [] },
  );

  readonly liveFeed = toSignal(
    this.store.getState$().pipe(map((s) => s.liveFeed)),
    { initialValue: [] },
  );

  /** Win/loss stats for the active trainer only. */
  readonly battleStats = computed(() => {
    const list = this.battles();
    const wins = list.filter((b) => String(b.result).toLowerCase() === 'win').length;
    const losses = list.length - wins;
    return {
      wins,
      losses,
      total: list.length,
      ratio: list.length ? wins / list.length : 0,
    };
  });

  readonly logForm = this.fb.group({
    opponent_name: ['', Validators.required],
    team_id: [0, [Validators.required, Validators.min(1)]],
    result: ['win', Validators.required],
    score_trainer: [3, [Validators.required, Validators.min(0)]],
    score_opponent: [1, [Validators.required, Validators.min(0)]],
  });

  /**
   * Sets active tab when the view loads.
   */
  ngOnInit(): void {
    this.ui.activeTab.set('battles');
    const firstTeam = this.teams()[0];
    if (firstTeam) {
      this.logForm.patchValue({ team_id: firstTeam.id });
    }
  }

  /**
   * Win rate as a percentage for the stat card.
   *
   * @returns Percentage 0–100
   */
  winRatePercent(): number {
    return this.battleStats().ratio * 100;
  }

  /**
   * Submits a new battle via GraphQL mutation.
   */
  logBattle(): void {
    if (this.logForm.invalid) {
      this.logForm.markAllAsTouched();
      return;
    }
    const value = this.logForm.getRawValue();
    this.trainerApi
      .logBattle({
        trainer_id: this.ui.currentTrainerId(),
        opponent_name: String(value.opponent_name),
        team_id: Number(value.team_id),
        result: value.result as 'win' | 'loss',
        date: new Date().toISOString().slice(0, 10),
        score_trainer: Number(value.score_trainer),
        score_opponent: Number(value.score_opponent),
      })
      .subscribe({
        next: () => {
          this.toast.show('Battle logged!', 'success');
          const teamId = this.teams()[0]?.id ?? 0;
          this.logForm.reset({
            opponent_name: '',
            team_id: teamId,
            result: 'win',
            score_trainer: 3,
            score_opponent: 1,
          });
        },
        error: () => this.toast.show('Could not log battle (is mock API running?)', 'error'),
      });
  }
}
