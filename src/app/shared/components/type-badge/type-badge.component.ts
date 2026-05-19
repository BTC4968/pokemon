import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { getTypeColor } from '../../../core/utils/type-colors';

/**
 * Colored pill badge for a Pokémon type.
 */
@Component({
  selector: 'app-type-badge',
  standalone: true,
  template: `<span class="badge" [style.background]="color()">{{ type() }}</span>`,
  styles: [
    `
      .badge {
        display: inline-block;
        padding: 0.2rem 0.55rem;
        border-radius: 999px;
        color: #fff;
        font-size: 0.7rem;
        text-transform: capitalize;
        font-weight: 600;
        margin-right: 0.2rem;
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
        letter-spacing: 0.02em;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TypeBadgeComponent {
  readonly type = input.required<string>();

  /**
   * Resolves the badge background color for the current type.
   *
   * @returns Hex color
   */
  color(): string {
    return getTypeColor(this.type());
  }
}
