import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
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
  imports: [ReactiveFormsModule],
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

  readonly trainers = toSignal(
    this.store.getState$().pipe(map((s) => s.trainers)),
    { initialValue: [] },
  );

  readonly form = this.fb.group({
    name: [''],
    region: [''],
    badge_count: [0],
    rank: [''],
  });

  /**
   * Loads the active trainer into the profile form.
   */
  ngOnInit(): void {
    this.ui.activeTab.set('profile');
    const trainer = this.activeTrainer();
    if (trainer) {
      this.form.patchValue(trainer);
    }
  }

  /**
   * Returns the trainer matching the current signal id.
   *
   * @returns Trainer or undefined
   */
  activeTrainer() {
    return this.trainers().find((t) => t.id === this.ui.currentTrainerId());
  }

  /**
   * Persists profile edits through updateTrainer mutation.
   */
  save(): void {
    const id = this.ui.currentTrainerId();
    const value = this.form.getRawValue();
    this.trainerApi
      .updateTrainer({
        id,
        name: value.name ?? undefined,
        region: value.region ?? undefined,
        badge_count: Number(value.badge_count),
        rank: value.rank ?? undefined,
      })
      .subscribe({
        next: () => this.toast.show('Profile updated', 'success'),
        error: () => this.toast.show('Profile update failed', 'error'),
      });
  }
}
