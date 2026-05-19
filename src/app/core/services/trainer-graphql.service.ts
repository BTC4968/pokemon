import { Injectable, inject } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { HttpLink } from 'apollo-angular/http';
import { InMemoryCache } from '@apollo/client/core';
import { map, tap } from 'rxjs';
import { LOCAL_GRAPHQL_URL } from '../constants/api.constants';
import { Battle, Team, Trainer } from '../models/trainer.model';
import {
  CREATE_BATTLE,
  CREATE_TEAM,
  DELETE_TEAM,
  GET_BATTLES,
  GET_BATTLE_LOG,
  GET_TEAMS,
  GET_TRAINERS,
  UPDATE_TEAM,
  UPDATE_TRAINER,
} from '../graphql/trainer.queries';
import { TrainerStore } from '../../state/trainer.store';

/**
 * GraphQL operations against the local json-graphql-server mock API.
 */
@Injectable({ providedIn: 'root' })
export class TrainerGraphqlService {
  private readonly apollo = inject(Apollo);
  private readonly httpLink = inject(HttpLink);
  private readonly store = inject(TrainerStore);
  private localReady = false;

  /**
   * Ensures the named Apollo client for the local server exists.
   */
  private ensureLocalClient(): void {
    if (this.localReady) {
      return;
    }
    this.apollo.create(
      {
        link: this.httpLink.create({ uri: LOCAL_GRAPHQL_URL }),
        cache: new InMemoryCache(),
      },
      'local',
    );
    this.localReady = true;
  }

  /**
   * Loads all trainers from the mock API.
   *
   * @returns Observable Trainer array
   */
  loadTrainers() {
    this.ensureLocalClient();
    this.store.patch({ loading: true, error: null });
    return this.apollo
      .use('local')
      .query<{ trainers: Trainer[] }>({ query: GET_TRAINERS })
      .pipe(
        map((res) => res.data?.trainers ?? []),
        tap({
          next: (trainers) => this.store.patch({ trainers, loading: false }),
          error: (err) =>
            this.store.patch({ loading: false, error: err?.message ?? 'Trainer API offline' }),
        }),
      );
  }

  /**
   * Loads teams for a trainer id.
   *
   * @param trainerId - Trainer primary key
   * @returns Observable Team list
   */
  loadTeams(trainerId: number) {
    this.ensureLocalClient();
    return this.apollo
      .use('local')
      .query<{ teams: Team[] }>({
        query: GET_TEAMS,
        variables: { trainerId },
      })
      .pipe(
        map((res) => res.data?.teams ?? []),
        tap((teams) => this.store.patch({ teams })),
      );
  }

  /**
   * Loads battle history for a trainer.
   *
   * @param trainerId - Trainer id
   * @returns Observable Battle list
   */
  loadBattles(trainerId: number) {
    this.ensureLocalClient();
    return this.apollo
      .use('local')
      .query<{ battles: Battle[] }>({
        query: GET_BATTLES,
        variables: { trainerId },
      })
      .pipe(
        map((res) => res.data?.battles ?? []),
        tap((battles) => this.store.patch({ battles })),
      );
  }

  /**
   * Loads the full battle log table for polling.
   *
   * @returns Observable battle log entries
   */
  loadBattleLog() {
    this.ensureLocalClient();
    return this.apollo
      .use('local')
      .query<{ battle_log: import('../models/trainer.model').BattleLogEntry[] }>({
        query: GET_BATTLE_LOG,
      })
      .pipe(map((res) => res.data?.battle_log ?? []));
  }

  /**
   * Creates a team with optimistic UI update and rollback on failure.
   *
   * @param input - Team payload
   * @returns Observable confirmed Team
   */
  createTeam(input: { trainer_id: number; name: string; pokemon_ids: number[] }) {
    this.ensureLocalClient();
    const tempId = -Date.now();
    const optimistic: Team = {
      id: tempId,
      trainer_id: input.trainer_id,
      name: input.name,
      pokemon_ids: input.pokemon_ids,
      created_at: new Date().toISOString(),
    };
    this.store.addTeamOptimistic(optimistic);

    return this.apollo
      .use('local')
      .mutate<{ createTeam: Team }>({
        mutation: CREATE_TEAM,
        variables: input,
      })
      .pipe(
        map((res) => res.data?.createTeam as Team),
        tap({
          next: (team) => this.store.confirmTeam(tempId, team),
          error: () => this.store.rollbackTeam(tempId),
        }),
      );
  }

  /**
   * Updates an existing team on the mock server.
   *
   * @param id - Team id
   * @param name - Team name
   * @param pokemon_ids - Member ids
   * @returns Observable updated Team
   */
  updateTeam(id: number, name: string, pokemon_ids: number[]) {
    this.ensureLocalClient();
    return this.apollo
      .use('local')
      .mutate<{ updateTeam: Team }>({
        mutation: UPDATE_TEAM,
        variables: { id, name, pokemon_ids },
      })
      .pipe(map((res) => res.data?.updateTeam as Team));
  }

  /**
   * Deletes a team by id.
   *
   * @param id - Team id
   * @returns Observable delete result
   */
  deleteTeam(id: number) {
    this.ensureLocalClient();
    return this.apollo.use('local').mutate({
      mutation: DELETE_TEAM,
      variables: { id },
    });
  }

  /**
   * Logs a new battle result via mutation.
   *
   * @param battle - Battle input fields
   * @returns Observable created Battle
   */
  logBattle(battle: Omit<Battle, 'id'>) {
    this.ensureLocalClient();
    return this.apollo
      .use('local')
      .mutate<{ createBattle: Battle }>({
        mutation: CREATE_BATTLE,
        variables: battle,
      })
      .pipe(
        map((res) => res.data?.createBattle as Battle),
        tap((created) => this.store.patch({ battles: [...this.store.snapshot().battles, created] })),
      );
  }

  /**
   * Updates trainer profile fields.
   *
   * @param trainer - Partial trainer update with id
   * @returns Observable updated Trainer
   */
  updateTrainer(trainer: Partial<Trainer> & { id: number }) {
    this.ensureLocalClient();
    return this.apollo
      .use('local')
      .mutate<{ updateTrainer: Trainer }>({
        mutation: UPDATE_TRAINER,
        variables: trainer,
      })
      .pipe(
        map((res) => res.data?.updateTrainer as Trainer),
        tap((updated) => {
          const trainers = this.store.snapshot().trainers.map((t) =>
            t.id === updated.id ? updated : t,
          );
          this.store.patch({ trainers });
        }),
      );
  }
}
