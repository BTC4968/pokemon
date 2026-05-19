import { DestroyRef, Injectable, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval, switchMap, tap } from 'rxjs';
import { TrainerGraphqlService } from './trainer-graphql.service';
import { TrainerStore } from '../../state/trainer.store';

/**
 * Simulates a live battle log subscription by polling the mock GraphQL server.
 *
 * json-graphql-server does not expose durable WebSocket subscriptions in this
 * assessment setup, so we poll every 5s and emit only entries newer than the
 * last seen id — matching subscription UX without a WS transport.
 */
@Injectable({ providedIn: 'root' })
export class BattleFeedService {
  private readonly trainerApi = inject(TrainerGraphqlService);
  private readonly store = inject(TrainerStore);
  private readonly destroyRef = inject(DestroyRef);
  private lastSeenId = 0;
  private started = false;

  /**
   * Starts the polling feed until the host component is destroyed.
   */
  start(): void {
    if (this.started) {
      return;
    }
    this.started = true;

    interval(5000)
      .pipe(
        switchMap(() => this.trainerApi.loadBattleLog()),
        tap((entries) => {
          const fresh = entries.filter((e) => e.id > this.lastSeenId);
          if (fresh.length) {
            this.lastSeenId = Math.max(...entries.map((e) => e.id));
            this.store.appendLiveFeed(fresh);
          }
          this.store.patch({ battleLog: entries });
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }
}
