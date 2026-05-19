import { Pipe, PipeTransform } from '@angular/core';
import { Pokemon } from '../../core/models/pokemon.model';

/**
 * Sums all base stats for display in templates.
 */
@Pipe({ name: 'statTotal', standalone: true })
export class StatTotalPipe implements PipeTransform {
  /**
   * Calculates total base stats for a Pokémon.
   *
   * @param pokemon - Pokémon entity
   * @returns Combined stat total
   */
  transform(pokemon: Pokemon | null | undefined): number {
    if (!pokemon) {
      return 0;
    }
    return pokemon.total ?? Object.values(pokemon.stats).reduce((a, b) => a + b, 0);
  }
}
