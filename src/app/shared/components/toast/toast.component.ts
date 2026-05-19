import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';

/**
 * Slide-in toast stack for mutation feedback.
 */
@Component({
  selector: 'app-toast',
  standalone: true,
  template: `
    <div class="toast-stack" aria-live="polite" aria-atomic="true">
      @for (toast of toastService.messages(); track toast.id) {
        <div
          class="toast"
          [class]="toast.type"
          role="alert"
          (click)="toastService.dismiss(toast.id)"
          (keydown.enter)="toastService.dismiss(toast.id)"
          tabindex="0"
        >
          <span class="toast-icon" aria-hidden="true">{{ iconFor(toast.type) }}</span>
          <span class="toast-text">{{ toast.text }}</span>
          <span class="toast-dismiss" aria-hidden="true">×</span>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .toast-stack {
        position: fixed;
        right: var(--space-4, 1rem);
        bottom: var(--space-4, 1rem);
        z-index: var(--z-toast, 1000);
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        max-width: min(360px, calc(100vw - 2rem));
      }
      .toast {
        display: flex;
        align-items: center;
        gap: 0.65rem;
        padding: 0.85rem 1rem;
        border-radius: var(--radius-md, 12px);
        color: #fff;
        cursor: pointer;
        animation: slideIn 0.35s cubic-bezier(0.4, 0, 0.2, 1);
        box-shadow: var(--shadow-md, 0 12px 32px rgba(0, 0, 0, 0.35));
        border: 1px solid rgba(255, 255, 255, 0.12);
        backdrop-filter: blur(8px);
      }
      .toast-icon {
        font-size: 1rem;
        flex-shrink: 0;
      }
      .toast-text {
        flex: 1;
        font-size: 0.9rem;
        font-weight: 500;
        line-height: 1.35;
      }
      .toast-dismiss {
        opacity: 0.7;
        font-size: 1.1rem;
        line-height: 1;
      }
      .success {
        background: linear-gradient(135deg, #15803d, #16a34a);
      }
      .error {
        background: linear-gradient(135deg, #b91c1c, #dc2626);
      }
      .info {
        background: linear-gradient(135deg, #1d4ed8, #2563eb);
      }
      @keyframes slideIn {
        from {
          transform: translateX(120%);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastComponent {
  readonly toastService = inject(ToastService);

  /**
   * Returns an emoji icon for the toast severity.
   *
   * @param type - Toast type
   * @returns Display icon
   */
  iconFor(type: string): string {
    if (type === 'success') return '✓';
    if (type === 'error') return '!';
    return 'ℹ';
  }
}
