import { AbstractControl, AsyncValidatorFn } from '@angular/forms';
import { Observable, map, of, timer } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { Team } from '../../core/models/trainer.model';

/**
 * Async validator ensuring team names are unique for the active trainer.
 *
 * @param teamsFactory - Function returning current teams list
 * @param editingIdFactory - Optional team id to exclude when editing
 * @returns AsyncValidatorFn
 */
export function uniqueTeamNameValidator(
  teamsFactory: () => Team[],
  editingIdFactory?: () => number | undefined,
): AsyncValidatorFn {
  return (control: AbstractControl): Observable<{ teamNameTaken: boolean } | null> => {
    const value = (control.value as string)?.trim();
    if (!value || value.length < 3) {
      return of(null);
    }
    return timer(400).pipe(
      switchMap(() => {
        const editingId = editingIdFactory?.();
        const taken = teamsFactory().some(
          (t) => t.name.toLowerCase() === value.toLowerCase() && t.id !== editingId,
        );
        return of(taken ? { teamNameTaken: true } : null);
      }),
    );
  };
}

/**
 * Validates that competitive EV inputs sum to exactly 510.
 *
 * @param control - Parent FormGroup control
 * @returns Validation error or null
 */
export function evSpreadSumValidator(
  control: AbstractControl,
): { evSumInvalid: true } | null {
  const hp = Number(control.get('evHp')?.value ?? 0);
  const atk = Number(control.get('evAttack')?.value ?? 0);
  const def = Number(control.get('evDefense')?.value ?? 0);
  const spa = Number(control.get('evSpAttack')?.value ?? 0);
  const spd = Number(control.get('evSpDefense')?.value ?? 0);
  const spe = Number(control.get('evSpeed')?.value ?? 0);
  const sum = hp + atk + def + spa + spd + spe;
  return sum === 510 || sum === 0 ? null : { evSumInvalid: true };
}
