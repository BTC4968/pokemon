import { Injectable, signal } from '@angular/core';

/** Toast notification payload. */
export interface ToastMessage {
  id: number;
  text: string;
  type: 'success' | 'error' | 'info';
}

/**
 * Lightweight toast bus for mutation feedback (bonus micro-interactions).
 */
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly messages = signal<ToastMessage[]>([]);
  private seq = 0;

  /**
   * Pushes a toast that auto-dismisses after 4 seconds.
   *
   * @param text - Message body
   * @param type - Visual variant
   */
  show(text: string, type: ToastMessage['type'] = 'info'): void {
    const id = ++this.seq;
    this.messages.update((list) => [...list, { id, text, type }]);
    setTimeout(() => this.dismiss(id), 4000);
  }

  /**
   * Removes a toast by id.
   *
   * @param id - Toast id
   */
  dismiss(id: number): void {
    this.messages.update((list) => list.filter((m) => m.id !== id));
  }
}
