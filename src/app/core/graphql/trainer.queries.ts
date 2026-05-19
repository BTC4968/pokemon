import { gql } from 'apollo-angular';

/** All trainers from the mock server. */
export const GET_TRAINERS = gql`
  query GetTrainers {
    trainers {
      id
      name
      badge_count
      region
      avatar_url
      rank
    }
  }
`;

/** Teams filtered by trainer id. */
export const GET_TEAMS = gql`
  query GetTeams($trainerId: Int) {
    teams(filter: { trainer_id: $trainerId }) {
      id
      trainer_id
      name
      pokemon_ids
      created_at
    }
  }
`;

/** Battles for a trainer. */
export const GET_BATTLES = gql`
  query GetBattles($trainerId: Int) {
    battles(filter: { trainer_id: $trainerId }) {
      id
      trainer_id
      opponent_name
      team_id
      result
      date
      score_trainer
      score_opponent
    }
  }
`;

/** Full battle log for polling subscription simulation. */
export const GET_BATTLE_LOG = gql`
  query GetBattleLog {
    battle_log {
      id
      battle_id
      timestamp
      message
      severity
    }
  }
`;

/** Create a new team. */
export const CREATE_TEAM = gql`
  mutation CreateTeam($trainer_id: Int!, $name: String!, $pokemon_ids: [Int]) {
    createTeam(team: { trainer_id: $trainer_id, name: $name, pokemon_ids: $pokemon_ids }) {
      id
      trainer_id
      name
      pokemon_ids
      created_at
    }
  }
`;

/** Update an existing team. */
export const UPDATE_TEAM = gql`
  mutation UpdateTeam($id: Int!, $name: String!, $pokemon_ids: [Int]) {
    updateTeam(id: $id, team: { name: $name, pokemon_ids: $pokemon_ids }) {
      id
      trainer_id
      name
      pokemon_ids
      created_at
    }
  }
`;

/** Delete a team by id. */
export const DELETE_TEAM = gql`
  mutation DeleteTeam($id: Int!) {
    deleteTeam(id: $id) {
      id
    }
  }
`;

/** Log a new battle result. */
export const CREATE_BATTLE = gql`
  mutation CreateBattle(
    $trainer_id: Int!
    $opponent_name: String!
    $team_id: Int!
    $result: String!
    $date: String!
    $score_trainer: Int!
    $score_opponent: Int!
  ) {
    createBattle(
      battle: {
        trainer_id: $trainer_id
        opponent_name: $opponent_name
        team_id: $team_id
        result: $result
        date: $date
        score_trainer: $score_trainer
        score_opponent: $score_opponent
      }
    ) {
      id
      trainer_id
      opponent_name
      team_id
      result
      date
      score_trainer
      score_opponent
    }
  }
`;

/** Update trainer profile fields. */
export const UPDATE_TRAINER = gql`
  mutation UpdateTrainer($id: Int!, $name: String, $badge_count: Int, $rank: String, $region: String) {
    updateTrainer(id: $id, trainer: { name: $name, badge_count: $badge_count, rank: $rank, region: $region }) {
      id
      name
      badge_count
      region
      avatar_url
      rank
    }
  }
`;
