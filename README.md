# Pokédex Trainer Dashboard

Angular 19 single-page app for the **Pokédex Trainer Dashboard** assessment. Trainers browse Pokémon via PokéAPI GraphQL, manage teams and battles through a local mock GraphQL server, and explore stats with animated charts.

See [ASSESSMENT.md](./ASSESSMENT.md) for the full specification.

## Prerequisites

- Node.js 20+
- npm 10+

## Setup

```bash
npm install

# Terminal 1 — local mutations/subscriptions mock
npm run mock:api

# Terminal 2 — Angular dev server
npm start
```

Open http://localhost:4200

## Architecture

```mermaid
flowchart TB
  subgraph UI
    Shell[Shell + Router]
    Pokedex[Pokédex Virtual Scroll]
    Teams[Team Builder Form]
    Battles[Battle Log Feed]
    Charts[Chart.js Analytics]
  end

  subgraph State
    PS[PokemonStore]
    TS[TrainerStore]
    Sel[Selectors]
    Sig[AppSignalsService]
  end

  subgraph GraphQL
    PokeAPI[(PokéAPI GraphQL)]
    Local[(json-graphql-server :4000)]
  end

  Shell --> Pokedex & Teams & Battles & Charts
  Pokedex & Teams --> PS & Sig
  Battles & Teams --> TS
  PS & TS --> Sel
  PS --> PokeAPI
  TS --> Local
```

## Features implemented

- Dual GraphQL clients (PokéAPI queries + local mutations)
- RxJS `BehaviorSubject` stores, selectors, optimistic team create, debounced search
- Angular signals (`signal`, `computed`, `effect`, `toSignal`)
- Chart.js radar / bar / doughnut with animations
- Team builder reactive form (async unique name, competitive mode, FormArray)
- Virtual scroll Pokédex, type highlight directive, drag-drop team slots
- Battle log polling feed (5s) with documented rationale
- Video embed + cry audio in detail panel
- Toast micro-interactions

## Bonus tasks attempted

1. Virtual scrolling Pokédex (`@angular/cdk/scrolling`)
2. Drag-and-drop team builder (`@angular/cdk/drag-drop`)
3. Type effectiveness highlight directive
5. Micro-interactions (shimmer skeletons, route animations, toasts, hover bounce)

## Tests

```bash
npm test
```

Covers: store upsert, win-rate selector, signal computed stats, async team name validator, stat total pipe.

## Build

```bash
npm run build
```
