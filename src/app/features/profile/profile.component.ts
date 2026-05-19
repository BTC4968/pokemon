import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { AppSignalsService } from '../../core/services/app-signals.service';
import { TrainerStore } from '../../state/trainer.store';
import { TrainerGraphqlService } from '../../core/services/trainer-graphql.service';
import { ToastService } from '../../core/services/toast.service';

/**
 * Trainer profile editor backed by local GraphQL mutations.
 */
@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [ReactiveFormsModule, DecimalPipe],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly ui = inject(AppSignalsService);
  private readonly store = inject(TrainerStore);
  private readonly trainerApi = inject(TrainerGraphqlService);
  private readonly toast = inject(ToastService);

  readonly saving = signal(false);

  readonly trainers = toSignal(
    this.store.getState$().pipe(map((s) => s.trainers)),
    { initialValue: [] },
  );

  readonly activeTrainer = computed(() => {
    const id = Number(this.ui.currentTrainerId());
    return this.trainers().find((t) => Number(t.id) === id);
  });

  readonly teamCount = computed(() => {
    const id = this.ui.currentTrainerId();
    return this.store.snapshot().teams.filter((t) => Number(t.trainer_id) === Number(id)).length;
  });

  readonly battleStats = computed(() => this.ui.winLossRatio());

  readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    region: ['', Validators.required],
    badge_count: [0, [Validators.required, Validators.min(0), Validators.max(99)]],
    rank: ['', Validators.required],
  });

  constructor() {
    effect(() => {
      const trainer = this.activeTrainer();
      if (trainer) {
        this.form.patchValue(trainer, { emitEvent: false });
        this.form.markAsPristine();
      }
    });
  }

  /**
   * Sets the active tab when the profile view loads.
   */
  ngOnInit(): void {
    this.ui.activeTab.set('profile');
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
   * Reverts the form to the last saved trainer values.
   */
  resetForm(): void {
    const trainer = this.activeTrainer();
    if (trainer) {
      this.form.reset(trainer);
      this.form.markAsPristine();
    }
  }

  /**
   * Persists profile edits through updateTrainer mutation.
   */
  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const id = this.ui.currentTrainerId();
    const value = this.form.getRawValue();
    this.saving.set(true);
    this.trainerApi
      .updateTrainer({
        id,
        name: value.name ?? undefined,
        region: value.region ?? undefined,
        badge_count: Number(value.badge_count),
        rank: value.rank ?? undefined,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.form.markAsPristine();
          this.toast.show('Profile updated', 'success');
        },
        error: () => {
          this.saving.set(false);
          this.toast.show('Profile update failed', 'error');
        },
      });
  }
}
