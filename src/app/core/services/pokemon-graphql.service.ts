import { Injectable, inject } from '@angular/core';
import { Apollo, gql } from 'apollo-angular';
import { catchError, map, retry, throwError, timer } from 'rxjs';
import { Pokemon, TypeEfficacy } from '../models/pokemon.model';
import {
  GET_ABILITIES,
  GET_POKEMON_BY_ID,
  GET_POKEMON_LIST,
  GET_TYPES,
  SEARCH_POKEMON,
} from '../graphql/pokemon.queries';
import { mapAbilitiesFromApi, mapPokemonFromApi } from '../utils/pokemon.mapper';

/**
 * GraphQL client for the public PokéAPI endpoint.
 */
@Injectable({ providedIn: 'root' })
export class PokemonGraphqlService {
  private readonly apollo = inject(Apollo);

  /**
   * Fetches paginated Pokémon from the PokéAPI GraphQL endpoint.
   *
   * @param limit - Page size
   * @param offset - Offset index
   * @returns Observable of normalized Pokémon
   */
  fetchPokemonPage(limit: number, offset: number) {
    return this.apollo
      .query<{ pokemon_v2_pokemon: Array<Record<string, unknown>> }>({
        query: GET_POKEMON_LIST,
        variables: { limit, offset },
        fetchPolicy: 'network-only',
      })
      .pipe(
        retry({ count: 3, delay: () => timer(800) }),
        map((res) =>
          (res.data?.pokemon_v2_pokemon ?? []).map((raw) => mapPokemonFromApi(raw)),
        ),
        catchError((err) => throwError(() => err)),
      );
  }

  /**
   * Loads a single Pokémon with moves by id.
   *
   * @param id - Pokémon id
   * @returns Observable Pokemon detail
   */
  fetchPokemonById(id: number) {
    return this.apollo
      .query<{ pokemon_v2_pokemon_by_pk: Record<string, unknown> }>({
        query: GET_POKEMON_BY_ID,
        variables: { id },
      })
      .pipe(
        retry({ count: 3, delay: () => timer(800) }),
        map((res) => {
          const raw = res.data?.pokemon_v2_pokemon_by_pk;
          if (!raw) {
            throw new Error('Pokémon not found');
          }
          const pokemon = mapPokemonFromApi(raw);
          const moves =
            ((raw['pokemon_v2_pokemonmoves'] as Array<Record<string, unknown>>) ?? [])
              .map((m) => (m['pokemon_v2_move'] as Record<string, string>)?.['name'])
              .filter(Boolean) ?? [];
          return { ...pokemon, moves } as Pokemon;
        }),
      );
  }

  /**
   * Fetches abilities for a Pokémon id.
   *
   * @param pokemonId - Pokémon id
   * @returns Ability list observable
   */
  fetchAbilities(pokemonId: number) {
    return this.apollo
      .query<{ pokemon_v2_pokemonability: Array<Record<string, unknown>> }>({
        query: GET_ABILITIES,
        variables: { pokemonId },
      })
      .pipe(
        retry({ count: 3, delay: () => timer(800) }),
        map((res) => mapAbilitiesFromApi(res.data?.pokemon_v2_pokemonability ?? [])),
      );
  }

  /**
   * Loads all type damage relations for matchup UI.
   *
   * @returns Type efficacy list
   */
  fetchTypeMatchups() {
    return this.apollo
      .query<{ pokemon_v2_type: Array<Record<string, unknown>> }>({
        query: GET_TYPES,
      })
      .pipe(
        retry({ count: 3, delay: () => timer(800) }),
        map((res) => {
          const efficacies: TypeEfficacy[] = [];
          (res.data?.pokemon_v2_type ?? []).forEach((typeNode) => {
            const attackType = String(typeNode['name']);
            const relations =
              (typeNode['pokemon_v2_typeefficacies'] as Array<Record<string, unknown>>) ?? [];
            relations.forEach((rel) => {
              efficacies.push({
                type: attackType,
                targetType: String(
                  (rel['pokemonV2TypeByTargetTypeId'] as Record<string, string>)?.['name'] ?? '',
                ),
                damageFactor: Number(rel['damage_factor'] ?? 100),
              });
            });
          });
          return efficacies;
        }),
        catchError(() => []),
      );
  }

  /**
   * Searches Pokémon by name prefix for autocomplete.
   *
   * @param term - Search term without wildcards
   * @returns Matching Pokémon list
   */
  searchPokemon(term: string) {
    return this.apollo
      .query<{ pokemon_v2_pokemon: Array<Record<string, unknown>> }>({
        query: SEARCH_POKEMON,
        variables: { pattern: `${term}%`, limit: 20 },
      })
      .pipe(
        retry({ count: 3, delay: () => timer(500) }),
        map((res) =>
          (res.data?.pokemon_v2_pokemon ?? []).map((raw) => mapPokemonFromApi(raw)),
        ),
        catchError(() => []),
      );
  }
}
