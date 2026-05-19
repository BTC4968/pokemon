import { Directive, effect, ElementRef, inject, input } from '@angular/core';
import { PokemonSelectors } from '../../state/pokemon.selectors';

/**
 * Highlights table rows based on type effectiveness vs the selected attack type.
 */
@Directive({
  selector: '[appTypeHighlight]',
  standalone: true,
})
export class TypeHighlightDirective {
  readonly appTypeHighlight = input.required<string>();
  readonly pokemonTypes = input<string[]>([]);

  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly selectors = inject(PokemonSelectors);
  private matrix: Record<string, Record<string, number>> = {};

  constructor() {
    this.selectors.typeEffectiveness$.subscribe((m) => (this.matrix = m));

    effect(() => {
      const attack = this.appTypeHighlight().toLowerCase();
      const defTypes = this.pokemonTypes().map((t) => t.toLowerCase());
      let multiplier = 1;
      defTypes.forEach((def) => {
        const factor = this.matrix[attack]?.[def] ?? 100;
        multiplier *= factor / 100;
      });

      const node = this.el.nativeElement;
      node.classList.remove('type-strong', 'type-weak', 'type-neutral');
      if (multiplier > 1) {
        node.classList.add('type-strong');
      } else if (multiplier < 1) {
        node.classList.add('type-weak');
      } else {
        node.classList.add('type-neutral');
      }
    });
  }
}
