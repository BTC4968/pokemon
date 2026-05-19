/** PokéAPI public GraphQL beta endpoint. */
export const POKEAPI_GRAPHQL_URL = 'https://beta.pokeapi.co/graphql/v1beta';

/** Local json-graphql-server endpoint (npm run mock:api). */
export const LOCAL_GRAPHQL_URL = 'http://localhost:4000/';

/** localStorage key for the active trainer selection. */
export const TRAINER_STORAGE_KEY = 'pokemon-dashboard.trainerId';

/** Held items available in the team builder form. */
export const HELD_ITEMS = [
  'Leftovers',
  'Choice Band',
  'Choice Specs',
  'Life Orb',
  'Focus Sash',
  'Assault Vest',
  'Rocky Helmet',
  'Expert Belt',
] as const;

/** Competitive tiers for optional team builder mode. */
export const COMPETITIVE_TIERS = ['OU', 'UU', 'RU', 'NU'] as const;

/** Static YouTube embed map for featured Pokémon. */
export const POKEMON_VIDEO_MAP: Record<number, string> = {
  25: 'https://www.youtube.com/embed/2kW6q2jO0JM',
  6: 'https://www.youtube.com/embed/LDRBlQjSCiU',
  150: 'https://www.youtube.com/embed/tLEe7Cu4rCg',
  448: 'https://www.youtube.com/embed/1wFe-dN9DEo',
};

/** Fallback Pokémon strategy video when no mapping exists. */
export const DEFAULT_POKEMON_VIDEO = 'https://www.youtube.com/embed/6xKWiCMkk4U';
