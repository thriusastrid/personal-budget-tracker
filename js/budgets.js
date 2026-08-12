/* ============================================================
  TaraBudget · budgets.js
   ============================================================ */

function spentForCategory(category) {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  return loadTransactions()
    .filter((t) => t.type === 'expense' && t.category === category && new Date(t.date) >= startOfMonth)
    .reduce((s, t) => s + t.amount, 0);
}

function renderBudgets() {
  const budgets = loadBudgets();
  const grid = document.getElementById('budgets-grid');

  if (!budgets.length) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1;">
        <div class="empty-state__icon"><i data-lucide="pie-chart"></i></div>
        <h3>No budgets yet</h3>
        <p>Create your first category budget to start keeping your spending on track.</p>
        <button class="btn btn--primary" id="empty-add-budget"><i data-lucide="plus"></i> Create Budget</button>
      </div>`;
    refreshIcons();
    document.getElementById('empty-add-budget')?.addEventListener('click', () => openBudgetModal());
    return;
  }

  grid.innerHTML = budgets.map((b) => {
    const meta = findCategoryMeta(b.category, 'expense');
    const spent = spentForCategory(b.category);
    const remaining = b.amount - spent;
    const pct = Math.min(100, Math.round((spent / b.amount) * 100));
    let fillClass = '';
    let note = `${formatCurrency(remaining)} left this month.`;
    let noteClass = '';
    if (spent > b.amount) {
      fillClass = 'progress-bar__fill--over';
      noteClass = 'budget-card__note--over';
      note = `Your ${b.category} budget has been exceeded by ${formatCurrency(spent - b.amount)}.`;
    } else if (pct >= 80) {
      fillClass = 'progress-bar__fill--warn';
      noteClass = 'budget-card__note--warn';
      note = `You're getting close to your ${b.category} budget.`;
    }
    return `
    <div class="card budget-card" data-id="${b.id}">
      <div class="budget-card__top">
        <span class="budget-card__icon" style="background:${meta.color}22; color:${meta.color};"><i data-lucide="${meta.icon}"></i></span>
        <span class="budget-card__title">${b.category}</span>
        <div class="budget-card__menu">
          <button class="icon-btn btn--sm" data-action="edit" aria-label="Edit budget"><i data-lucide="pencil"></i></button>
          <button class="icon-btn btn--sm" data-action="delete" aria-label="Delete budget"><i data-lucide="trash-2"></i></button>
        </div>
      </div>
      <div class="progress-bar"><div class="progress-bar__fill ${fillClass}" style="width:${pct}%;"></div></div>
      <div class="budget-card__figures">
        <span>Spent <strong class="numeric">${formatCurrency(spent)}</strong></span>
        <span>Budget <strong class="numeric">${formatCurrency(b.amount)}</strong></span>
      </div>
      <div class="budget-card__note ${noteClass}">${note}</div>
    </div>`;
  }).join('') + `
    <button class="add-budget-tile" id="tile-add-budget" type="button">
      <i data-lucide="plus-circle"></i>
      Create another budget
    </button>`;

  refreshIcons();
  wireBudgetActions();
  document.getElementById('tile-add-budget')?.addEventListener('click', () => openBudgetModal());
}

function wireBudgetActions() {
  document.querySelectorAll('.budget-card [data-action="edit"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.closest('.budget-card').dataset.id;
      const budget = loadBudgets().find((b) => b.id === id);
      if (budget) openBudgetModal(budget);
    });
  });
  document.querySelectorAll('.budget-card [data-action="delete"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.closest('.budget-card').dataset.id;
      const budget = loadBudgets().find((b) => b.id === id);
      openConfirmModal(`Delete the ${budget ? budget.category : ''} budget?`, () => {
        deleteBudget(id);
        showToast('Budget deleted.');
        document.dispatchEvent(new CustomEvent('pw:data-changed'));
      });
    });
  });
}

window.PW_PAGE_INIT = function () {
  document.getElementById('new-budget-btn').addEventListener('click', () => openBudgetModal());
  renderBudgets();
};

window.PW_PAGE_REFRESH = renderBudgets;
