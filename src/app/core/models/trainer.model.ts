/** Trainer profile from the local mock GraphQL API. */
export interface Trainer {
  id: number;
  name: string;
  badge_count: number;
  region: string;
  avatar_url: string;
  rank: string;
}

/** Trainer team persisted via local mutations. */
export interface Team {
  id: number;
  trainer_id: number;
  name: string;
  pokemon_ids: number[];
  created_at: string;
}

/** Battle history row for a trainer. */
export interface Battle {
  id: number;
  trainer_id: number;
  opponent_name: string;
  team_id: number;
  result: 'win' | 'loss';
  date: string;
  score_trainer: number;
  score_opponent: number;
}

/** Live battle log entry (polled from mock server). */
export interface BattleLogEntry {
  id: number;
  battle_id: number;
  timestamp: string;
  message: string;
  severity: 'success' | 'info' | 'danger' | 'warning';
}

/** Input for creating or updating a team. */
export interface TeamInput {
  trainer_id: number;
  name: string;
  pokemon_ids: number[];
}
