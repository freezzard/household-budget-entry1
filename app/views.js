// The four pages of Hearth & Ledger, each a function that turns the household's current numbers into
// markup: the overview with its charts and readings, the editable monthly plan, the recorded year, and
// the savings goals with their finish dates. Controls carry data attributes; main.js wires the events.

import { monthHistory, planMonthName, rupiahPerDollar, ruleGroups, scenarioPresets } from './data.js';
import { applyScenario, buildInsights, buildPlanSummary, buildYearSummary, formatMoney, formatShare, goalProjection, groupTotal, linesForGroup, sumAmounts } from './model.js';
import { donutChart, donutLegend, ruleMeter, savingsSlopeChart, yearBarsChart } from './charts.js';

function money(state, amountRupiah) {
  const formattedAmount = formatMoney(amountRupiah, state.currency);
  return formattedAmount;
}

function displayAmount(state, amountRupiah) {
  const shownAmount = state.currency === 'USD' ? Math.round(amountRupiah / rupiahPerDollar) : amountRupiah;
  return shownAmount;
}

function statCard(label, value, detail) {
  const cardMarkup = `<article class="stat-card"><p class="stat-label">${label}</p><p class="stat-value">${value}</p><p class="stat-detail">${detail}</p></article>`;
  return cardMarkup;
}

export function overviewView(state) {
  const summary = buildPlanSummary(state);
  const insights = buildInsights(summary);
  const donutMarkup = donutChart(state.spendingLines, summary.spendingTotal, 'planned out', (amount) => money(state, amount));
  const legendMarkup = donutLegend(state.spendingLines, summary.spendingTotal, (amount) => money(state, amount), formatShare);
  const metersMarkup = summary.groupRows.map((row) => ruleMeter(row, formatShare)).join('');
  const insightItems = insights.map((insight) => `<li>${insight}</li>`).join('');
  const biggestLine = [...state.spendingLines].sort((left, right) => right.amount - left.amount)[0];
  const viewMarkup = `
  <section class="page-head">
    <p class="eyebrow">${planMonthName} · plan at a glance</p>
    <h1>December, planned down to the last rupiah</h1>
    <p class="lede">Take-home pay of ${money(state, summary.incomeTotal)}, a plan worth ${money(state, summary.spendingTotal)},
    and ${money(state, summary.unallocated)} still unallocated. The biggest single line is ${biggestLine.label.toLowerCase()}
    at ${money(state, biggestLine.amount)}. Edit anything in the <a href="#/plan">monthly plan</a> and this page agrees at once.</p>
  </section>
  <section class="stat-grid">
    ${statCard('Take-home pay', money(state, summary.incomeTotal), 'Four income lines, payday on the 25th')}
    ${statCard('Planned out', money(state, summary.spendingTotal), `${state.spendingLines.length} lines across needs, wants and savings`)}
    ${statCard('Going to savings', money(state, summary.savingsTotal), `${formatShare((summary.savingsTotal / summary.incomeTotal) * 100)} of pay before the month-end sweep`)}
    ${statCard('Unallocated buffer', money(state, summary.unallocated), 'Swept to the emergency fund on the 28th')}
  </section>
  <section class="panel-grid">
    <article class="panel">
      <h2>Where the money goes</h2>
      <div class="donut-wrap">${donutMarkup}</div>
      ${legendMarkup}
    </article>
    <article class="panel">
      <h2>The 50/30/20 guide</h2>
      <p class="panel-note">The black tick on each meter is the guide share. Needs run hot in December —
      school fees and family support see to that — while wants stay lean and the sweep carries savings home.</p>
      ${metersMarkup}
      <h3 class="panel-subhead">What the numbers say</h3>
      <ul class="insight-list">${insightItems}</ul>
    </article>
  </section>
  <section class="panel">
    <h2>The year behind this plan</h2>
    <p class="panel-note">Twelve recorded months of pay and savings. December's plan is written to beat the
    year's average savings rate of ${formatShare(buildYearSummary(monthHistory).averageSavingsRate)} — see the
    full <a href="#/year">year in review</a>.</p>
    ${yearBarsChart(monthHistory, (amount) => money(state, amount))}
    <p class="chart-key"><span class="key-swatch key-income"></span> Take-home pay <span class="key-swatch key-saved"></span> Put into savings</p>
  </section>
  <section class="link-cards">
    <a class="link-card" href="#/plan"><strong>The monthly plan</strong><span>Every line editable — try the frugal month and watch the savings rate move.</span></a>
    <a class="link-card" href="#/year"><strong>The year in review</strong><span>Twelve recorded months in one table, with the best and leanest months called out.</span></a>
    <a class="link-card" href="#/goals"><strong>Savings goals</strong><span>Four pots with live finish dates — change a monthly amount and the dates move.</span></a>
  </section>`;
  return viewMarkup;
}

