import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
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
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  CdkDrag,
  CdkDragDrop,
  CdkDropList,
  CdkDropListGroup,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs';
import { AppSignalsService } from '../../core/services/app-signals.service';
import { PokemonGraphqlService } from '../../core/services/pokemon-graphql.service';
import { TrainerGraphqlService } from '../../core/services/trainer-graphql.service';
import { TrainerStore } from '../../state/trainer.store';
import { Pokemon } from '../../core/models/pokemon.model';
import { HELD_ITEMS, COMPETITIVE_TIERS } from '../../core/constants/api.constants';
import { uniqueTeamNameValidator, evSpreadSumValidator } from '../../shared/validators/team-name.validator';
import { TypeBadgeComponent } from '../../shared/components/type-badge/type-badge.component';
import { ToastService } from '../../core/services/toast.service';
import { PokemonStore } from '../../state/pokemon.store';

/**
 * Advanced reactive team builder with drag-drop slots and competitive mode.
 */
@Component({
  selector: 'app-team-builder',
  standalone: true,
  imports: [ReactiveFormsModule, CdkDropListGroup, CdkDropList, CdkDrag, TypeBadgeComponent],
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
  private readonly pokemonStore = inject(PokemonStore);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly heldItems = HELD_ITEMS;
  readonly tiers = COMPETITIVE_TIERS;
  readonly suggestions = signal<Pokemon[]>([]);
  readonly weaknessWarning = signal<string | null>(null);

  readonly form = this.fb.group({
    name: [
      '',
      [Validators.required, Validators.minLength(3), Validators.maxLength(30)],
      [uniqueTeamNameValidator(() => this.trainerStore.snapshot().teams)],
    ],
    competitive: [false],
    tier: ['OU'],
    members: this.fb.array<FormGroup>([]),
  });

  /**
   * Initializes tab state and syncs drag-drop slots with signals.
   */
  ngOnInit(): void {
    this.ui.activeTab.set('teams');
    this.syncMembers(this.ui.teamPokemonIds());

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
    this.trainerApi
      .createTeam({
        trainer_id: this.ui.currentTrainerId(),
        name,
        pokemon_ids: this.ui.teamPokemonIds(),
      })
      .subscribe({
        next: () => this.toast.show('Team created!', 'success'),
        error: () => this.toast.show('Failed to save team', 'error'),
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
