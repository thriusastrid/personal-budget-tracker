/* ============================================================
  TaraBudget · reports.js
   ============================================================ */

let reportRange = 'monthly';

function reportPeriodTotals(fromDate, toDate) {
  const txns = loadTransactions().filter((t) => {
    const d = new Date(t.date);
    return d >= fromDate && d < toDate;
  });
  const income = txns.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = txns.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  return { income, expense };
}

function renderReportCharts() {
  const { labels, buckets } = getRangeBuckets(reportRange);
  const incomeData = buckets.map((b) => reportPeriodTotals(b.from, b.to).income);
  const expenseData = buckets.map((b) => reportPeriodTotals(b.from, b.to).expense);
  renderIncomeExpenseChart('report-income-expense', labels, incomeData, expenseData, 'line');

  /* Spending by category (this month) */
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const catTxns = loadTransactions().filter((t) => t.type === 'expense' && new Date(t.date) >= startOfMonth);
  const byCategory = {};
  catTxns.forEach((t) => { byCategory[t.category] = (byCategory[t.category] || 0) + t.amount; });
  const legend = document.getElementById('report-category-legend');
  if (Object.keys(byCategory).length) {
    renderCategoryDoughnut('report-category-doughnut', byCategory);
    const total = Object.values(byCategory).reduce((s, v) => s + v, 0);
    legend.innerHTML = Object.entries(byCategory).sort((a, b) => b[1] - a[1]).map(([cat, amt]) => {
      const meta = findCategoryMeta(cat, 'expense');
      const pct = Math.round((amt / total) * 100);
      return `<div class="category-legend__row"><span class="category-legend__dot" style="background:${meta.color}"></span><span class="category-legend__name">${cat}</span><span class="category-legend__pct">${pct}%</span><span class="category-legend__amt numeric">${formatCurrency(amt)}</span></div>`;
    }).join('');
  } else {
    legend.innerHTML = `<p class="text-muted" style="font-size:13px;">No expenses recorded this month yet.</p>`;
  }

  /* Cash flow: running balance over last 6 months, weekly steps */
  const cashLabels = []; const cashBalances = [];
  const allTxnsSorted = loadTransactions().slice().sort((a, b) => new Date(a.date) - new Date(b.date));
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  let running = allTxnsSorted.filter((t) => new Date(t.date) < sixMonthsAgo)
    .reduce((s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0);
  for (let i = 0; i < 6; i++) {
    const monthStart = new Date(sixMonthsAgo.getFullYear(), sixMonthsAgo.getMonth() + i, 1);
    const monthEnd = new Date(sixMonthsAgo.getFullYear(), sixMonthsAgo.getMonth() + i + 1, 1);
    const monthTxns = allTxnsSorted.filter((t) => { const d = new Date(t.date); return d >= monthStart && d < monthEnd; });
    running += monthTxns.reduce((s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0);
    cashLabels.push(monthStart.toLocaleDateString('en-US', { month: 'short' }));
    cashBalances.push(running);
  }
  renderCashFlowChart('report-cash-flow', cashLabels, cashBalances);

  /* Monthly spending bar (last 6 months) */
  const barLabels = []; const barData = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const next = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    barLabels.push(d.toLocaleDateString('en-US', { month: 'short' }));
    barData.push(reportPeriodTotals(d, next).expense);
  }
  renderMonthlyBarChart('report-monthly-bar', barLabels, barData);
}

function renderReportInsights() {
  const insights = generateInsights();
  const root = document.getElementById('report-insights');
  root.innerHTML = insights.map((i) => `
    <div class="txn-row">
      <span class="txn-row__icon"><i data-lucide="sparkles"></i></span>
      <div class="txn-row__body"><div class="txn-row__name" style="white-space:normal;">${i}</div></div>
    </div>`).join('');
  refreshIcons();
}

function wireReportRangeTabs() {
  document.querySelectorAll('#report-range .chart-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      reportRange = tab.dataset.range;
      document.querySelectorAll('#report-range .chart-tab').forEach((t) => t.classList.toggle('is-active', t === tab));
      renderReportCharts();
    });
  });
}

function refreshReports() {
  renderReportCharts();
  renderReportInsights();
}

window.PW_PAGE_INIT = function () {
  wireReportRangeTabs();
  refreshReports();
};

window.PW_PAGE_REFRESH = refreshReports;
document.addEventListener('pw:charts-should-refresh', renderReportCharts);
