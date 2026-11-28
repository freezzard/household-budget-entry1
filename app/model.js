// The arithmetic of the household budget: totals, shares, the 50/30/20 comparison, scenario maths and
// goal projections. Pure functions over the plan state, so every page shows the same numbers.

import { rupiahPerDollar, ruleGroups } from './data.js';

export function sumAmounts(lines) {
  const runningTotal = lines.reduce((accumulated, line) => accumulated + line.amount, 0);
  return runningTotal;
}

export function linesForGroup(spendingLines, groupId) {
  const matchingLines = spendingLines.filter((line) => line.group === groupId);
  return matchingLines;
}

export function groupTotal(spendingLines, groupId) {
  const matchingLines = linesForGroup(spendingLines, groupId);
  const groupSum = sumAmounts(matchingLines);
  return groupSum;
}

export function shareOf(part, whole) {
  const guardedWhole = whole > 0 ? whole : 1;
  const sharePercent = (part / guardedWhole) * 100;
  return sharePercent;
}

export function buildPlanSummary(state) {
  const incomeTotal = sumAmounts(state.incomeLines);
  const groupRows = ruleGroups.map((group) => {
    const groupSum = groupTotal(state.spendingLines, group.id);
    const sharePercent = shareOf(groupSum, incomeTotal);
    const targetAmount = (incomeTotal * group.targetShare) / 100;
    const gapToTarget = groupSum - targetAmount;
    const row = {
      id: group.id,
      name: group.name,
      tone: group.tone,
      total: groupSum,
      sharePercent,
      targetShare: group.targetShare,
      targetAmount,
      gapToTarget,
    };
    return row;
  });
  const spendingTotal = groupRows.reduce((accumulated, row) => accumulated + row.total, 0);
  const savingsRow = groupRows.find((row) => row.id === 'savings');
  const savingsTotal = savingsRow ? savingsRow.total : 0;
  const unallocated = incomeTotal - spendingTotal;
  const summary = {
    incomeTotal,
    spendingTotal,
    savingsTotal,
    unallocated,
    savingsRate: shareOf(savingsTotal + Math.max(unallocated, 0), incomeTotal),
    groupRows,
  };
  return summary;
}

// Applies a scenario preset to a copy of the spending lines: each line is scaled by its group's
// factor and rounded to the nearest thousand rupiah, the way the household would actually write it.
export function applyScenario(spendingLines, preset) {
  const scaledLines = spendingLines.map((line) => {
    const factorByGroup = { needs: preset.needsFactor, wants: preset.wantsFactor, savings: preset.savingsFactor };
    const factor = factorByGroup[line.group];
    const scaledAmount = Math.round((line.amount * factor) / 1000) * 1000;
    const scaledLine = { ...line, amount: scaledAmount };
    return scaledLine;
  });
  return scaledLines;
}

// Formats an amount of rupiah for display in the chosen currency. Rupiah shows in full with dot
// thousands separators; dollars are converted and rounded to whole dollars.
export function formatMoney(amountRupiah, currency) {
  const roundedRupiah = Math.round(amountRupiah);
  const dollarView = currency === 'USD';
  const converted = dollarView ? Math.round(roundedRupiah / rupiahPerDollar) : roundedRupiah;
  const groupedDigits = String(Math.abs(converted)).replace(/\B(?=(\d{3})+(?!\d))/g, dollarView ? ',' : '.');
  const signPrefix = converted < 0 ? '-' : '';
  const currencyPrefix = dollarView ? '$' : 'Rp ';
  const formattedText = `${signPrefix}${currencyPrefix}${groupedDigits}`;
  return formattedText;
}

export function formatShare(sharePercent) {
  const roundedShare = Math.round(sharePercent * 10) / 10;
  const shareText = `${roundedShare}%`;
  return shareText;
}

