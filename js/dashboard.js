/* ============================================================
  TaraBudget · dashboard.js
   ============================================================ */

let dashboardRange = 'monthly';

function computeTotals() {
  const txns = loadTransactions();
  const income = txns.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = txns.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  return { income, expense, balance: income - expense, savings: income - expense };
}

function computePeriodTotals(fromDate, toDate) {
  const txns = loadTransactions().filter((t) => {
    const d = new Date(t.date);
    return d >= fromDate && d < toDate;
  });
  const income = txns.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = txns.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  return { income, expense, balance: income - expense };
}

function pctChange(current, previous) {
  if (previous === 0) return current === 0 ? 0 : 100;
  return Math.round(((current - previous) / Math.abs(previous)) * 100);
}

function renderGreeting() {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning! 👋' : hour < 18 ? 'Good afternoon! 👋' : 'Good evening! 👋';
  document.getElementById('greeting').textContent = greeting;
  document.getElementById('hero-date').textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

function renderSummaryCards() {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  const totals = computeTotals();
  const thisMonth = computePeriodTotals(startOfMonth, new Date(now.getFullYear(), now.getMonth() + 1, 1));
  const lastMonth = computePeriodTotals(startOfLastMonth, startOfMonth);

  const cards = [
    {
      key: 'balance', label: 'Total Balance', icon: 'wallet', amount: totals.balance,
      change: pctChange(thisMonth.balance, lastMonth.balance), sub: 'vs. last month', variant: 'balance'
    },
    {
      key: 'income', label: 'Total Income', icon: 'trending-up', amount: totals.income,
      change: pctChange(thisMonth.income, lastMonth.income), sub: 'vs. last month'
    },
    {
      key: 'expense', label: 'Total Expenses', icon: 'trending-down', amount: totals.expense,
      change: pctChange(thisMonth.expense, lastMonth.expense), sub: 'vs. last month', invert: true
    },
    {
      key: 'savings', label: 'Savings', icon: 'piggy-bank', amount: totals.savings,
      change: pctChange(thisMonth.balance, lastMonth.balance), sub: 'vs. last month'
    }
  ];

  const grid = document.getElementById('summary-grid');
  grid.innerHTML = cards.map((c) => {
    const up = c.invert ? c.change <= 0 : c.change >= 0;
    const arrowIcon = c.change >= 0 ? 'arrow-up-right' : 'arrow-down-right';
    return `
    <div class="summary-card ${c.variant === 'balance' ? 'summary-card--balance' : ''}">
      <div class="summary-card__top">
        <span class="summary-card__label">${c.label}</span>
        <span class="summary-card__icon"><i data-lucide="${c.icon}"></i></span>
      </div>
      <div class="summary-card__amount numeric">${formatCurrency(c.amount)}</div>
      <div class="summary-card__change ${up ? 'summary-card__change--up' : 'summary-card__change--down'}">
        <i data-lucide="${arrowIcon}"></i> ${Math.abs(c.change)}% <span class="summary-card__sub">${c.sub}</span>
      </div>
    </div>`;
  }).join('');
  refreshIcons();
}

function renderInsightCard() {
  const insights = generateInsights();
  const card = document.getElementById('insight-card');
  const list = document.getElementById('insight-list');
  if (!insights.length) { card.style.display = 'none'; return; }
  card.style.display = 'flex';
  list.innerHTML = insights.map((i) => `<div>${i}</div>`).join('');
}

function renderRecentTransactions() {
  const txns = loadTransactions().slice().sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 6);
  const root = document.getElementById('recent-transactions');

  if (!txns.length) {
    root.innerHTML = `
      <div class="empty-state">
        <div class="empty-state__icon"><i data-lucide="receipt"></i></div>
        <h3>No transactions yet</h3>
        <p>Start tracking your money by adding your first income or expense.</p>
        <button class="btn btn--primary" data-quick-action="add-expense">
          <i data-lucide="plus"></i> Add Transaction
        </button>
      </div>`;
    refreshIcons();
    wireDashboardEmptyState();
    return;
  }

  root.innerHTML = txns.map((t) => {
    const meta = findCategoryMeta(t.category, t.type);
    return `
    <div class="txn-row">
      <span class="txn-row__icon" style="background:${meta.color}22; color:${meta.color};"><i data-lucide="${meta.icon}"></i></span>
      <div class="txn-row__body">
        <div class="txn-row__name">${t.name}</div>
        <div class="txn-row__meta">${t.category} · ${formatDate(t.date, 'relative')}</div>
      </div>
      <div class="txn-row__amount txn-row__amount--${t.type}">${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount)}</div>
    </div>`;
  }).join('');
  refreshIcons();
}

function wireDashboardEmptyState() {
  document.querySelectorAll('#recent-transactions [data-quick-action]').forEach((btn) => {
    btn.addEventListener('click', () => openAddTransactionModal('expense'));
  });
}

function renderDashboardCharts() {
  const { labels, buckets } = getRangeBuckets(dashboardRange);
  const incomeData = buckets.map((b) => computePeriodTotals(b.from, b.to).income);
  const expenseData = buckets.map((b) => computePeriodTotals(b.from, b.to).expense);
  renderIncomeExpenseChart('chart-income-expense', labels, incomeData, expenseData, 'bar');

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const txns = loadTransactions().filter((t) => t.type === 'expense' && new Date(t.date) >= startOfMonth);
  const byCategory = {};
  txns.forEach((t) => { byCategory[t.category] = (byCategory[t.category] || 0) + t.amount; });

  const wrap = document.getElementById('chart-category-doughnut').parentElement;
  const legend = document.getElementById('category-legend');
  if (!Object.keys(byCategory).length) {
    wrap.innerHTML = '<canvas id="chart-category-doughnut"></canvas>';
    legend.innerHTML = `<p class="text-muted" style="font-size:13px;">No expenses recorded this month yet.</p>`;
    return;
  }
  renderCategoryDoughnut('chart-category-doughnut', byCategory);
  const total = Object.values(byCategory).reduce((s, v) => s + v, 0);
  const entries = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
  legend.innerHTML = entries.map(([cat, amt]) => {
    const meta = findCategoryMeta(cat, 'expense');
    const pct = Math.round((amt / total) * 100);
    return `
    <div class="category-legend__row">
      <span class="category-legend__dot" style="background:${meta.color}"></span>
      <span class="category-legend__name">${cat}</span>
      <span class="category-legend__pct">${pct}%</span>
      <span class="category-legend__amt numeric">${formatCurrency(amt)}</span>
    </div>`;
  }).join('');
}

function wireDashboardRangeTabs() {
  document.querySelectorAll('#dash-chart-range .chart-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      dashboardRange = tab.dataset.range;
      document.querySelectorAll('#dash-chart-range .chart-tab').forEach((t) => t.classList.toggle('is-active', t === tab));
      renderDashboardCharts();
    });
  });
}

function refreshDashboard() {
  renderSummaryCards();
  renderInsightCard();
  renderRecentTransactions();
  renderDashboardCharts();
}

window.PW_PAGE_INIT = function () {
  renderGreeting();
  wireDashboardRangeTabs();
  refreshDashboard();
};

window.PW_PAGE_REFRESH = refreshDashboard;

document.addEventListener('pw:charts-should-refresh', renderDashboardCharts);
