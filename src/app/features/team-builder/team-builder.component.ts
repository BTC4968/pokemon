import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import {
  CdkDrag,
  CdkDragDrop,
  CdkDropList,
  CdkDropListGroup,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import { combineLatest, debounceTime, distinctUntilChanged, map, skip, switchMap } from 'rxjs';
import { Team } from '../../core/models/trainer.model';
import { AppSignalsService } from '../../core/services/app-signals.service';
import { PokemonGraphqlService } from '../../core/services/pokemon-graphql.service';
import { TrainerGraphqlService } from '../../core/services/trainer-graphql.service';
import { TrainerStore } from '../../state/trainer.store';
import { TrainerSelectors } from '../../state/trainer.selectors';
import { Pokemon } from '../../core/models/pokemon.model';
import { HELD_ITEMS, COMPETITIVE_TIERS } from '../../core/constants/api.constants';
import { uniqueTeamNameValidator, evSpreadSumValidator } from '../../shared/validators/team-name.validator';
import { TypeBadgeComponent } from '../../shared/components/type-badge/type-badge.component';
import { ToastService } from '../../core/services/toast.service';
import { PokemonStore } from '../../state/pokemon.store';
import { DatePipe } from '@angular/common';

/** Team row enriched with member Pokémon and aggregate stats. */
export interface TeamWithDetails extends Team {
  totalStats: number;
  typeCounts: Record<string, number>;
  members: (Pokemon | undefined)[];
}

/**
 * Teams page: browse saved teams with full detail, plus a create-team builder.
 */
@Component({
  selector: 'app-team-builder',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    CdkDropListGroup,
    CdkDropList,
    CdkDrag,
    TypeBadgeComponent,
    DatePipe,
  ],
  templateUrl: './team-builder.component.html',
  styleUrl: './team-builder.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamBuilderComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly ui = inject(AppSignalsService);
  private readonly pokemonApi = inject(PokemonGraphqlService);
  private readonly trainerApi = inject(TrainerGraphqlService);
  private readonly trainerStore = inject(TrainerStore);
  private readonly trainerSelectors = inject(TrainerSelectors);
  private readonly pokemonStore = inject(PokemonStore);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly heldItems = HELD_ITEMS;
  readonly tiers = COMPETITIVE_TIERS;
  readonly suggestions = signal<Pokemon[]>([]);
  readonly weaknessWarning = signal<string | null>(null);
  readonly showBuilder = signal(false);
  readonly selectedTeamId = signal<number | null>(null);
  /** When set, save updates this team instead of creating a new one. */
  readonly editingTeamId = signal<number | null>(null);
  private readonly pendingPokemonLoads = new Set<number>();
  private readonly currentTrainerId$ = toObservable(this.ui.currentTrainerId);

  /** Saved teams with Pokémon details for the active trainer. */
  readonly teamsDetailed = toSignal(
    combineLatest([
      this.trainerSelectors.teamsWithStats$,
      toObservable(this.ui.currentTrainerId),
    ]).pipe(
      map(([teams, trainerId]) =>
        teams.filter((t) => Number(t.trainer_id) === Number(trainerId)) as TeamWithDetails[],
      ),
      distinctUntilChanged((a, b) => this.teamsSnapshotKey(a) === this.teamsSnapshotKey(b)),
    ),
    { initialValue: [] as TeamWithDetails[] },
  );

  readonly selectedTeam = computed(() => {
    const id = this.selectedTeamId();
    return this.teamsDetailed().find((t) => t.id === id) ?? null;
  });

  readonly form = this.fb.group({
    name: [
      '',
      [Validators.required, Validators.minLength(3), Validators.maxLength(30)],
      [
        uniqueTeamNameValidator(
          () => this.trainerStore.snapshot().teams,
          () => this.editingTeamId() ?? undefined,
        ),
      ],
    ],
    competitive: [false],
    tier: ['OU'],
    members: this.fb.array<FormGroup>([]),
  });

  /**
   * Initializes teams data and the draft builder form.
   */
  ngOnInit(): void {
    this.ui.activeTab.set('teams');
    this.reloadTeams();
    this.syncMembers(this.ui.teamPokemonIds());

    this.currentTrainerId$
      .pipe(skip(1), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.selectedTeamId.set(null);
        this.reloadTeams();
      });

    this.form
      .get('name')
      ?.valueChanges.pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe();

    const searchControl = new FormControl('');
    searchControl.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap((term) => (term && term.length >= 2 ? this.pokemonApi.searchPokemon(term) : [])),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((list) => this.suggestions.set(list));

    this.form.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.checkWeaknessGap();
    });
  }

  /**
   * Reloads teams for the current trainer from the mock API.
   */
  reloadTeams(): void {
    const trainerId = this.ui.currentTrainerId();
    this.trainerApi.loadTeams(trainerId).subscribe(() => {
      const teams = this.trainerStore
        .snapshot()
        .teams.filter((t) => Number(t.trainer_id) === trainerId) as TeamWithDetails[];
      this.ensurePokemonLoaded(teams);
    });
  }

  /**
   * Builds a stable comparison key for team list change detection.
   *
   * @param teams - Team rows
   * @returns Serializable key
   */
  private teamsSnapshotKey(teams: TeamWithDetails[]): string {
    return teams
      .map((t) => `${t.id}:${t.pokemon_ids.join(',')}:${t.totalStats}`)
      .join('|');
  }

  /**
   * Returns the dynamic member FormArray.
   *
   * @returns Members FormArray
   */
  membersArray(): FormArray<FormGroup> {
    return this.form.get('members') as FormArray<FormGroup>;
  }

  /**
   * Resolves cached Pokémon for an id.
   *
   * @param id - Pokémon id
   * @returns Pokemon or undefined
   */
  pokemonById(id: number): Pokemon | undefined {
    return this.pokemonStore.snapshot().pokemon.find((p) => p.id === id);
  }

  /**
   * Selects a team card for the detail highlight panel.
   *
   * @param team - Team row
   */
  selectTeam(team: TeamWithDetails): void {
    this.selectedTeamId.set(team.id);
  }

  /**
   * Toggles the create-team builder panel.
   */
  toggleBuilder(): void {
    const opening = !this.showBuilder();
    this.showBuilder.set(opening);
    if (opening) {
      this.editingTeamId.set(null);
      this.resetDraftForm();
    }
  }

  /**
   * Adds a Pokémon from autocomplete suggestions.
   *
   * @param pokemon - Selected suggestion
   */
  addPokemon(pokemon: Pokemon): void {
    const ids = [...this.ui.teamPokemonIds()];
    if (ids.length >= 6 || ids.includes(pokemon.id)) {
      return;
    }
    ids.push(pokemon.id);
    this.ui.teamPokemonIds.set(ids);
    this.pokemonStore.upsertPokemon([pokemon]);
    this.syncMembers(ids);
    this.showBuilder.set(true);
  }

  /**
   * Removes a Pokémon chip from the draft team.
   *
   * @param id - Pokémon id
   */
  removePokemon(id: number): void {
    const ids = this.ui.teamPokemonIds().filter((x) => x !== id);
    this.ui.teamPokemonIds.set(ids);
    this.syncMembers(ids);
  }

  /**
   * Handles drag-drop reordering between team slots.
   *
   * @param event - CDK drop event
   */
  drop(event: CdkDragDrop<number[]>): void {
    const ids = [...this.ui.teamPokemonIds()];
    moveItemInArray(ids, event.previousIndex, event.currentIndex);
    this.ui.teamPokemonIds.set(ids);
    this.syncMembers(ids);
  }

  /**
   * Persists the team via optimistic GraphQL mutation.
   */
  saveTeam(): void {
    if (this.form.invalid || this.ui.teamPokemonIds().length < 1) {
      this.form.markAllAsTouched();
      return;
    }
    const name = String(this.form.value.name);
    const pokemon_ids = this.ui.teamPokemonIds();
    const editingId = this.editingTeamId();

    const request$ = editingId
      ? this.trainerApi.updateTeam(editingId, name, pokemon_ids)
      : this.trainerApi.createTeam({
          trainer_id: this.ui.currentTrainerId(),
          name,
          pokemon_ids,
        });

    request$.subscribe({
      next: (team) => {
        const teams = editingId
          ? this.trainerStore.snapshot().teams.map((t) => (t.id === team.id ? team : t))
          : [...this.trainerStore.snapshot().teams.filter((t) => t.id !== team.id), team];
        this.trainerStore.patch({ teams });
        this.toast.show(editingId ? 'Team updated!' : 'Team created!', 'success');
        this.reloadTeams();
        this.editingTeamId.set(null);
        this.resetDraftForm();
        this.showBuilder.set(false);
      },
      error: () => this.toast.show(editingId ? 'Failed to update team' : 'Failed to save team', 'error'),
    });
  }

  /**
   * Loads a saved team into the builder for editing.
   *
   * @param team - Saved team row
   */
  editTeam(team: TeamWithDetails): void {
    this.editingTeamId.set(team.id);
    this.form.patchValue({ name: team.name });
    this.ui.teamPokemonIds.set([...team.pokemon_ids]);
    this.syncMembers(team.pokemon_ids);
    this.showBuilder.set(true);
    this.selectedTeamId.set(team.id);
    this.form.get('name')?.updateValueAndValidity();
    this.toast.show(`Editing "${team.name}"`, 'info');
  }

  /**
   * Clears the draft builder form and edit mode.
   */
  resetDraftForm(): void {
    this.form.reset({ name: '', competitive: false, tier: 'OU' });
    this.ui.teamPokemonIds.set([]);
    this.syncMembers([]);
  }

  /**
   * Deletes a saved team from the mock API and local store.
   *
   * @param team - Team to remove
   */
  deleteSavedTeam(team: TeamWithDetails): void {
    this.trainerApi.deleteTeam(team.id).subscribe({
      next: () => {
        const teams = this.trainerStore.snapshot().teams.filter((t) => t.id !== team.id);
        this.trainerStore.patch({ teams });
        if (this.selectedTeamId() === team.id) {
          this.selectedTeamId.set(null);
        }
        this.toast.show('Team deleted', 'success');
      },
      error: () => this.toast.show('Could not delete team', 'error'),
    });
  }

  /**
   * Debounced autocomplete search handler.
   *
   * @param term - Name prefix
   */
  onSearch(term: string): void {
    if (!term || term.length < 2) {
      this.suggestions.set([]);
      return;
    }
    this.pokemonApi.searchPokemon(term).subscribe((list) => this.suggestions.set(list));
  }

  /**
   * Returns placeholder indices for empty drag slots.
   *
   * @returns Array of slot indexes
   */
  emptySlots(): number[] {
    const remaining = 6 - this.ui.teamPokemonIds().length;
    return Array.from({ length: Math.max(0, remaining) }, (_, i) => i);
  }

  /**
   * Flattens type coverage map for template iteration.
   *
   * @returns Type count rows
   */
  coverageEntries(): { type: string; count: number }[] {
    return Object.entries(this.ui.teamTypeCoverage()).map(([type, count]) => ({ type, count }));
  }

  /**
   * Type coverage entries for a specific saved team.
   *
   * @param team - Team with type counts
   * @returns Type count rows
   */
  teamTypeEntries(team: TeamWithDetails): { type: string; count: number }[] {
    return Object.entries(team.typeCounts).map(([type, count]) => ({ type, count }));
  }

  /**
   * Fetches any missing Pokémon sprites/stats for team rosters.
   *
   * @param teams - Teams to hydrate
   */
  private ensurePokemonLoaded(teams: TeamWithDetails[]): void {
    const ids = new Set(teams.flatMap((t) => t.pokemon_ids));
    ids.forEach((id) => {
      if (this.pokemonById(id) || this.pendingPokemonLoads.has(id)) {
        return;
      }
      this.pendingPokemonLoads.add(id);
      this.pokemonApi.fetchPokemonById(id).subscribe({
        next: (p) => {
          this.pokemonStore.upsertPokemon([p]);
          this.pendingPokemonLoads.delete(id);
        },
        error: () => this.pendingPokemonLoads.delete(id),
      });
    });
  }

  /**
   * Rebuilds FormArray controls to mirror selected Pokémon ids.
   *
   * @param ids - Selected Pokémon ids
   */
  private syncMembers(ids: number[]): void {
    const arr = this.membersArray();
    while (arr.length) {
      arr.removeAt(0);
    }
    ids.forEach((id) => {
      arr.push(
        this.fb.group(
          {
            pokemonId: [id],
            nickname: [''],
            heldItem: ['Leftovers'],
            evHp: [0],
            evAttack: [0],
            evDefense: [0],
            evSpAttack: [0],
            evSpDefense: [0],
            evSpeed: [0],
          },
          { validators: this.ui.competitiveMode() ? evSpreadSumValidator : null },
        ),
      );
    });
  }

  /**
   * Sets an advisory banner when team lacks counters for common types.
   */
  private checkWeaknessGap(): void {
    const types = new Set<string>();
    this.ui.teamPokemonIds().forEach((id) => {
      this.pokemonById(id)?.types.forEach((t) => types.add(t));
    });
    const common = ['fire', 'water', 'grass', 'electric'];
    const missing = common.filter((t) => !types.has(t));
    this.weaknessWarning.set(
      missing.length >= 3
        ? `Advisory: limited coverage — consider counters for ${missing.join(', ')}.`
        : null,
    );
  }
}
