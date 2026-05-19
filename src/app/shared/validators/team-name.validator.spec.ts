import { FormControl } from '@angular/forms';
import { firstValueFrom, isObservable } from 'rxjs';
import { uniqueTeamNameValidator } from './team-name.validator';

describe('uniqueTeamNameValidator', () => {
  it('rejects duplicate team names', async () => {
    const validator = uniqueTeamNameValidator(() => [
      { id: 1, trainer_id: 1, name: 'Kanto Starters', pokemon_ids: [], created_at: '' },
    ]);
    const control = new FormControl('kanto starters');
    const output = validator(control);
    const result = isObservable(output) ? await firstValueFrom(output) : await output;
    expect(result).toEqual({ teamNameTaken: true });
  });
});
