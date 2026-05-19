import { gql } from 'apollo-angular';

/** Paginated Pokémon list with types, stats, and sprites. */
export const GET_POKEMON_LIST = gql`
  query GetPokemon($limit: Int, $offset: Int) {
    pokemon_v2_pokemon(limit: $limit, offset: $offset, order_by: { id: asc }) {
      id
      name
      height
      weight
      pokemon_v2_pokemontypes {
        pokemon_v2_type {
          name
        }
      }
      pokemon_v2_pokemonstats {
        base_stat
        pokemon_v2_stat {
          name
        }
      }
      pokemon_v2_pokemonsprites {
        sprites
      }
    }
  }
`;

/** Single Pokémon with stats, types, sprites, and moves. */
export const GET_POKEMON_BY_ID = gql`
  query GetPokemonById($id: Int!) {
    pokemon_v2_pokemon_by_pk(id: $id) {
      id
      name
      height
      weight
      pokemon_v2_pokemontypes {
        pokemon_v2_type {
          name
        }
      }
      pokemon_v2_pokemonstats {
        base_stat
        pokemon_v2_stat {
          name
        }
      }
      pokemon_v2_pokemonsprites {
        sprites
      }
      pokemon_v2_pokemonmoves(limit: 12) {
        pokemon_v2_move {
          name
        }
      }
    }
  }
`;

/** Type damage relations for matchup matrix. */
export const GET_TYPES = gql`
  query GetTypes {
    pokemon_v2_type {
      id
      name
      pokemon_v2_typeefficacies {
        damage_factor
        pokemonV2TypeByTargetTypeId {
          name
        }
      }
    }
  }
`;

/** Abilities for a single Pokémon. */
export const GET_ABILITIES = gql`
  query GetAbilities($pokemonId: Int!) {
    pokemon_v2_pokemonability(where: { pokemon_id: { _eq: $pokemonId } }) {
      pokemon_v2_ability {
        name
        pokemon_v2_abilityeffecttexts(where: { language_id: { _eq: 9 } }) {
          effect
          short_effect
        }
      }
      is_hidden
    }
  }
`;

/** Search Pokémon by name prefix for autocomplete. */
export const SEARCH_POKEMON = gql`
  query SearchPokemon($pattern: String!, $limit: Int = 20) {
    pokemon_v2_pokemon(
      where: { name: { _ilike: $pattern } }
      limit: $limit
      order_by: { id: asc }
    ) {
      id
      name
      pokemon_v2_pokemontypes {
        pokemon_v2_type {
          name
        }
      }
      pokemon_v2_pokemonsprites {
        sprites
      }
      pokemon_v2_pokemonstats {
        base_stat
        pokemon_v2_stat {
          name
        }
      }
    }
  }
`;
