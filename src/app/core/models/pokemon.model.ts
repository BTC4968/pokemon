/** Base stat keys used across charts and tables. */
export type StatName =
  | 'hp'
  | 'attack'
  | 'defense'
  | 'special-attack'
  | 'special-defense'
  | 'speed';

/** Normalized Pokémon entity used in stores and UI. */
export interface Pokemon {
  id: number;
  name: string;
  height: number;
  weight: number;
  types: string[];
  sprite: string;
  stats: Record<StatName, number>;
  total: number;
  abilities?: PokemonAbility[];
  moves?: string[];
}

/** Ability with optional flavor text from PokéAPI. */
export interface PokemonAbility {
  name: string;
  isHidden: boolean;
  shortEffect?: string;
  effect?: string;
}

/** Full detail payload for the side panel (single-Pokémon fetch). */
export interface PokemonDetail extends Pokemon {
  baseExperience: number;
  captureRate: number;
  flavorText: string;
  evolutionLine: string[];
  abilities: PokemonAbility[];
  moves: string[];
}

/** Type efficacy edge for matchup calculations. */
export interface TypeEfficacy {
  type: string;
  targetType: string;
  damageFactor: number;
}

/** Team member slot metadata from the team builder form. */
export interface TeamMemberConfig {
  pokemonId: number;
  nickname?: string;
  heldItem?: string;
  evHp?: number;
  evAttack?: number;
  evDefense?: number;
  evSpAttack?: number;
  evSpDefense?: number;
  evSpeed?: number;
}
