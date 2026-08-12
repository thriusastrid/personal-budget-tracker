/* ============================================================
  TaraBudget · charts.js
   Chart.js wrapper helpers. Every chart is theme-aware and
   rebuilt (not just updated) when data or theme changes.
   ============================================================ */

const PW_CHARTS = {};

/* Shared bucketing helper used by dashboard + reports charts */
function getRangeBuckets(range) {
  const now = new Date();
  if (range === 'weekly') {
    const labels = []; const buckets = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now); d.setDate(d.getDate() - i);
      labels.push(d.toLocaleDateString('en-US', { weekday: 'short' }));
      buckets.push({ from: new Date(d.getFullYear(), d.getMonth(), d.getDate()), to: new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) });
    }
    return { labels, buckets };
  }
  if (range === 'yearly') {
    const labels = []; const buckets = [];
    for (let i = 4; i >= 0; i--) {
      const y = now.getFullYear() - i;
      labels.push(String(y));
      buckets.push({ from: new Date(y, 0, 1), to: new Date(y + 1, 0, 1) });
    }
    return { labels, buckets };
  }
  const labels = []; const buckets = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    labels.push(d.toLocaleDateString('en-US', { month: 'short' }));
    buckets.push({ from: d, to: new Date(d.getFullYear(), d.getMonth() + 1, 1) });
  }
  return { labels, buckets };
}

function chartPalette() {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  return {
    grid: dark ? 'rgba(255,255,255,0.08)' : 'rgba(20,35,43,0.06)',
    text: dark ? 'rgba(235,242,240,0.72)' : 'rgba(20,35,43,0.62)',
    tooltipBg: dark ? '#182F2A' : '#14232B',
    tooltipText: '#F4F8F6',
    income: dark ? '#3ED9A3' : '#1FA97E',
    expense: dark ? '#FF8368' : '#E2604F',
    primary: dark ? '#4FC7B0' : '#0F6B5C',
    amber: '#E8A33D'
  };
}

function destroyChart(key) {
  if (PW_CHARTS[key]) {
    PW_CHARTS[key].destroy();
    delete PW_CHARTS[key];
  }
}

function baseFont() {
  return { family: "'Plus Jakarta Sans', sans-serif", size: 12 };
}

function renderIncomeExpenseChart(canvasId, labels, incomeData, expenseData, type = 'bar') {
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;
  destroyChart(canvasId);
  const pal = chartPalette();

  PW_CHARTS[canvasId] = new Chart(ctx, {
    type,
    data: {
      labels,
      datasets: [
        {
          label: 'Income',
          data: incomeData,
          backgroundColor: type === 'bar' ? pal.income : 'transparent',
          borderColor: pal.income,
          borderWidth: 2.5,
          borderRadius: type === 'bar' ? 8 : 0,
          tension: 0.4,
          fill: false,
          pointRadius: type === 'line' ? 3 : 0,
          pointBackgroundColor: pal.income
        },
        {
          label: 'Expenses',
          data: expenseData,
          backgroundColor: type === 'bar' ? pal.expense : 'transparent',
          borderColor: pal.expense,
          borderWidth: 2.5,
          borderRadius: type === 'bar' ? 8 : 0,
          tension: 0.4,
          fill: false,
          pointRadius: type === 'line' ? 3 : 0,
          pointBackgroundColor: pal.expense
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 600, easing: 'easeOutQuart' },
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { position: 'bottom', labels: { color: pal.text, font: baseFont(), usePointStyle: true, boxWidth: 8, padding: 16 } },
        tooltip: {
          backgroundColor: pal.tooltipBg, titleColor: pal.tooltipText, bodyColor: pal.tooltipText,
          padding: 12, cornerRadius: 10, titleFont: baseFont(), bodyFont: baseFont(),
          callbacks: { label: (item) => `${item.dataset.label}: ${formatCurrency(item.raw)}` }
        }
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: pal.text, font: baseFont() } },
        y: { grid: { color: pal.grid }, ticks: { color: pal.text, font: baseFont(), callback: (v) => formatCurrency(v) }, beginAtZero: true }
      }
    }
  });
}

function renderCategoryDoughnut(canvasId, categoryTotals) {
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;
  destroyChart(canvasId);
  const entries = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
  const labels = entries.map((e) => e[0]);
  const data = entries.map((e) => e[1]);
  const colors = labels.map((l) => findCategoryMeta(l, 'expense').color);

  PW_CHARTS[canvasId] = new Chart(ctx, {
    type: 'doughnut',
    data: { labels, datasets: [{ data, backgroundColor: colors, borderWidth: 3, borderColor: getComputedStyle(document.documentElement).getPropertyValue('--surface') || '#fff', hoverOffset: 6 }] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      animation: { duration: 600, easing: 'easeOutQuart' },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: chartPalette().tooltipBg, titleColor: chartPalette().tooltipText, bodyColor: chartPalette().tooltipText,
          padding: 12, cornerRadius: 10, titleFont: baseFont(), bodyFont: baseFont(),
          callbacks: {
            label: (item) => {
              const total = data.reduce((s, v) => s + v, 0);
              const pct = total ? Math.round((item.raw / total) * 100) : 0;
              return `${item.label}: ${formatCurrency(item.raw)} (${pct}%)`;
            }
          }
        }
      }
    }
  });
}

function renderCashFlowChart(canvasId, labels, balances) {
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;
  destroyChart(canvasId);
  const pal = chartPalette();

  const gradient = ctx.getContext('2d').createLinearGradient(0, 0, 0, 260);
  gradient.addColorStop(0, pal.primary + '55');
  gradient.addColorStop(1, pal.primary + '00');

  PW_CHARTS[canvasId] = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Balance', data: balances, borderColor: pal.primary, backgroundColor: gradient,
        fill: true, tension: 0.4, borderWidth: 2.5, pointRadius: 0, pointHoverRadius: 5, pointBackgroundColor: pal.primary
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 600, easing: 'easeOutQuart' },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: pal.tooltipBg, titleColor: pal.tooltipText, bodyColor: pal.tooltipText,
          padding: 12, cornerRadius: 10, titleFont: baseFont(), bodyFont: baseFont(),
          callbacks: { label: (item) => `Balance: ${formatCurrency(item.raw)}` }
        }
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: pal.text, font: baseFont(), maxTicksLimit: 8 } },
        y: { grid: { color: pal.grid }, ticks: { color: pal.text, font: baseFont(), callback: (v) => formatCurrency(v) } }
      }
    }
  });
}

function renderMonthlyBarChart(canvasId, labels, data) {
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;
  destroyChart(canvasId);
  const pal = chartPalette();

  PW_CHARTS[canvasId] = new Chart(ctx, {
    type: 'bar',
    data: { labels, datasets: [{ label: 'Expenses', data, backgroundColor: pal.expense, borderRadius: 8, maxBarThickness: 36 }] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 600, easing: 'easeOutQuart' },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: pal.tooltipBg, titleColor: pal.tooltipText, bodyColor: pal.tooltipText,
          padding: 12, cornerRadius: 10, titleFont: baseFont(), bodyFont: baseFont(),
          callbacks: { label: (item) => `Expenses: ${formatCurrency(item.raw)}` }
        }
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: pal.text, font: baseFont() } },
        y: { grid: { color: pal.grid }, ticks: { color: pal.text, font: baseFont(), callback: (v) => formatCurrency(v) }, beginAtZero: true }
      }
    }
  });
}

/* Re-render all live charts when theme flips */
document.addEventListener('pw:theme-changed', () => {
  document.dispatchEvent(new CustomEvent('pw:charts-should-refresh'));
});