function planLineRow(state, line, kind) {
  const shownAmount = displayAmount(state, line.amount);
  const noteMarkup = line.note ? `<span class="line-note">${line.note}</span>` : '';
  const rowMarkup = `<div class="plan-row">
      <label class="line-label" for="amount-${line.id}">${line.label}${noteMarkup}</label>
      <input class="amount-input" id="amount-${line.id}" type="number" min="0" step="any" inputmode="numeric"
        value="${shownAmount}" data-${kind}-input="${line.id}" aria-label="${line.label} amount">
    </div>`;
  return rowMarkup;
}

export function planView(state) {
  const summary = buildPlanSummary(state);
  const scenarioButtons = scenarioPresets.map((preset) => {
    const activeClass = preset.id === state.scenarioId ? ' is-active' : '';
    const buttonMarkup = `<button type="button" class="scenario-button${activeClass}" data-scenario="${preset.id}">${preset.name}</button>`;
    return buttonMarkup;
  }).join('');
  const activePreset = scenarioPresets.find((preset) => preset.id === state.scenarioId);
  const incomeRows = state.incomeLines.map((line) => planLineRow(state, line, 'income')).join('');
  const groupSections = ruleGroups.map((group) => {
    const groupLines = linesForGroup(state.spendingLines, group.id);
    const lineRows = groupLines.map((line) => planLineRow(state, line, 'spending')).join('');
    const groupSum = groupTotal(state.spendingLines, group.id);
    const sectionMarkup = `<article class="panel plan-group ${group.tone}">
      <div class="group-head"><h2>${group.name}</h2><p class="group-total">${money(state, groupSum)} · ${formatShare((groupSum / summary.incomeTotal) * 100)} of pay · guide ${group.targetShare}%</p></div>
      ${lineRows}
    </article>`;
    return sectionMarkup;
  }).join('');
  const viewMarkup = `
  <section class="page-head">
    <p class="eyebrow">The working page</p>
    <h1>The ${planMonthName} plan</h1>
    <p class="lede">Every amount here can be changed. Type a new figure, press Enter or move on, and the
    totals, the shares and the <a href="#/">overview</a> all agree again. Amounts are in
    ${state.currency === 'USD' ? 'dollars, converted at Rp 15,500 to the dollar' : 'rupiah'} — switch at the top of the page.</p>
  </section>
  <section class="panel scenario-panel">
    <h2>Try a different kind of month</h2>
    <div class="scenario-row">${scenarioButtons}</div>
    <p class="panel-note">${activePreset ? activePreset.blurb : ''} Picking a scenario rewrites the plan below with its factors applied.</p>
  </section>
  <section class="plan-summary panel">
    <div class="summary-cell"><span>Income</span><strong>${money(state, summary.incomeTotal)}</strong></div>
    <div class="summary-cell"><span>Planned out</span><strong>${money(state, summary.spendingTotal)}</strong></div>
    <div class="summary-cell"><span>To savings</span><strong>${money(state, summary.savingsTotal)}</strong></div>
    <div class="summary-cell"><span>Unallocated</span><strong>${money(state, summary.unallocated)}</strong></div>
    <div class="summary-cell"><span>Savings rate</span><strong>${formatShare(summary.savingsRate)}</strong></div>
  </section>
  <article class="panel plan-group tone-income">
    <div class="group-head"><h2>Money in</h2><p class="group-total">${money(state, summary.incomeTotal)} a month</p></div>
    ${incomeRows}
  </article>
  ${groupSections}
  <p class="plan-footnote">The plan balances when planned out plus the unallocated buffer equals income.
  Right now: ${money(state, summary.spendingTotal)} + ${money(state, summary.unallocated)} = ${money(state, summary.incomeTotal)}.</p>`;
  return viewMarkup;
}

