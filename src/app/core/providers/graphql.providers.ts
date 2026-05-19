import { inject } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { InMemoryCache } from '@apollo/client/core';
import { provideApollo } from 'apollo-angular';
import { HttpLink } from 'apollo-angular/http';
import { POKEAPI_GRAPHQL_URL } from '../constants/api.constants';

/**
 * Registers Apollo with the public PokéAPI GraphQL endpoint.
 *
 * @returns Application providers for HTTP and Apollo
 */
export function provideGraphqlClients() {
  return [
    provideHttpClient(),
    provideApollo(() => {
      const httpLink = inject(HttpLink);
      return {
        cache: new InMemoryCache(),
        link: httpLink.create({ uri: POKEAPI_GRAPHQL_URL }),
      };
    }),
  ];
}
