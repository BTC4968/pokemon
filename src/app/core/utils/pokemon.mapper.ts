import { Pokemon, PokemonAbility, PokemonDetail, StatName } from '../models/pokemon.model';

const STAT_MAP: Record<string, StatName> = {
  hp: 'hp',
  attack: 'attack',
  defense: 'defense',
  'special-attack': 'special-attack',
  'special-defense': 'special-defense',
  speed: 'speed',
};

/**
 * Maps a raw PokéAPI GraphQL Pokémon node into the app Pokemon model.
 *
 * @param raw - GraphQL pokemon_v2_pokemon node
 * @returns Normalized Pokemon
 */
export function mapPokemonFromApi(raw: Record<string, unknown>): Pokemon {
  const stats: Record<StatName, number> = {
    hp: 0,
    attack: 0,
    defense: 0,
    'special-attack': 0,
    'special-defense': 0,
    speed: 0,
  };

  const statNodes = (raw['pokemon_v2_pokemonstats'] as Array<Record<string, unknown>>) ?? [];
  for (const node of statNodes) {
    const statName = ((node['pokemon_v2_stat'] as Record<string, string>)?.['name'] ?? '') as string;
    const key = STAT_MAP[statName];
    if (key) {
      stats[key] = Number(node['base_stat'] ?? 0);
    }
  }

  const types =
    ((raw['pokemon_v2_pokemontypes'] as Array<Record<string, unknown>>) ?? [])
      .map((t) => (t['pokemon_v2_type'] as Record<string, string>)?.['name'])
      .filter(Boolean) as string[];

  const spriteNodes = (raw['pokemon_v2_pokemonsprites'] as Array<Record<string, unknown>>) ?? [];
  let sprite = '';
  if (spriteNodes[0]?.['sprites']) {
    const sprites = spriteNodes[0]['sprites'] as Record<string, string>;
    const other = sprites['other'] as unknown as Record<string, Record<string, string>> | undefined;
    sprite =
      sprites['front_default'] ??
      other?.['official-artwork']?.['front_default'] ??
      '';
  }
  if (!sprite) {
    sprite = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${raw['id']}.png`;
  }

  const total = Object.values(stats).reduce((sum, v) => sum + v, 0);

  return {
    id: Number(raw['id']),
    name: String(raw['name']),
    height: Number(raw['height'] ?? 0),
    weight: Number(raw['weight'] ?? 0),
    types,
    sprite,
    stats,
    total,
  };
}

/**
 * Maps ability nodes from GraphQL into PokemonAbility objects.
 *
 * @param nodes - pokemon_v2_pokemonability array
 * @returns Ability list
 */
export function mapAbilitiesFromApi(nodes: Array<Record<string, unknown>>): PokemonAbility[] {
  return nodes.map((node) => {
    const ability = node['pokemon_v2_ability'] as Record<string, unknown>;
    const texts = (ability['pokemon_v2_abilityeffecttexts'] as Array<Record<string, string>>) ?? [];
    return {
      name: String(ability['name'] ?? ''),
      isHidden: Boolean(node['is_hidden']),
      shortEffect: texts[0]?.['short_effect'],
      effect: texts[0]?.['effect'],
    };
  });
}

/**
 * Maps a full Pokémon-by-id GraphQL node into a PokemonDetail for the side panel.
 *
 * @param raw - pokemon_v2_pokemon_by_pk node
 * @returns PokemonDetail with abilities, moves, and species data
 */
export function mapPokemonDetailFromApi(raw: Record<string, unknown>): PokemonDetail {
  const base = mapPokemonFromApi(raw);
  const abilityNodes =
    (raw['pokemon_v2_pokemonabilities'] as Array<Record<string, unknown>>) ?? [];
  const moves =
    ((raw['pokemon_v2_pokemonmoves'] as Array<Record<string, unknown>>) ?? [])
      .map((m) => (m['pokemon_v2_move'] as Record<string, string>)?.['name'])
      .filter(Boolean) as string[];

  const species = raw['pokemon_v2_pokemonspecy'] as Record<string, unknown> | undefined;
  const flavorNodes =
    (species?.['pokemon_v2_pokemonspeciesflavortexts'] as Array<Record<string, string>>) ?? [];
  const evolutionChain = species?.['pokemon_v2_evolutionchain'] as Record<string, unknown> | undefined;
  const evolutionSpecies =
    (evolutionChain?.['pokemon_v2_pokemonspecies'] as Array<Record<string, string>>) ?? [];

  return {
    ...base,
    baseExperience: Number(raw['base_experience'] ?? 0),
    captureRate: Number(species?.['capture_rate'] ?? 0),
    flavorText: flavorNodes[0]?.['flavor_text']?.replace(/\f/g, ' ') ?? '',
    evolutionLine: evolutionSpecies.map((s) => String(s['name'] ?? '')).filter(Boolean),
    abilities: mapAbilitiesFromApi(abilityNodes),
    moves: [...new Set(moves)],
  };
}