export function yearView(state) {
  const yearSummary = buildYearSummary(monthHistory);
  const totals = yearSummary.totals;
  const tableRows = monthHistory.map((month) => {
    const otherAmount = month.income - month.needs - month.wants - month.saved;
    const rateText = formatShare((month.saved / month.income) * 100);
    const rowMarkup = `<tr><th scope="row">${month.name}</th><td>${money(state, month.income)}</td><td>${money(state, month.needs)}</td><td>${money(state, month.wants)}</td><td>${money(state, month.saved)}</td><td>${money(state, otherAmount)}</td><td>${rateText}</td></tr>`;
    return rowMarkup;
  }).join('');
  const totalsRow = `<tr class="totals-row"><th scope="row">Twelve months</th><td>${money(state, totals.income)}</td><td>${money(state, totals.needs)}</td><td>${money(state, totals.wants)}</td><td>${money(state, totals.saved)}</td><td>${money(state, totals.other)}</td><td>${formatShare(yearSummary.averageSavingsRate)}</td></tr>`;
  const viewMarkup = `
  <section class="page-head">
    <p class="eyebrow">December 2025 to November 2026</p>
    <h1>The year in review</h1>
    <p class="lede">What actually happened, month by month. The household took home ${money(state, totals.income)},
    spent ${money(state, totals.needs)} on needs and ${money(state, totals.wants)} on wants, and put
    ${money(state, totals.saved)} into savings — a ${formatShare(yearSummary.averageSavingsRate)} average savings rate.
    The rest, ${money(state, totals.other)}, was one-offs and everything else: car servicing, Lebaran, a washing machine.</p>
  </section>
  <section class="stat-grid">
    ${statCard('Best saving month', yearSummary.bestMonth.name, `${money(state, yearSummary.bestMonth.saved)} put away`)}
    ${statCard('Leanest month', yearSummary.leanestMonth.name, `${money(state, yearSummary.leanestMonth.saved)} put away`)}
    ${statCard('Average savings rate', formatShare(yearSummary.averageSavingsRate), 'Across all twelve months')}
    ${statCard('Saved in total', money(state, totals.saved), 'Before December is counted')}
  </section>
  <section class="panel">
    <h2>Pay and savings, side by side</h2>
    ${yearBarsChart(monthHistory, (amount) => money(state, amount))}
    <p class="chart-key"><span class="key-swatch key-income"></span> Take-home pay <span class="key-swatch key-saved"></span> Put into savings</p>
    <h3 class="panel-subhead">Twelve months of patience, added up</h3>
    ${savingsSlopeChart(monthHistory, (amount) => money(state, amount))}
  </section>
  <section class="panel table-panel">
    <h2>The ledger table</h2>
    <div class="table-scroll">
    <table class="ledger-table">
      <thead><tr><th scope="col">Month</th><th scope="col">Income</th><th scope="col">Needs</th><th scope="col">Wants</th><th scope="col">Saved</th><th scope="col">One-offs &amp; rest</th><th scope="col">Savings rate</th></tr></thead>
      <tbody>${tableRows}${totalsRow}</tbody>
    </table>
    </div>
    <p class="panel-note">June paid best and saved well; February was the leanest, when the car needed work.
    The plan for December aims at a savings rate above the year's average — the goals page shows where it goes.</p>
  </section>`;
  return viewMarkup;
}

export function goalsView(state) {
  const goalCards = state.goals.map((goal) => {
    const projection = goalProjection(goal);
    const shownMonthly = displayAmount(state, goal.monthly);
    const cardMarkup = `<article class="panel goal-card">
      <div class="goal-head"><h2>${goal.name}</h2><span class="goal-landing">${projection.landingLabel}</span></div>
      <p class="goal-purpose">${goal.purpose}</p>
      <div class="goal-progress"><div class="goal-progress-fill" style="width:${projection.progressPercent}%"></div></div>
      <p class="goal-figures">${money(state, goal.saved)} of ${money(state, goal.target)} · ${formatShare(projection.progressPercent)} there ·
      ${money(state, projection.remainingAmount)} to go</p>
      <div class="goal-controls">
        <label for="goal-monthly-${goal.id}">Sent each month</label>
        <input class="amount-input" id="goal-monthly-${goal.id}" type="number" min="0" step="any" inputmode="numeric"
          value="${shownMonthly}" data-goal-input="${goal.id}" aria-label="${goal.name} monthly amount">
        <span class="goal-months">${projection.monthsNeeded} monthly payments left at this rate</span>
      </div>
    </article>`;
    return cardMarkup;
  }).join('');
  const totalTarget = sumAmounts(state.goals.map((goal) => ({ amount: goal.target })));
  const totalSaved = sumAmounts(state.goals.map((goal) => ({ amount: goal.saved })));
  const totalMonthly = sumAmounts(state.goals.map((goal) => ({ amount: goal.monthly })));
  const projections = state.goals.map((goal) => ({ goal, projection: goalProjection(goal) }));
  const soonestFirst = [...projections].sort((left, right) => left.projection.monthsNeeded - right.projection.monthsNeeded);
  const finishOrderItems = soonestFirst.map((entry) => `<li><strong>${entry.goal.name}</strong> — ${entry.projection.landingLabel}, ${entry.projection.monthsNeeded} payments away</li>`).join('');
  const viewMarkup = `
  <section class="page-head">
    <p class="eyebrow">Four pots, one payday</p>
    <h1>Savings goals</h1>
    <p class="lede">Together the goals hold ${money(state, totalSaved)} of ${money(state, totalTarget)}, fed by
    ${money(state, totalMonthly)} a month from the plan. Change any monthly amount and the finish dates move —
    try doubling the laptop fund and watch it land months earlier.</p>
  </section>
  <section class="goal-grid">${goalCards}</section>
  <section class="panel">
    <h2>The order they land in</h2>
    <ol class="finish-order">${finishOrderItems}</ol>
    <p class="panel-note">Each date is the amount still to go divided by the monthly amount, rounded up to
    whole payments, counted from December 2026. The emergency fund also receives whatever the plan leaves
    unallocated at month end, so in practice it lands sooner than its card says — the other goals are fed
    only by their own lines in the <a href="#/plan">monthly plan</a>.</p>
  </section>`;
  return viewMarkup;
}
