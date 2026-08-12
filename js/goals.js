/* ============================================================
  TaraBudget · goals.js
   ============================================================ */

function formatTargetDate(dateStr) {
  if (!dateStr) return 'No target date';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'No target date';
  return `Target: ${d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;
}

function renderGoals() {
  const goals = loadGoals();
  const grid = document.getElementById('goals-grid');

  if (!goals.length) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1;">
        <div class="empty-state__icon"><i data-lucide="target"></i></div>
        <h3>No savings goals yet</h3>
        <p>Create a goal — like an emergency fund or a new laptop — and track your progress over time.</p>
        <button class="btn btn--primary" id="empty-add-goal"><i data-lucide="plus"></i> Add Savings Goal</button>
      </div>`;
    refreshIcons();
    document.getElementById('empty-add-goal')?.addEventListener('click', () => openGoalModal());
    return;
  }

  grid.innerHTML = goals.map((g) => {
    const pct = Math.min(100, Math.round(((g.saved || 0) / g.target) * 100));
    const complete = (g.saved || 0) >= g.target;
    return `
    <div class="card goal-card" data-id="${g.id}">
      <div class="goal-card__top">
        <span class="goal-card__icon"><i data-lucide="${g.icon || 'sparkles'}"></i></span>
        <div style="flex:1;">
          <div class="goal-card__title">${g.name}</div>
          <div class="goal-card__date">${formatTargetDate(g.targetDate)}</div>
        </div>
        <button class="icon-btn btn--sm" data-action="edit" aria-label="Edit goal"><i data-lucide="pencil"></i></button>
        <button class="icon-btn btn--sm" data-action="delete" aria-label="Delete goal"><i data-lucide="trash-2"></i></button>
      </div>
      <div class="progress-bar"><div class="progress-bar__fill" style="width:${pct}%;"></div></div>
      <div class="goal-card__amounts">
        <div>
          <div class="goal-card__saved numeric">${formatCurrency(g.saved || 0)}</div>
          <div class="goal-card__target">of ${formatCurrency(g.target)} goal</div>
        </div>
        <div class="goal-card__pct">${pct}%${complete ? ' 🎉' : ''}</div>
      </div>
      <div class="goal-card__actions">
        <button class="btn btn--primary btn--sm btn--block" data-action="add-money" ${complete ? 'disabled' : ''}>
          <i data-lucide="plus"></i> Add Money
        </button>
      </div>
    </div>`;
  }).join('');

  refreshIcons();
  wireGoalActions();
}

function wireGoalActions() {
  document.querySelectorAll('.goal-card [data-action="edit"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.closest('.goal-card').dataset.id;
      const goal = loadGoals().find((g) => g.id === id);
      if (goal) openGoalModal(goal);
    });
  });
  document.querySelectorAll('.goal-card [data-action="delete"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.closest('.goal-card').dataset.id;
      const goal = loadGoals().find((g) => g.id === id);
      openConfirmModal(`Delete "${goal ? goal.name : 'this goal'}"? This can't be undone.`, () => {
        deleteGoal(id);
        showToast('Savings goal deleted.');
        document.dispatchEvent(new CustomEvent('pw:data-changed'));
      });
    });
  });
  document.querySelectorAll('.goal-card [data-action="add-money"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.closest('.goal-card').dataset.id;
      openGoalAddModal(id);
    });
  });
}

window.PW_PAGE_INIT = function () {
  document.getElementById('new-goal-btn').addEventListener('click', () => openGoalModal());
  renderGoals();
};

window.PW_PAGE_REFRESH = renderGoals;
