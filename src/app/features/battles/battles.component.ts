import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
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
    this.store.getState$().pipe(map((s) => s.battles)),
    { initialValue: [] },
  );

  readonly liveFeed = toSignal(
    this.store.getState$().pipe(map((s) => s.liveFeed)),
    { initialValue: [] },
  );

  readonly logForm = this.fb.group({
    opponent_name: ['', Validators.required],
    team_id: [1, Validators.required],
    result: ['win', Validators.required],
    score_trainer: [3, [Validators.required, Validators.min(0)]],
    score_opponent: [1, [Validators.required, Validators.min(0)]],
  });

  /**
   * Sets active tab when the view loads.
   */
  ngOnInit(): void {
    this.ui.activeTab.set('battles');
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
          this.logForm.reset({
            opponent_name: '',
            team_id: 1,
            result: 'win',
            score_trainer: 3,
            score_opponent: 1,
          });
        },
        error: () => this.toast.show('Could not log battle (is mock API running?)', 'error'),
      });
  }
}
