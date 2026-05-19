/**
 * Verifies the local json-graphql-server responds to app queries.
 */
const URL = process.env.MOCK_URL ?? 'http://localhost:4000/';

const queries = [
  {
    name: 'allTrainers',
    query: `{ allTrainers { id name } }`,
  },
  {
    name: 'allTeams',
    query: `{ allTeams { id name trainer_id } }`,
  },
  {
    name: 'allBattles',
    query: `{ allBattles { id opponent_name trainer_id } }`,
  },
  {
    name: 'allBattleLogs',
    query: `{ allBattleLogs { id message } }`,
  },
  {
    name: 'createTeam',
    query: `mutation($trainer_id: ID!, $name: String!, $pokemon_ids: [Int]!, $created_at: String!) {
      createTeam(trainer_id: $trainer_id, name: $name, pokemon_ids: $pokemon_ids, created_at: $created_at) {
        id name
      }
    }`,
    variables: {
      trainer_id: '1',
      name: 'Verify Test Team',
      pokemon_ids: [25, 6],
      created_at: new Date().toISOString(),
    },
  },
];

/**
 * Posts a GraphQL operation to the mock server.
 *
 * @param body - Query payload
 * @returns Parsed JSON response
 */
async function post(body) {
  const res = await fetch(URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText}`);
  }
  return res.json();
}

let failed = 0;

for (const item of queries) {
  const payload = { query: item.query };
  if (item.variables) {
    payload.variables = item.variables;
  }
  try {
    const json = await post(payload);
    if (json.errors?.length) {
      console.error(`FAIL ${item.name}:`, json.errors[0].message);
      failed += 1;
    } else {
      const key = Object.keys(json.data ?? {})[0];
      const value = json.data?.[key];
      const count = Array.isArray(value) ? value.length : value ? 1 : 0;
      console.log(`OK   ${item.name} (${count} row${count === 1 ? '' : 's'})`);
    }
  } catch (err) {
    console.error(`FAIL ${item.name}:`, err.message);
    failed += 1;
  }
}

process.exit(failed > 0 ? 1 : 0);
