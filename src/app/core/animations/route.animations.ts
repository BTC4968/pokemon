import { trigger, transition, style, query, group, animate } from '@angular/animations';

/** Route fade/slide transitions between main feature views. */
export const routeAnimations = trigger('routeAnimations', [
  transition('* <=> *', [
    query(':enter, :leave', style({ position: 'absolute', width: '100%' }), { optional: true }),
    group([
      query(':leave', [animate('200ms ease-in', style({ opacity: 0, transform: 'translateY(12px)' }))], {
        optional: true,
      }),
      query(':enter', [
        style({ opacity: 0, transform: 'translateY(-12px)' }),
        animate('280ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
      ], { optional: true }),
    ]),
  ]),
]);
