# Angular Assessment — Pokédex Trainer Dashboard

> Source: [Google Doc](https://docs.google.com/document/d/1tkXkJJkYZxAIZKInfDTWXVXJJ_AGLJh9h-uMxsNbsmU/edit)

## Overview

Build a **Pokédex Trainer Dashboard** — a single-page **Angular 19** application where a Pokémon trainer can browse Pokémon, build teams, track battles, and manage their trainer profile using **GraphQL**.

---

## GraphQL APIs

### Public API (Queries)

- **Endpoint:** `https://beta.pokeapi.co/graphql/v1beta`
- Free, stable, no-auth GraphQL API with rich Pokémon data.

**Example queries:**

```graphql
# Fetch Pokémon list with types and stats
query GetPokemon($limit: Int, $offset: Int) {
  pokemon_v2_pokemon(limit: $limit, offset: $offset) {
    id
    name
    height
    weight
    pokemon_v2_pokemontypes {
      pokemon_v2_type { name }
    }
    pokemon_v2_pokemonstats {
      base_stat
      pokemon_v2_stat { name }
    }
    pokemon_v2_pokemonsprites { sprites }
  }
}

# Fetch types with damage relations
query GetTypes {
  pokemon_v2_type {
    id
    name
    pokemon_v2_typeefficacies {
      damage_factor
      pokemonV2TypeByTargetTypeId { name }
    }
  }
}

# Fetch abilities
query GetAbilities($pokemonId: Int) {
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
```

### Local Mock Server (Mutations & Subscriptions)

```bash
npx json-graphql-server db.js --port 4000
```

See `db.js` in the repository root for seed data (`trainers`, `teams`, `battles`, `battleLogs`).

---

## Required Tasks

### 1. GraphQL Integration (Query, Mutation, Subscription)

**Queries (PokéAPI):**

- Paginated Pokémon list (types, stats, sprites)
- Single Pokémon by ID (stats, abilities, moves, evolution chain)
- Type matchups (damage relations)

**Queries (Local):**

- Trainer profile, teams, battles, battle logs

**Mutations (Local):**

- Create / edit / delete trainer team
- Log new battle result
- Update trainer profile

**Subscription (Local/Simulated):**

- Live battle log feed: `interval(5000)` + `switchMap` to poll `battleLogs`, emit only new entries
- Comment clearly why polling is used instead of true WebSocket subscriptions

### 2. RxJS State Management

Custom store (no NgRx/Akita/NgXS):

```
src/app/state/
  ├── pokemon.store.ts
  ├── trainer.store.ts
  ├── pokemon.selectors.ts
  └── trainer.selectors.ts
```

**Requirements:**

- `BehaviorSubject` as core state holder
- Selectors: `map`, `distinctUntilChanged`, `combineLatest`
- Optimistic updates for team creation (rollback on error)
- Search: `debounceTime(300)` → `distinctUntilChanged()` → `switchMap`
- `shareReplay(1)` for expensive derived data
- `retry(3)` with delay for PokéAPI calls
- Cleanup: `DestroyRef` / `takeUntilDestroyed()`

### 3. Angular Signals

- `signal()`: selected Pokémon, active tab, sidebar, loading flags, current trainer ID
- `computed()`: team total base stats, win/loss ratio, type coverage
- `effect()`: persist trainer to `localStorage`, analytics on Pokémon views
- `toSignal()` for store selectors in templates
- `input()` / `output()` / `model()` only (no legacy decorators)
- All components: `OnPush`, standalone, `inject()`

### 4. Charts with Animations

Use **ngx-charts** or **Chart.js (ng2-charts)**:

- Radar: 6 base stats (animated on Pokémon change)
- Bar: battle results per month (wins vs losses)
- Pie/Doughnut: team type distribution
- Reactive animation on data changes

### 5. Advanced Form — Team Builder

- Team name (required, 3–30 chars)
- Pokémon multi-select autocomplete (up to 6, debounced, sprite + name + types)
- Removable chips for selected Pokémon
- Dynamic `FormArray`: nickname + held item per Pokémon
- Validation: min 1 / max 6 Pokémon; async unique team name; cross-field weakness advisory
- Competitive Mode toggle: tier (OU/UU/RU/NU), EV spreads (sum 510)
- Inline errors (dirty/touched)

### 6. Data Table — Pokédex

- Columns: sprite, name, types (badges), HP, Atk, Def, SpA, SpD, Spe, total
- Sortable stats; pagination 10/25/50
- Filters: name search, type dropdown, total stat slider
- Row click → detail side panel (slide-in) + video
- Multi-select + “Add to Team” bulk action
- Type-colored badges

### 7. Video Player

- YouTube `<iframe>` via `DomSanitizer` (static ID → URL map)
- Custom play/pause overlay
- Placeholder when no video mapped
- **Bonus:** Pokémon cry audio from PokeAPI cries URL

### 8. Code Comments

Every method in every `.ts` file must have JSDoc (params + returns).

---

## Advanced Bonus Tasks (attempt ≥ 2)

| # | Task |
|---|------|
| 1 | Virtual scrolling Pokédex (`@angular/cdk`), lazy batches of 20, skeletons |
| 2 | Drag-and-drop team builder (`@angular/cdk/drag-drop`) |
| 3 | `[appTypeHighlight]` directive (signal-based effectiveness colors) |
| 4 | Web Worker for stats analysis |
| 5 | Micro-interactions (stagger, route transitions, shimmer, toast, hover bounce) |
| 6 | Offline Pokédex (IndexedDB, mutation queue) |

---

## Evaluation Criteria

| Category | Weight |
|----------|--------|
| GraphQL Integration | 20% |
| RxJS State Management | 20% |
| Signals | 15% |
| UI Components | 15% |
| Code Quality | 15% |
| Bonus Tasks | 15% |

---

## Deliverables

1. GitHub repo with conventional commits
2. `README.md`: setup, architecture diagram, screenshots, bonus tasks attempted
3. **≥ 5 unit tests:** store method, selector, component signal, form validator, pipe/utility
4. App builds and runs with `ng serve` without errors
