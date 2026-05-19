import { gql } from 'apollo-angular';

/** All trainers from the mock server (json-graphql-server uses allTrainers). */
export const GET_TRAINERS = gql`
  query GetTrainers {
    allTrainers {
      id
      name
      badge_count
      region
      avatar_url
      rank
    }
  }
`;

/** All teams (filtered client-side by trainer id). */
export const GET_TEAMS = gql`
  query GetTeams {
    allTeams {
      id
      trainer_id
      name
      pokemon_ids
      created_at
    }
  }
`;

/** All battles (filtered client-side by trainer id). */
export const GET_BATTLES = gql`
  query GetBattles {
    allBattles {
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
    allBattleLogs {
      id
      battle_id
      timestamp
      message
      severity
    }
  }
`;

/** Create a new team (json-graphql-server uses flat mutation args). */
export const CREATE_TEAM = gql`
  mutation CreateTeam(
    $trainer_id: ID!
    $name: String!
    $pokemon_ids: [Int]!
    $created_at: String!
  ) {
    createTeam(
      trainer_id: $trainer_id
      name: $name
      pokemon_ids: $pokemon_ids
      created_at: $created_at
    ) {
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
  mutation UpdateTeam($id: ID!, $name: String!, $pokemon_ids: [Int]!) {
    updateTeam(id: $id, name: $name, pokemon_ids: $pokemon_ids) {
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
  mutation DeleteTeam($id: ID!) {
    deleteTeam(id: $id) {
      id
    }
  }
`;

/** Log a new battle result. */
export const CREATE_BATTLE = gql`
  mutation CreateBattle(
    $trainer_id: ID!
    $opponent_name: String!
    $team_id: ID!
    $result: String!
    $date: String!
    $score_trainer: Int!
    $score_opponent: Int!
  ) {
    createBattle(
      trainer_id: $trainer_id
      opponent_name: $opponent_name
      team_id: $team_id
      result: $result
      date: $date
      score_trainer: $score_trainer
      score_opponent: $score_opponent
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
  mutation UpdateTrainer(
    $id: ID!
    $name: String
    $badge_count: Int
    $rank: String
    $region: String
  ) {
    updateTrainer(
      id: $id
      name: $name
      badge_count: $badge_count
      rank: $rank
      region: $region
    ) {
      id
      name
      badge_count
      region
      avatar_url
      rank
    }
  }
`;
