// The Hartono household's starting figures, in Indonesian rupiah per month. Every page of the site is
// drawn from these numbers, and the monthly plan page lets the household change any of them and watch
// the whole site agree. Amounts are whole rupiah; the dollar view divides by rupiahPerDollar.

export const rupiahPerDollar = 15500;

export const householdName = 'The Hartono household';
export const planMonthName = 'December 2026';

export const incomeLines = [
  { id: 'salary-main', label: 'Salary — Dimas (take-home)', amount: 11800000 },
  { id: 'salary-second', label: 'Salary — Ratna (take-home)', amount: 7400000 },
  { id: 'freelance', label: 'Freelance design work', amount: 1800000 },
  { id: 'interest', label: 'Deposit interest', amount: 150000 },
];

export const ruleGroups = [
  { id: 'needs', name: 'Needs', targetShare: 50, tone: 'tone-needs' },
  { id: 'wants', name: 'Wants', targetShare: 30, tone: 'tone-wants' },
  { id: 'savings', name: 'Savings & debt', targetShare: 20, tone: 'tone-savings' },
];

export const spendingLines = [
  { id: 'rent', group: 'needs', label: 'Rent — house in Depok', amount: 4200000, note: 'Due on the 5th' },
  { id: 'groceries', group: 'needs', label: 'Groceries & market', amount: 3050000, note: 'Weekly shop, Pasar Minggu' },
  { id: 'utilities', group: 'needs', label: 'Electricity, water & internet', amount: 840000, note: 'PLN token, PDAM, fibre' },
  { id: 'transport', group: 'needs', label: 'Transport & fuel', amount: 1020000, note: 'KRL passes and motorbike fuel' },
  { id: 'insurance', group: 'needs', label: 'Insurance & BPJS', amount: 660000, note: 'Family health cover' },
  { id: 'school', group: 'needs', label: 'School & childcare', amount: 1250000, note: 'Nadia, year 3' },
  { id: 'family-support', group: 'needs', label: 'Parents & family support', amount: 800000, note: 'Monthly transfer to both sets of parents' },
  { id: 'dining', group: 'wants', label: 'Dining out', amount: 820000, note: 'Friday nights, mostly' },
  { id: 'coffee', group: 'wants', label: 'Coffee & snacks', amount: 260000, note: 'The kopitiam by the station' },
  { id: 'streaming', group: 'wants', label: 'Streaming & apps', amount: 199000, note: 'Music, film and cloud storage' },
  { id: 'shopping', group: 'wants', label: 'Shopping & clothing', amount: 690000, note: 'Term-time uniforms included' },
  { id: 'hobbies', group: 'wants', label: 'Gym & hobbies', amount: 310000, note: 'Badminton club and the gym' },
  { id: 'days-out', group: 'wants', label: 'Days out & treats', amount: 420000, note: 'Zoo trips and birthday cakes' },
  { id: 'emergency', group: 'savings', label: 'Emergency fund', amount: 1000000, note: 'Target: six months of needs' },
  { id: 'holiday', group: 'savings', label: 'Holiday jar', amount: 500000, note: 'Yogyakarta, next June' },
  { id: 'laptop', group: 'savings', label: 'Laptop fund', amount: 400000, note: 'Bought outright, no instalments' },
  { id: 'roof', group: 'savings', label: 'Roof repair fund', amount: 350000, note: 'Quote already in hand' },
  { id: 'invest', group: 'savings', label: 'Index fund investing', amount: 950000, note: 'Auto-debit on payday' },
];

// What actually happened in the last twelve months: take-home pay, and how much of it went to needs,
// to wants, and into savings. Whatever is left was one-offs and everything else — car servicing,
// Lebaran, the washing machine. The year page reads this table; the plan page is December's intent.
export const monthHistory = [
  { name: 'Dec 2025', income: 19850000, needs: 10920000, wants: 2540000, saved: 2900000 },
  { name: 'Jan 2026', income: 20100000, needs: 11060000, wants: 2380000, saved: 3050000 },
  { name: 'Feb 2026', income: 19900000, needs: 10950000, wants: 2290000, saved: 2950000 },
  { name: 'Mar 2026', income: 20750000, needs: 11380000, wants: 2610000, saved: 3150000 },
  { name: 'Apr 2026', income: 20400000, needs: 11220000, wants: 2480000, saved: 3000000 },
  { name: 'May 2026', income: 21150000, needs: 11590000, wants: 2570000, saved: 3300000 },
  { name: 'Jun 2026', income: 21600000, needs: 11830000, wants: 2740000, saved: 3250000 },
  { name: 'Jul 2026', income: 20900000, needs: 11490000, wants: 2520000, saved: 3100000 },
  { name: 'Aug 2026', income: 21300000, needs: 11680000, wants: 2460000, saved: 3200000 },
  { name: 'Sep 2026', income: 21050000, needs: 11580000, wants: 2410000, saved: 3150000 },
  { name: 'Oct 2026', income: 21450000, needs: 11770000, wants: 2590000, saved: 3400000 },
  { name: 'Nov 2026', income: 21150000, needs: 11620000, wants: 2490000, saved: 3200000 },
];

// Savings goals: what each is for, the target, what is already set aside, and the monthly amount the
// plan sends it. The goals page works out the finish date from these figures, live. The monthly amount
// here matches the matching line in the plan above, so the two pages never disagree.
export const savingsGoals = [
  {
    id: 'goal-emergency',
    name: 'Emergency fund',
    purpose: 'Six months of needs in an instant-access account, so a broken car or a lost contract is a bad week, not a debt.',
    target: 71000000,
    saved: 38400000,
    monthly: 1000000,
  },
  {
    id: 'goal-holiday',
    name: 'Yogyakarta family holiday',
    purpose: 'Five days in Yogyakarta next June: train fares, a homestay near Malioboro, and the Borobudur sunrise tour.',
    target: 18000000,
    saved: 7250000,
    monthly: 500000,
  },
  {
    id: 'goal-laptop',
    name: 'A new laptop for Ratna',
    purpose: 'The current one is seven years old and the battery lasts an hour. A mid-range machine, bought outright, no instalments.',
    target: 12500000,
    saved: 9800000,
    monthly: 400000,
  },
  {
    id: 'goal-roof',
    name: 'Roof repair fund',
    purpose: 'Two tiles slipped in the October rain. The quote is in hand; the fund makes sure the repair is paid from savings, not the card.',
    target: 8500000,
    saved: 2600000,
    monthly: 350000,
  },
];

// Scenario presets for the plan page: multipliers applied per rule group when the household wants to
// see a leaner month before living it. "Everyday" is the plan exactly as written.
export const scenarioPresets = [
  { id: 'everyday', name: 'Everyday month', needsFactor: 1, wantsFactor: 1, savingsFactor: 1, blurb: 'The plan exactly as written below.' },
  { id: 'frugal', name: 'Frugal month', needsFactor: 0.96, wantsFactor: 0.7, savingsFactor: 1.25, blurb: 'Wants trimmed by a third, groceries tightened, and the difference sent to savings.' },
  { id: 'tight', name: 'Tight month', needsFactor: 0.94, wantsFactor: 0.45, savingsFactor: 0.8, blurb: 'For a month with a smaller pay packet: wants halved, savings slowed but not stopped.' },
];