// Months until a goal is funded at its monthly amount, counting from December 2026, and the name of
// the month it lands in. A goal already funded reports zero months.
export function goalProjection(goal) {
  const remainingAmount = Math.max(goal.target - goal.saved, 0);
  const monthlyAmount = Math.max(goal.monthly, 0);
  const monthsNeeded = monthlyAmount > 0 ? Math.ceil(remainingAmount / monthlyAmount) : 0;
  const fundedAlready = remainingAmount === 0;
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const startMonthIndex = 11;
  const startYear = 2026;
  const landingIndex = startMonthIndex + monthsNeeded;
  const landingMonthName = monthNames[landingIndex % 12];
  const landingYear = startYear + Math.floor(landingIndex / 12);
  const landingLabel = fundedAlready ? 'Funded already' : `${landingMonthName} ${landingYear}`;
  const progressPercent = Math.min(shareOf(goal.saved, goal.target), 100);
  const projection = { remainingAmount, monthsNeeded, landingLabel, progressPercent };
  return projection;
}

// Year figures: totals across the recorded months and the single best and leanest months, so the year
// page can tell the story without re-deriving it.
export function buildYearSummary(monthHistory) {
  const totalsAccumulator = { income: 0, needs: 0, wants: 0, saved: 0, other: 0 };
  const totals = monthHistory.reduce((accumulated, month) => {
    const otherAmount = month.income - month.needs - month.wants - month.saved;
    const nextTotals = {
      income: accumulated.income + month.income,
      needs: accumulated.needs + month.needs,
      wants: accumulated.wants + month.wants,
      saved: accumulated.saved + month.saved,
      other: accumulated.other + otherAmount,
    };
    return nextTotals;
  }, totalsAccumulator);
  const sortedBySaved = [...monthHistory].sort((left, right) => right.saved - left.saved);
  const bestMonth = sortedBySaved[0];
  const leanestMonth = sortedBySaved[sortedBySaved.length - 1];
  const averageSavingsRate = shareOf(totals.saved, totals.income);
  const yearSummary = { totals, bestMonth, leanestMonth, averageSavingsRate };
  return yearSummary;
}

// Plain-language readings of the plan, shown on the overview page. Each reading is computed from the
// summary, so editing the plan rewrites the advice.
export function buildInsights(summary) {
  const insights = [];
  const needsRow = summary.groupRows.find((row) => row.id === 'needs');
  const wantsRow = summary.groupRows.find((row) => row.id === 'wants');
  const savingsRow = summary.groupRows.find((row) => row.id === 'savings');
  const needsOver = needsRow ? needsRow.gapToTarget : 0;
  const needsReading = needsOver > 0
    ? `Needs run ${formatShare(needsRow.sharePercent)} of take-home pay, over the 50 mark — school fees and family support are the heavy lines this month.`
    : `Needs sit at ${formatShare(needsRow ? needsRow.sharePercent : 0)} of take-home pay, inside the 50 guide.`;
  insights.push(needsReading);
  const wantsReading = wantsRow && wantsRow.sharePercent < 15
    ? `Wants are lean at ${formatShare(wantsRow.sharePercent)} — well under the 30 guide. There is room to enjoy December without touching savings.`
    : `Wants take ${formatShare(wantsRow ? wantsRow.sharePercent : 0)} of pay; the frugal scenario shows what trimming them by a third would free up.`;
  insights.push(wantsReading);
  const savingsReading = summary.unallocated > 0
    ? `${formatMoney(summary.unallocated, 'IDR')} is still unallocated. The household sweeps whatever is left to the emergency fund on the 28th — counted in, the savings rate reaches ${formatShare(summary.savingsRate)}.`
    : `Every rupiah has a job this month, and the savings rate stands at ${formatShare(summary.savingsRate)}.`;
  insights.push(savingsReading);
  const savingsGapReading = savingsRow && savingsRow.gapToTarget < 0
    ? `Savings lines alone are ${formatMoney(Math.abs(savingsRow.gapToTarget), 'IDR')} short of the 20 guide — the month-end sweep is what closes the gap.`
    : `Savings lines alone meet the 20 guide before any month-end sweep.`;
  insights.push(savingsGapReading);
  return insights;
}
