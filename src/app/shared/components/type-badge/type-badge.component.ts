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
        padding: 0.15rem 0.55rem;
        border-radius: 999px;
        color: #fff;
        font-size: 0.72rem;
        text-transform: capitalize;
        font-weight: 600;
        margin-right: 0.25rem;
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
