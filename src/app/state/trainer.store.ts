import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Battle, BattleLogEntry, Team, Trainer } from '../core/models/trainer.model';

/** Trainer, team, and battle state shape. */
export interface TrainerState {
  trainers: Trainer[];
  teams: Team[];
  battles: Battle[];
  battleLog: BattleLogEntry[];
  liveFeed: BattleLogEntry[];
  loading: boolean;
  error: string | null;
}

const INITIAL_STATE: TrainerState = {
  trainers: [],
  teams: [],
  battles: [],
  battleLog: [],
  liveFeed: [],
  loading: false,
  error: null,
};

/**
 * BehaviorSubject store for local trainer GraphQL data.
 */
@Injectable({ providedIn: 'root' })
export class TrainerStore {
  private readonly state$ = new BehaviorSubject<TrainerState>(INITIAL_STATE);

  /**
   * Exposes the trainer state BehaviorSubject.
   *
   * @returns State subject
   */
  getState$(): BehaviorSubject<TrainerState> {
    return this.state$;
  }

  /**
   * Returns the current trainer state snapshot.
   *
   * @returns TrainerState snapshot
   */
  snapshot(): TrainerState {
    return this.state$.getValue();
  }

  /**
   * Applies a partial patch to trainer state.
   *
   * @param patch - Partial update
   */
  patch(patch: Partial<TrainerState>): void {
    this.state$.next({ ...this.snapshot(), ...patch });
  }

  /**
   * Optimistically inserts a team before the server confirms.
   *
   * @param team - Provisional team row
   */
  addTeamOptimistic(team: Team): void {
    this.patch({ teams: [...this.snapshot().teams, team] });
  }

  /**
   * Rolls back an optimistic team on mutation failure.
   *
   * @param tempId - Temporary negative id used for optimistic row
   */
  rollbackTeam(tempId: number): void {
    this.patch({ teams: this.snapshot().teams.filter((t) => t.id !== tempId) });
  }

  /**
   * Replaces a provisional team with the server response.
   *
   * @param tempId - Temporary id
   * @param confirmed - Confirmed team from API
   */
  confirmTeam(tempId: number, confirmed: Team): void {
    this.patch({
      teams: this.snapshot().teams.map((t) => (t.id === tempId ? confirmed : t)),
    });
  }

  /**
   * Appends only new battle log entries to the live feed.
   *
   * @param entries - Fresh log rows
   */
  appendLiveFeed(entries: BattleLogEntry[]): void {
    if (!entries.length) {
      return;
    }
    const existing = new Set(this.snapshot().liveFeed.map((e) => e.id));
    const fresh = entries.filter((e) => !existing.has(e.id));
    if (fresh.length) {
      this.patch({ liveFeed: [...fresh, ...this.snapshot().liveFeed].slice(0, 50) });
    }
  }
}
