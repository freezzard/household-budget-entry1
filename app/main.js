// Hearth & Ledger's wiring: the household's editable state, the hash router across the four pages, and
// the event handlers that keep every figure honest when an amount changes.
//
//   #/         the overview      #/plan     the editable monthly plan
//   #/year     the year review   #/goals    the savings goals
//
// window.__shotReady is false while a page renders and true once it is on screen, so a screenshot
// script knows when to capture.

import { incomeLines, rupiahPerDollar, savingsGoals, scenarioPresets, spendingLines } from './data.js';
import { applyScenario } from './model.js';
import { goalsView, overviewView, planView, yearView } from './views.js';

const state = {
  incomeLines: incomeLines.map((line) => ({ ...line })),
  spendingLines: spendingLines.map((line) => ({ ...line })),
  goals: savingsGoals.map((goal) => ({ ...goal })),
  currency: 'IDR',
  scenarioId: 'everyday',
};

const appShell = document.getElementById('app');

const viewByRoute = { overview: overviewView, plan: planView, year: yearView, goals: goalsView };
const titleByRoute = {
  overview: 'Hearth & Ledger — Household Budget Planner',
  plan: 'The December plan | Hearth & Ledger',
  year: 'The year in review | Hearth & Ledger',
  goals: 'Savings goals | Hearth & Ledger',
};

function routeFromHash() {
  const cleanedHash = location.hash.replace(/^#\/?/, '').split('?')[0];
  const knownRoute = Object.keys(viewByRoute).includes(cleanedHash) ? cleanedHash : 'overview';
  const fallbackRoute = cleanedHash === '' ? 'overview' : knownRoute;
  return fallbackRoute;
}

function markActiveNav(route) {
  const navLinks = document.querySelectorAll('[data-navlink]');
  navLinks.forEach((link) => {
    const linkIsActive = link.getAttribute('data-navlink') === route;
    link.classList.toggle('is-active', linkIsActive);
  });
  const currencyButtons = document.querySelectorAll('[data-currency]');
  currencyButtons.forEach((button) => {
    const buttonIsActive = button.getAttribute('data-currency') === state.currency;
    button.classList.toggle('is-active', buttonIsActive);
  });
}

function render() {
  window.__shotReady = false;
  const route = routeFromHash();
  const viewFunction = viewByRoute[route];
  appShell.innerHTML = viewFunction(state);
  document.title = titleByRoute[route];
  markActiveNav(route);
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

function parseTypedAmount(rawText) {
  const numericValue = Number(String(rawText).replace(/[^0-9.]/g, ''));
  const safeValue = Number.isFinite(numericValue) ? numericValue : 0;
  const nonNegativeValue = Math.max(Math.round(safeValue), 0);
  return nonNegativeValue;
}

function typedAmountInRupiah(rawText) {
  const typedValue = parseTypedAmount(rawText);
  const rupiahValue = state.currency === 'USD' ? typedValue * rupiahPerDollar : typedValue;
  return rupiahValue;
}

function applyAmountChange(incomeId, spendingId, goalId, rawText) {
  const rupiahValue = typedAmountInRupiah(rawText);
  let changeApplied = false;
  const incomeLine = state.incomeLines.find((line) => line.id === incomeId);
  if (incomeLine) {
    incomeLine.amount = rupiahValue;
    changeApplied = true;
  }
  const spendingLine = state.spendingLines.find((line) => line.id === spendingId);
  if (spendingLine) {
    spendingLine.amount = rupiahValue;
    changeApplied = true;
  }
  const goal = state.goals.find((entry) => entry.id === goalId);
  if (goal) {
    goal.monthly = rupiahValue;
    changeApplied = true;
  }
  if (changeApplied) {
    render();
  }
  return changeApplied;
}

function handleAmountChange(event) {
  const target = event.target;
  const incomeId = target.getAttribute('data-income-input');
  const spendingId = target.getAttribute('data-spending-input');
  const goalId = target.getAttribute('data-goal-input');
  const hasTarget = Boolean(incomeId || spendingId || goalId);
  let changeHandled = false;
  if (hasTarget) {
    changeHandled = applyAmountChange(incomeId, spendingId, goalId, target.value);
  }
  return changeHandled;
}

function applyScenarioChoice(scenarioId) {
  const preset = scenarioPresets.find((entry) => entry.id === scenarioId);
  let choiceApplied = false;
  if (preset) {
    state.spendingLines = applyScenario(state.spendingLines, preset);
    state.scenarioId = preset.id;
    render();
    choiceApplied = true;
  }
  return choiceApplied;
}

function handleClick(event) {
  const target = event.target;
  const currencyButton = target.closest('[data-currency]');
  let clickHandled = false;
  if (currencyButton) {
    state.currency = currencyButton.getAttribute('data-currency');
    render();
    clickHandled = true;
  }
  const scenarioButton = target.closest('[data-scenario]');
  if (scenarioButton) {
    clickHandled = applyScenarioChoice(scenarioButton.getAttribute('data-scenario'));
  }
  return clickHandled;
}

document.addEventListener('change', handleAmountChange);
document.addEventListener('click', handleClick);
window.addEventListener('hashchange', render);
render();
