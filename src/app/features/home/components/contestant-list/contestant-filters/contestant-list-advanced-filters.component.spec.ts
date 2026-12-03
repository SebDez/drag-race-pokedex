import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ContestantListAdvancedFiltersComponent } from './contestant-list-advanced-filters.component';
import {
  DEFAULT_CONTESTANT_FILTERS,
  type ContestantFilters,
} from '@app/core/contestants/models/contestant-view.model';
import { ContestantsService } from '@app/core/contestants/services/contestant.service';
import { provideTranslateMock } from '@app/testing/translate-mock';
import { FRANCHISE_NAMES } from '@app/core/contestants/constants/franchises.constants';
import type { ComponentFixture } from '@angular/core/testing';
import { createContestant } from '@app/testing/contestant-fixture';

describe('ContestantListAdvancedFiltersComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContestantListAdvancedFiltersComponent],
      providers: [
        provideTranslateMock(),
        {
          provide: ContestantsService,
          useValue: {
            getAllContestants: () =>
              of([
                createContestant({
                  dragName: 'Winner',
                  seasons: [
                    {
                      franchise: FRANCHISE_NAMES[0],
                      season: '1',
                      rawPlace: '1st',
                      places: [1],
                      mainPlace: 1,
                      isWinner: true,
                      challengeWins: 1,
                    },
                  ],
                }),
                createContestant({
                  dragName: 'Ongoing',
                  seasons: [
                    {
                      franchise: FRANCHISE_NAMES[0],
                      season: '2',
                      rawPlace: 'TBA',
                      places: [],
                      mainPlace: 0,
                      isWinner: false,
                      challengeWins: 0,
                    },
                  ],
                }),
              ]),
          },
        },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    document.querySelectorAll('[role="dialog"]').forEach((el) => el.remove());
    document.querySelector('app-root')?.removeAttribute('inert');
    document.body.style.overflow = '';
  });

  async function openDialog(
    fixture: ComponentFixture<ContestantListAdvancedFiltersComponent>,
  ): Promise<HTMLElement> {
    const btn = (fixture.nativeElement as HTMLElement).querySelector(
      '[data-testid="open-advanced-filters-btn"]',
    ) as HTMLElement | null;
    btn?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const dialog = document.querySelector('[role="dialog"]') as HTMLElement | null;
    expect(dialog).toBeTruthy();
    return dialog!;
  }

  it('should create', () => {
    const fixture = TestBed.createComponent(ContestantListAdvancedFiltersComponent);
    fixture.componentRef.setInput('filters', DEFAULT_CONTESTANT_FILTERS);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should display filters button with translation label', () => {
    const fixture = TestBed.createComponent(ContestantListAdvancedFiltersComponent);
    fixture.componentRef.setInput('filters', DEFAULT_CONTESTANT_FILTERS);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const btn = el.querySelector('[data-testid="open-advanced-filters-btn"]');
    expect(btn?.textContent?.trim()).toContain('filters.label');
  });

  it('should not show active filter dot when no filters are active', () => {
    const fixture = TestBed.createComponent(ContestantListAdvancedFiltersComponent);
    fixture.componentRef.setInput('filters', DEFAULT_CONTESTANT_FILTERS);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const dot = el.querySelector('[data-testid="active-filters-dot"]');
    expect(dot).toBeFalsy();
  });

  it('should show active filter dot when winnersOnly is true', () => {
    const fixture = TestBed.createComponent(ContestantListAdvancedFiltersComponent);
    fixture.componentRef.setInput('filters', { ...DEFAULT_CONTESTANT_FILTERS, winnersOnly: true });
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const dot = el.querySelector('[data-testid="active-filters-dot"]');
    expect(dot).toBeTruthy();
  });

  it('should show active filter dot when franchiseSeasonKeys has entries', () => {
    const fixture = TestBed.createComponent(ContestantListAdvancedFiltersComponent);
    fixture.componentRef.setInput('filters', {
      ...DEFAULT_CONTESTANT_FILTERS,
      franchiseSeasonKeys: ['franchise::Drag Race France'],
    });
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const dot = el.querySelector('[data-testid="active-filters-dot"]');
    expect(dot).toBeTruthy();
  });

  it('should open dialog on button click', async () => {
    const fixture = TestBed.createComponent(ContestantListAdvancedFiltersComponent);
    fixture.componentRef.setInput('filters', DEFAULT_CONTESTANT_FILTERS);
    fixture.detectChanges();
    expect(document.querySelector('[role="dialog"]')).toBeFalsy();
    await openDialog(fixture);
    expect(document.querySelector('[role="dialog"]')).toBeTruthy();
  });

  it('should close dialog when backdrop is clicked', async () => {
    const fixture = TestBed.createComponent(ContestantListAdvancedFiltersComponent);
    fixture.componentRef.setInput('filters', DEFAULT_CONTESTANT_FILTERS);
    fixture.detectChanges();
    const dialog = await openDialog(fixture);
    const backdrop = dialog.querySelector('[data-testid="dialog-backdrop"]');
    (backdrop as HTMLElement)?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.querySelector('[role="dialog"]')).toBeFalsy();
  });

  it('should close dialog when Escape key is pressed', async () => {
    const fixture = TestBed.createComponent(ContestantListAdvancedFiltersComponent);
    fixture.componentRef.setInput('filters', DEFAULT_CONTESTANT_FILTERS);
    fixture.detectChanges();
    await openDialog(fixture);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.querySelector('[role="dialog"]')).toBeFalsy();
  });

  it('should close dialog when close button is clicked', async () => {
    const fixture = TestBed.createComponent(ContestantListAdvancedFiltersComponent);
    fixture.componentRef.setInput('filters', DEFAULT_CONTESTANT_FILTERS);
    fixture.detectChanges();
    const dialog = await openDialog(fixture);
    const closeBtn = dialog.querySelector('button[aria-label="filters.close"]');
    (closeBtn as HTMLElement)?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.querySelector('[role="dialog"]')).toBeFalsy();
  });

  it('should emit filtersChange with winnersOnly true when winners checkbox is toggled', async () => {
    const fixture = TestBed.createComponent(ContestantListAdvancedFiltersComponent);
    fixture.componentRef.setInput('filters', DEFAULT_CONTESTANT_FILTERS);
    fixture.detectChanges();
    const emitted: ContestantFilters[] = [];
    fixture.componentInstance.filtersChange.subscribe((f) => emitted.push(f));
    const dialog = await openDialog(fixture);
    const winnersCheckbox = dialog.querySelector('input[type="checkbox"]') as HTMLInputElement;
    expect(winnersCheckbox).toBeTruthy();
    winnersCheckbox.checked = true;
    winnersCheckbox.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(emitted.length).toBe(1);
    expect(emitted[0].winnersOnly).toBe(true);
  });

  it('should render franchise list in dialog', async () => {
    const fixture = TestBed.createComponent(ContestantListAdvancedFiltersComponent);
    fixture.componentRef.setInput('filters', DEFAULT_CONTESTANT_FILTERS);
    fixture.detectChanges();
    const dialog = await openDialog(fixture);
    const firstFranchise = FRANCHISE_NAMES[0];
    expect(dialog.textContent).toContain(firstFranchise);
  });

  it('should emit filtersChange with franchise key when franchise checkbox is toggled', async () => {
    const franchise = FRANCHISE_NAMES[0];
    const fixture = TestBed.createComponent(ContestantListAdvancedFiltersComponent);
    fixture.componentRef.setInput('filters', DEFAULT_CONTESTANT_FILTERS);
    fixture.detectChanges();
    const emitted: ContestantFilters[] = [];
    fixture.componentInstance.filtersChange.subscribe((f) => emitted.push(f));
    const dialog = await openDialog(fixture);
    const scrollArea = dialog.querySelector('[data-testid="franchise-tree"]');
    const franchiseLabel = Array.from(scrollArea?.querySelectorAll('label') ?? []).find(
      (l) => l.textContent?.trim() === franchise,
    );
    const franchiseCheckbox = franchiseLabel?.querySelector('input[type="checkbox"]') as
      | HTMLInputElement
      | null
      | undefined;
    expect(franchiseCheckbox).toBeTruthy();
    franchiseCheckbox!.checked = true;
    franchiseCheckbox!.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(emitted.length).toBe(1);
    expect(emitted[0].franchiseSeasonKeys).toContain(`franchise::${franchise}`);
  });

  it('should replace franchise-wide key with season key when a season is checked', async () => {
    const franchise = FRANCHISE_NAMES[0];
    const fixture = TestBed.createComponent(ContestantListAdvancedFiltersComponent);
    fixture.componentRef.setInput('filters', {
      ...DEFAULT_CONTESTANT_FILTERS,
      franchiseSeasonKeys: [`franchise::${franchise}`],
    });
    fixture.detectChanges();
    const emitted: ContestantFilters[] = [];
    fixture.componentInstance.filtersChange.subscribe((f) => emitted.push(f));
    const dialog = await openDialog(fixture);
    const expandBtn = dialog.querySelector(
      `[data-testid="expand-franchise-${franchise}"]`,
    ) as HTMLElement | null;
    expandBtn!.click();
    fixture.detectChanges();
    const seasonCheckbox = dialog.querySelector(
      `[data-testid="franchise-seasons"] input[type="checkbox"]`,
    ) as HTMLInputElement | null;
    expect(seasonCheckbox).toBeTruthy();
    seasonCheckbox!.checked = true;
    seasonCheckbox!.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(emitted.length).toBe(1);
    expect(emitted[0].franchiseSeasonKeys).not.toContain(`franchise::${franchise}`);
    expect(emitted[0].franchiseSeasonKeys?.some((k) => k.startsWith(`season::${franchise}::`))).toBe(
      true,
    );
  });

  it('should emit resetAllFilters and close dialog when reset all is clicked', async () => {
    const fixture = TestBed.createComponent(ContestantListAdvancedFiltersComponent);
    fixture.componentRef.setInput('filters', DEFAULT_CONTESTANT_FILTERS);
    fixture.detectChanges();
    const emitted: unknown[] = [];
    fixture.componentInstance.resetAllFilters.subscribe(() => emitted.push(true));
    const dialog = await openDialog(fixture);
    dialog
      .querySelector('[data-testid="reset-all-filters-dialog"]')
      ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(emitted.length).toBe(1);
    expect(document.querySelector('[role="dialog"]')).toBeFalsy();
  });

  it('should keep franchise seasons collapsed by default', async () => {
    const fixture = TestBed.createComponent(ContestantListAdvancedFiltersComponent);
    fixture.componentRef.setInput('filters', DEFAULT_CONTESTANT_FILTERS);
    fixture.detectChanges();
    const dialog = await openDialog(fixture);
    expect(dialog.querySelector('[data-testid="franchise-seasons"]')).toBeFalsy();
  });

  it('should expand franchise seasons when expand button is clicked', async () => {
    const franchise = FRANCHISE_NAMES[0];
    const fixture = TestBed.createComponent(ContestantListAdvancedFiltersComponent);
    fixture.componentRef.setInput('filters', DEFAULT_CONTESTANT_FILTERS);
    fixture.detectChanges();
    const dialog = await openDialog(fixture);
    const expandBtn = dialog.querySelector(
      `[data-testid="expand-franchise-${franchise}"]`,
    ) as HTMLElement | null;
    expect(expandBtn).toBeTruthy();
    expandBtn!.click();
    fixture.detectChanges();
    expect(dialog.querySelector('[data-testid="franchise-seasons"]')).toBeTruthy();
  });

  it('should show active filter chips when filters are active', async () => {
    const fixture = TestBed.createComponent(ContestantListAdvancedFiltersComponent);
    fixture.componentRef.setInput('filters', {
      ...DEFAULT_CONTESTANT_FILTERS,
      winnersOnly: true,
      franchiseSeasonKeys: [`franchise::${FRANCHISE_NAMES[0]}`],
    });
    fixture.detectChanges();
    const dialog = await openDialog(fixture);
    const chips = dialog.querySelector('[data-testid="active-filter-chips"]');
    expect(chips).toBeTruthy();
    expect(chips?.textContent).toContain('filters.winnersOnlyChip');
    expect(chips?.textContent).toContain(FRANCHISE_NAMES[0]);
  });

  it('should emit hideIncompleteSeasons and prune unfinished season keys', async () => {
    const franchise = FRANCHISE_NAMES[0];
    const fixture = TestBed.createComponent(ContestantListAdvancedFiltersComponent);
    fixture.componentRef.setInput('filters', {
      ...DEFAULT_CONTESTANT_FILTERS,
      franchiseSeasonKeys: [`season::${franchise}::2`],
    });
    fixture.detectChanges();
    const emitted: ContestantFilters[] = [];
    fixture.componentInstance.filtersChange.subscribe((f) => emitted.push(f));
    const dialog = await openDialog(fixture);
    const checkbox = dialog.querySelector(
      '[data-testid="hide-incomplete-seasons"]',
    ) as HTMLInputElement | null;
    expect(checkbox).toBeTruthy();
    checkbox!.checked = true;
    checkbox!.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(emitted.length).toBe(1);
    expect(emitted[0].hideIncompleteSeasons).toBe(true);
    expect(emitted[0].franchiseSeasonKeys).toEqual([]);
  });
});
