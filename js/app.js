/* ============================================================
  TaraBudget · app.js
   Shell: navigation, modals, toasts, theme + currency, quick actions.
   Runs on every page. Calls window.PW_PAGE_INIT() when ready.
   ============================================================ */

const EXPENSE_CATEGORIES = [
  { name: 'Food', icon: 'utensils-crossed', color: '#E2604F' },
  { name: 'Transportation', icon: 'car-front', color: '#3E8E7E' },
  { name: 'Bills', icon: 'receipt', color: '#C97A2B' },
  { name: 'Shopping', icon: 'shopping-bag', color: '#8A6FD4' },
  { name: 'Entertainment', icon: 'clapperboard', color: '#D5488A' },
  { name: 'Education', icon: 'graduation-cap', color: '#3E7CB1' },
  { name: 'Health', icon: 'heart-pulse', color: '#4E9A6A' },
  { name: 'Rent', icon: 'home', color: '#B15A3E' },
  { name: 'Subscriptions', icon: 'repeat', color: '#7A6FD4' },
  { name: 'Family', icon: 'users', color: '#D48A3E' },
  { name: 'Other', icon: 'shapes', color: '#6B7A80' }
];

const INCOME_CATEGORIES = [
  { name: 'Salary', icon: 'briefcase', color: '#1FA97E' },
  { name: 'Freelance', icon: 'laptop', color: '#2E9E8F' },
  { name: 'Business', icon: 'store', color: '#3E8E7E' },
  { name: 'Allowance', icon: 'wallet', color: '#5AAE8F' },
  { name: 'Investments', icon: 'trending-up', color: '#1F8E63' },
  { name: 'Gifts', icon: 'gift', color: '#4CAF87' },
  { name: 'Other', icon: 'shapes', color: '#6B7A80' }
];

const PAYMENT_METHODS = ['Cash', 'GCash', 'Maya', 'Bank', 'Credit Card', 'Debit Card', 'Other'];

const CURRENCIES = {
  PHP: { symbol: '₱', locale: 'en-PH' },
  USD: { symbol: '$', locale: 'en-US' },
  EUR: { symbol: '€', locale: 'de-DE' },
  GBP: { symbol: '£', locale: 'en-GB' },
  JPY: { symbol: '¥', locale: 'ja-JP' },
  SGD: { symbol: 'S$', locale: 'en-SG' }
};

const GOAL_ICONS = ['laptop', 'shield', 'palmtree', 'smartphone', 'graduation-cap', 'car-front', 'sparkles', 'piggy-bank'];

const PW = (window.PW = window.PW || {});
PW.settings = null;

function findCategoryMeta(name, type) {
  const list = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  return list.find((c) => c.name === name) || { name, icon: 'circle-dollar-sign', color: '#6B7A80' };
}

function formatCurrency(amount, currencyCode) {
  const code = currencyCode || (PW.settings && PW.settings.currency) || 'PHP';
  const meta = CURRENCIES[code] || CURRENCIES.PHP;
  const num = Number(amount) || 0;
  const formatted = new Intl.NumberFormat(meta.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(num));
  const sign = num < 0 ? '-' : '';
  return `${sign}${meta.symbol}${formatted}`;
}

function formatDate(isoString, style = 'medium') {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const today = new Date();
  const isToday = d.toDateString() === today.toDateString();
  const yest = new Date(today);
  yest.setDate(yest.getDate() - 1);
  const isYesterday = d.toDateString() === yest.toDateString();
  if (style === 'relative') {
    if (isToday) return 'Today';
    if (isYesterday) return 'Yesterday';
  }
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: style === 'full' ? 'numeric' : undefined });
}

function refreshIcons() {
  if (window.lucide) window.lucide.createIcons();
}

/* ---------------- Toasts ---------------- */

function showToast(message, type = 'success') {
  let root = document.getElementById('toast-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'toast-root';
    root.className = 'toast-root';
    root.setAttribute('aria-live', 'polite');
    document.body.appendChild(root);
  }
  const icons = { success: 'check-circle-2', error: 'alert-circle', info: 'info' };
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.innerHTML = `<i data-lucide="${icons[type] || 'info'}"></i><span>${message}</span>`;
  root.appendChild(toast);
  refreshIcons();
  requestAnimationFrame(() => toast.classList.add('is-visible'));
  setTimeout(() => {
    toast.classList.remove('is-visible');
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}
PW.toast = showToast;

/* ---------------- Theme ---------------- */

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const toggle = document.getElementById('theme-toggle');
  if (toggle) toggle.checked = theme === 'dark';
  document.dispatchEvent(new CustomEvent('pw:theme-changed', { detail: { theme } }));
}

function toggleTheme() {
  const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  updateSettings({ theme: next });
  PW.settings = loadSettings();
  applyTheme(next);
}
PW.toggleTheme = toggleTheme;

/* ---------------- Navigation shell ---------------- */

const NAV_ITEMS = [
  { page: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard', href: 'dashboard.html' },
  { page: 'transactions', label: 'Transactions', icon: 'arrow-left-right', href: 'transactions.html' },
  { page: 'budgets', label: 'Budgets', icon: 'pie-chart', href: 'budgets.html' },
  { page: 'goals', label: 'Savings Goals', icon: 'target', href: 'goals.html' },
  { page: 'reports', label: 'Reports', icon: 'bar-chart-3', href: 'reports.html' },
  { page: 'settings', label: 'Settings', icon: 'settings', href: 'settings.html' }
];

const MOBILE_NAV_ITEMS = [
  { page: 'dashboard', label: 'Home', icon: 'layout-dashboard', href: 'dashboard.html' },
  { page: 'transactions', label: 'Transactions', icon: 'arrow-left-right', href: 'transactions.html' },
  { page: 'budgets', label: 'Budgets', icon: 'pie-chart', href: 'budgets.html' },
  { page: 'goals', label: 'Goals', icon: 'target', href: 'goals.html' },
  { page: 'settings', label: 'More', icon: 'circle-ellipsis', href: 'settings.html' }
];

function renderShell() {
  const currentPage = document.body.getAttribute('data-page');

  const sidebarRoot = document.getElementById('sidebar-root');
  if (sidebarRoot) {
    sidebarRoot.innerHTML = `
      <aside class="sidebar">
        <a class="sidebar__brand" href="dashboard.html">
          <span class="sidebar__brand-mark"><i data-lucide="wallet"></i></span>
          <span class="sidebar__brand-text">
            <strong>TaraBudget</strong>
            <small>Know your money.</small>
          </span>
        </a>
        <nav class="sidebar__nav" aria-label="Main navigation">
          ${NAV_ITEMS.map((item) => `
            <a href="${item.href}" class="sidebar__link ${item.page === currentPage ? 'is-active' : ''}" ${item.page === currentPage ? 'aria-current="page"' : ''}>
              <i data-lucide="${item.icon}"></i>
              <span>${item.label}</span>
            </a>`).join('')}
        </nav>
        <button class="sidebar__quick-add" id="sidebar-quick-add" type="button">
          <i data-lucide="plus"></i> Add transaction
        </button>
        <div class="sidebar__footer">
          <div class="theme-switch">
            <i data-lucide="sun"></i>
            <label class="switch">
              <input type="checkbox" id="theme-toggle" aria-label="Toggle dark mode">
              <span class="switch__track"><span class="switch__thumb"></span></span>
            </label>
            <i data-lucide="moon"></i>
          </div>
        </div>
      </aside>`;
  }

  const topbarRoot = document.getElementById('topbar-root');
  if (topbarRoot) {
    const pageTitles = { dashboard: 'Dashboard', transactions: 'Transactions', budgets: 'Budgets', goals: 'Savings Goals', reports: 'Reports', settings: 'Settings' };
    topbarRoot.innerHTML = `
      <header class="topbar">
        <div class="topbar__title">
          <span class="topbar__mobile-brand"><i data-lucide="wallet"></i> TaraBudget</span>
          <h1 class="topbar__page-name">${pageTitles[currentPage] || ''}</h1>
        </div>
        <div class="topbar__actions">
          <button class="icon-btn" id="topbar-theme-toggle" type="button" aria-label="Toggle dark mode">
            <i data-lucide="moon"></i>
          </button>
          <div class="topbar__profile">
            <span class="avatar" id="topbar-avatar">MA</span>
          </div>
        </div>
      </header>`;
  }

  const bottomNavRoot = document.getElementById('bottomnav-root');
  if (bottomNavRoot) {
    bottomNavRoot.innerHTML = `
      <nav class="bottom-nav" aria-label="Mobile navigation">
        ${MOBILE_NAV_ITEMS.map((item) => `
          <a href="${item.href}" class="bottom-nav__link ${item.page === currentPage ? 'is-active' : ''}" ${item.page === currentPage ? 'aria-current="page"' : ''}>
            <i data-lucide="${item.icon}"></i>
            <span>${item.label}</span>
          </a>`).join('')}
      </nav>
      <button class="fab" id="fab-add" type="button" aria-label="Add income or expense">
        <i data-lucide="plus"></i>
      </button>`;
  }

  refreshIcons();
}

/* ---------------- Modal engine ---------------- */

function openModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.classList.add('is-open');
  document.body.classList.add('no-scroll');
  const focusable = modal.querySelector('input, select, textarea, button');
  if (focusable) setTimeout(() => focusable.focus(), 50);
}

function closeModal(modalEl) {
  if (!modalEl) return;
  modalEl.classList.remove('is-open');
  document.body.classList.remove('no-scroll');
}
PW.openModal = openModal;
PW.closeModal = closeModal;

function buildCategoryOptions(categories) {
  return categories.map((c) => `<option value="${c.name}">${c.name}</option>`).join('');
}

function renderModalsRoot() {
  const root = document.getElementById('modals-root');
  if (!root) return;

  root.innerHTML = `
  <!-- Add / Edit Transaction Modal -->
  <div class="modal-overlay" id="modal-transaction" role="dialog" aria-modal="true" aria-labelledby="txn-modal-title">
    <div class="modal">
      <div class="modal__header">
        <h2 id="txn-modal-title">Add Income</h2>
        <button class="icon-btn" type="button" data-close-modal aria-label="Close dialog"><i data-lucide="x"></i></button>
      </div>
      <div class="modal__tabs" role="tablist">
        <button type="button" class="modal__tab is-active" data-txn-type="income" role="tab">Income</button>
        <button type="button" class="modal__tab" data-txn-type="expense" role="tab">Expense</button>
      </div>
      <form id="form-transaction" novalidate>
        <input type="hidden" id="txn-id" value="">
        <input type="hidden" id="txn-type" value="income">
        <div class="field">
          <label for="txn-amount">Amount</label>
          <div class="amount-input">
            <span id="txn-currency-symbol">₱</span>
            <input type="number" id="txn-amount" placeholder="0.00" min="0" step="0.01" required inputmode="decimal">
          </div>
          <p class="field__error" id="txn-amount-error"></p>
        </div>
        <div class="field">
          <label for="txn-name" id="txn-name-label">Source</label>
          <input type="text" id="txn-name" placeholder="What did you spend on?" required maxlength="60">
          <p class="field__error" id="txn-name-error"></p>
        </div>
        <div class="field-row">
          <div class="field">
            <label for="txn-category">Category</label>
            <select id="txn-category"></select>
          </div>
          <div class="field">
            <label for="txn-date">Date</label>
            <input type="date" id="txn-date" required>
          </div>
        </div>
        <div class="field" id="txn-payment-field">
          <label for="txn-payment">Payment Method</label>
          <select id="txn-payment">${PAYMENT_METHODS.map((m) => `<option value="${m}">${m}</option>`).join('')}</select>
        </div>
        <div class="field">
          <label for="txn-description">Description <span class="field__optional">(optional)</span></label>
          <textarea id="txn-description" rows="2" placeholder="Add a short note"></textarea>
        </div>
        <div class="field field--inline">
          <label class="checkbox">
            <input type="checkbox" id="txn-recurring">
            <span>This is a recurring transaction</span>
          </label>
        </div>
        <div class="modal__actions">
          <button type="button" class="btn btn--ghost" data-close-modal>Cancel</button>
          <button type="submit" class="btn btn--primary" id="txn-submit-btn">Add Income</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Add / Edit Budget Modal -->
  <div class="modal-overlay" id="modal-budget" role="dialog" aria-modal="true" aria-labelledby="budget-modal-title">
    <div class="modal">
      <div class="modal__header">
        <h2 id="budget-modal-title">Create Budget</h2>
        <button class="icon-btn" type="button" data-close-modal aria-label="Close dialog"><i data-lucide="x"></i></button>
      </div>
      <form id="form-budget" novalidate>
        <input type="hidden" id="budget-id" value="">
        <div class="field">
          <label for="budget-category">Category</label>
          <select id="budget-category"></select>
        </div>
        <div class="field">
          <label for="budget-amount">Monthly Budget</label>
          <div class="amount-input">
            <span id="budget-currency-symbol">₱</span>
            <input type="number" id="budget-amount" placeholder="0.00" min="0" step="0.01" required inputmode="decimal">
          </div>
          <p class="field__error" id="budget-amount-error"></p>
        </div>
        <div class="modal__actions">
          <button type="button" class="btn btn--ghost" data-close-modal>Cancel</button>
          <button type="submit" class="btn btn--primary" id="budget-submit-btn">Create Budget</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Add / Edit Goal Modal -->
  <div class="modal-overlay" id="modal-goal" role="dialog" aria-modal="true" aria-labelledby="goal-modal-title">
    <div class="modal">
      <div class="modal__header">
        <h2 id="goal-modal-title">Add Savings Goal</h2>
        <button class="icon-btn" type="button" data-close-modal aria-label="Close dialog"><i data-lucide="x"></i></button>
      </div>
      <form id="form-goal" novalidate>
        <input type="hidden" id="goal-id" value="">
        <div class="field">
          <label for="goal-name">Goal Name</label>
          <input type="text" id="goal-name" placeholder="e.g. New Laptop" required maxlength="40">
        </div>
        <div class="field">
          <label for="goal-icon">Icon</label>
          <select id="goal-icon">${GOAL_ICONS.map((i) => `<option value="${i}">${i.replace(/-/g, ' ')}</option>`).join('')}</select>
        </div>
        <div class="field-row">
          <div class="field">
            <label for="goal-target">Target Amount</label>
            <div class="amount-input">
              <span id="goal-currency-symbol">₱</span>
              <input type="number" id="goal-target" placeholder="0.00" min="0" step="0.01" required inputmode="decimal">
            </div>
          </div>
          <div class="field">
            <label for="goal-saved">Already Saved</label>
            <div class="amount-input">
              <span>₱</span>
              <input type="number" id="goal-saved" placeholder="0.00" min="0" step="0.01" inputmode="decimal">
            </div>
          </div>
        </div>
        <div class="field">
          <label for="goal-date">Target Date</label>
          <input type="date" id="goal-date">
        </div>
        <div class="modal__actions">
          <button type="button" class="btn btn--ghost" data-close-modal>Cancel</button>
          <button type="submit" class="btn btn--primary" id="goal-submit-btn">Add Goal</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Add Money to Goal Modal -->
  <div class="modal-overlay" id="modal-goal-add" role="dialog" aria-modal="true" aria-labelledby="goal-add-title">
    <div class="modal modal--sm">
      <div class="modal__header">
        <h2 id="goal-add-title">Add Money</h2>
        <button class="icon-btn" type="button" data-close-modal aria-label="Close dialog"><i data-lucide="x"></i></button>
      </div>
      <form id="form-goal-add" novalidate>
        <input type="hidden" id="goal-add-id" value="">
        <div class="field">
          <label for="goal-add-amount">Amount to add</label>
          <div class="amount-input">
            <span>₱</span>
            <input type="number" id="goal-add-amount" placeholder="0.00" min="0.01" step="0.01" required inputmode="decimal">
          </div>
        </div>
        <div class="modal__actions">
          <button type="button" class="btn btn--ghost" data-close-modal>Cancel</button>
          <button type="submit" class="btn btn--primary">Add to Goal</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Confirm Delete Modal -->
  <div class="modal-overlay" id="modal-confirm" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
    <div class="modal modal--sm">
      <div class="modal__header">
        <h2 id="confirm-title">Are you sure?</h2>
        <button class="icon-btn" type="button" data-close-modal aria-label="Close dialog"><i data-lucide="x"></i></button>
      </div>
      <p class="modal__message" id="confirm-message">This action can't be undone.</p>
      <div class="modal__actions">
        <button type="button" class="btn btn--ghost" data-close-modal>Cancel</button>
        <button type="button" class="btn btn--danger" id="confirm-action-btn">Delete</button>
      </div>
    </div>
  </div>`;

  document.getElementById('txn-category').innerHTML = buildCategoryOptions(INCOME_CATEGORIES);
  document.getElementById('budget-category').innerHTML = buildCategoryOptions(EXPENSE_CATEGORIES);

  wireModalEvents();
  refreshIcons();
}

function wireModalEvents() {
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.closest('.modal-overlay')));
  });
  document.querySelectorAll('.modal-overlay').forEach((overlay) => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal(overlay);
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay.is-open').forEach((m) => closeModal(m));
    }
  });

  /* Transaction type tabs */
  document.querySelectorAll('.modal__tab').forEach((tab) => {
    tab.addEventListener('click', () => setTransactionModalType(tab.dataset.txnType));
  });

  document.getElementById('form-transaction').addEventListener('submit', handleTransactionSubmit);
  document.getElementById('form-budget').addEventListener('submit', handleBudgetSubmit);
  document.getElementById('form-goal').addEventListener('submit', handleGoalSubmit);
  document.getElementById('form-goal-add').addEventListener('submit', handleGoalAddSubmit);

  document.getElementById('sidebar-quick-add')?.addEventListener('click', () => openAddTransactionModal('expense'));
  document.getElementById('fab-add')?.addEventListener('click', () => openAddTransactionModal('expense'));
}

function setTransactionModalType(type) {
  document.getElementById('txn-type').value = type;
  document.querySelectorAll('.modal__tab').forEach((t) => t.classList.toggle('is-active', t.dataset.txnType === type));
  const nameLabel = document.getElementById('txn-name-label');
  const nameInput = document.getElementById('txn-name');
  const categorySelect = document.getElementById('txn-category');
  const paymentField = document.getElementById('txn-payment-field');
  const submitBtn = document.getElementById('txn-submit-btn');
  const isEdit = !!document.getElementById('txn-id').value;
  const title = document.getElementById('txn-modal-title');

  if (type === 'income') {
    nameLabel.textContent = 'Source';
    nameInput.placeholder = 'Where did the money come from?';
    categorySelect.innerHTML = buildCategoryOptions(INCOME_CATEGORIES);
    paymentField.style.display = '';
    submitBtn.textContent = isEdit ? 'Save Changes' : 'Add Income';
    title.textContent = isEdit ? 'Edit Income' : 'Add Income';
  } else {
    nameLabel.textContent = 'Expense Name';
    nameInput.placeholder = 'What did you spend on?';
    categorySelect.innerHTML = buildCategoryOptions(EXPENSE_CATEGORIES);
    paymentField.style.display = '';
    submitBtn.textContent = isEdit ? 'Save Changes' : 'Add Expense';
    title.textContent = isEdit ? 'Edit Expense' : 'Add Expense';
  }
}

function openAddTransactionModal(type = 'expense', editRecord = null) {
  const form = document.getElementById('form-transaction');
  form.reset();
  document.getElementById('txn-id').value = editRecord ? editRecord.id : '';
  document.getElementById('txn-currency-symbol').textContent = CURRENCIES[PW.settings.currency].symbol;
  setTransactionModalType(editRecord ? editRecord.type : type);

  if (editRecord) {
    document.getElementById('txn-amount').value = editRecord.amount;
    document.getElementById('txn-name').value = editRecord.name;
    document.getElementById('txn-category').value = editRecord.category;
    document.getElementById('txn-date').value = editRecord.date.slice(0, 10);
    document.getElementById('txn-payment').value = editRecord.paymentMethod || 'Cash';
    document.getElementById('txn-description').value = editRecord.description || '';
    document.getElementById('txn-recurring').checked = !!editRecord.recurring;
  } else {
    document.getElementById('txn-date').value = new Date().toISOString().slice(0, 10);
  }
  openModal('modal-transaction');
}
PW.openAddTransactionModal = openAddTransactionModal;

function handleTransactionSubmit(e) {
  e.preventDefault();
  const amountInput = document.getElementById('txn-amount');
  const nameInput = document.getElementById('txn-name');
  let valid = true;

  document.getElementById('txn-amount-error').textContent = '';
  document.getElementById('txn-name-error').textContent = '';

  if (!amountInput.value || Number(amountInput.value) <= 0) {
    document.getElementById('txn-amount-error').textContent = 'Enter an amount greater than zero.';
    valid = false;
  }
  if (!nameInput.value.trim()) {
    document.getElementById('txn-name-error').textContent = 'This field cannot be empty.';
    valid = false;
  }
  if (!valid) return;

  const id = document.getElementById('txn-id').value;
  const payload = {
    type: document.getElementById('txn-type').value,
    amount: Number(amountInput.value),
    name: nameInput.value.trim(),
    category: document.getElementById('txn-category').value,
    date: new Date(document.getElementById('txn-date').value).toISOString(),
    paymentMethod: document.getElementById('txn-payment').value,
    description: document.getElementById('txn-description').value.trim(),
    recurring: document.getElementById('txn-recurring').checked
  };

  if (id) {
    updateTransaction(id, payload);
    showToast(`${payload.type === 'income' ? 'Income' : 'Expense'} updated.`);
  } else {
    addTransaction(payload);
    showToast(`${payload.type === 'income' ? 'Income' : 'Expense'} added successfully.`);
  }

  closeModal(document.getElementById('modal-transaction'));
  document.dispatchEvent(new CustomEvent('pw:data-changed'));
}

function openBudgetModal(editRecord = null) {
  const form = document.getElementById('form-budget');
  form.reset();
  document.getElementById('budget-id').value = editRecord ? editRecord.id : '';
  document.getElementById('budget-currency-symbol').textContent = CURRENCIES[PW.settings.currency].symbol;
  document.getElementById('budget-modal-title').textContent = editRecord ? 'Edit Budget' : 'Create Budget';
  document.getElementById('budget-submit-btn').textContent = editRecord ? 'Save Changes' : 'Create Budget';

  const existingBudgets = loadBudgets().filter((b) => !editRecord || b.id !== editRecord.id);
  const usedCategories = new Set(existingBudgets.map((b) => b.category));
  const available = EXPENSE_CATEGORIES.filter((c) => !usedCategories.has(c.name) || (editRecord && editRecord.category === c.name));
  document.getElementById('budget-category').innerHTML = buildCategoryOptions(available.length ? available : EXPENSE_CATEGORIES);

  if (editRecord) {
    document.getElementById('budget-category').value = editRecord.category;
    document.getElementById('budget-amount').value = editRecord.amount;
  }
  openModal('modal-budget');
}
PW.openBudgetModal = openBudgetModal;

function handleBudgetSubmit(e) {
  e.preventDefault();
  const amountInput = document.getElementById('budget-amount');
  document.getElementById('budget-amount-error').textContent = '';
  if (!amountInput.value || Number(amountInput.value) <= 0) {
    document.getElementById('budget-amount-error').textContent = 'Enter an amount greater than zero.';
    return;
  }
  const id = document.getElementById('budget-id').value;
  const payload = { category: document.getElementById('budget-category').value, amount: Number(amountInput.value) };

  if (id) {
    updateBudget(id, payload);
    showToast('Budget updated.');
  } else {
    addBudget(payload);
    showToast('Budget created.');
  }
  closeModal(document.getElementById('modal-budget'));
  document.dispatchEvent(new CustomEvent('pw:data-changed'));
}

function openGoalModal(editRecord = null) {
  const form = document.getElementById('form-goal');
  form.reset();
  document.getElementById('goal-id').value = editRecord ? editRecord.id : '';
  document.getElementById('goal-currency-symbol').textContent = CURRENCIES[PW.settings.currency].symbol;
  document.getElementById('goal-modal-title').textContent = editRecord ? 'Edit Savings Goal' : 'Add Savings Goal';
  document.getElementById('goal-submit-btn').textContent = editRecord ? 'Save Changes' : 'Add Goal';

  if (editRecord) {
    document.getElementById('goal-name').value = editRecord.name;
    document.getElementById('goal-icon').value = editRecord.icon || 'sparkles';
    document.getElementById('goal-target').value = editRecord.target;
    document.getElementById('goal-saved').value = editRecord.saved || 0;
    document.getElementById('goal-date').value = editRecord.targetDate || '';
  }
  openModal('modal-goal');
}
PW.openGoalModal = openGoalModal;

function handleGoalSubmit(e) {
  e.preventDefault();
  const targetInput = document.getElementById('goal-target');
  if (!targetInput.value || Number(targetInput.value) <= 0) {
    showToast('Enter a target amount greater than zero.', 'error');
    return;
  }
  const id = document.getElementById('goal-id').value;
  const payload = {
    name: document.getElementById('goal-name').value.trim(),
    icon: document.getElementById('goal-icon').value,
    target: Number(targetInput.value),
    saved: Number(document.getElementById('goal-saved').value) || 0,
    targetDate: document.getElementById('goal-date').value
  };
  if (id) {
    updateGoal(id, payload);
    showToast('Savings goal updated.');
  } else {
    addGoal(payload);
    showToast('Savings goal created.');
  }
  closeModal(document.getElementById('modal-goal'));
  document.dispatchEvent(new CustomEvent('pw:data-changed'));
}

function openGoalAddModal(goalId) {
  document.getElementById('form-goal-add').reset();
  document.getElementById('goal-add-id').value = goalId;
  openModal('modal-goal-add');
}
PW.openGoalAddModal = openGoalAddModal;

function handleGoalAddSubmit(e) {
  e.preventDefault();
  const amountInput = document.getElementById('goal-add-amount');
  const id = document.getElementById('goal-add-id').value;
  if (!amountInput.value || Number(amountInput.value) <= 0) return;
  addToGoalAmount(id, Number(amountInput.value));
  showToast('Savings goal updated.');
  closeModal(document.getElementById('modal-goal-add'));
  document.dispatchEvent(new CustomEvent('pw:data-changed'));
}

function openConfirmModal(message, onConfirm) {
  document.getElementById('confirm-message').textContent = message;
  const btn = document.getElementById('confirm-action-btn');
  const clone = btn.cloneNode(true);
  btn.parentNode.replaceChild(clone, btn);
  clone.addEventListener('click', () => {
    onConfirm();
    closeModal(document.getElementById('modal-confirm'));
  });
  openModal('modal-confirm');
}
PW.openConfirmModal = openConfirmModal;

/* ---------------- Quick action buttons (dashboard) ---------------- */

function wireQuickActions() {
  document.querySelectorAll('[data-quick-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.quickAction;
      if (action === 'add-income') openAddTransactionModal('income');
      if (action === 'add-expense') openAddTransactionModal('expense');
      if (action === 'create-budget') openBudgetModal();
      if (action === 'add-goal') openGoalModal();
    });
  });
}

/* ---------------- Insights ---------------- */

function generateInsights() {
  const txns = loadTransactions();
  const insights = [];
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  const thisMonth = txns.filter((t) => new Date(t.date) >= startOfMonth);
  const lastMonth = txns.filter((t) => new Date(t.date) >= startOfLastMonth && new Date(t.date) < startOfMonth);

  const sum = (list, type) => list.filter((t) => t.type === type).reduce((s, t) => s + t.amount, 0);

  const thisExpense = sum(thisMonth, 'expense');
  const lastExpense = sum(lastMonth, 'expense');
  const thisIncome = sum(thisMonth, 'income');

  if (lastExpense > 0) {
    const diffPct = Math.round(((thisExpense - lastExpense) / lastExpense) * 100);
    if (diffPct < 0) insights.push(`You're doing great! You spent ${Math.abs(diffPct)}% less this month compared with last month.`);
    else if (diffPct > 0) insights.push(`You spent ${diffPct}% more this month compared with last month. Small tweaks can help you get back on track.`);
  }

  const byCategory = {};
  thisMonth.filter((t) => t.type === 'expense').forEach((t) => { byCategory[t.category] = (byCategory[t.category] || 0) + t.amount; });
  const topCategory = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0];
  if (topCategory) insights.push(`Your biggest expense this month is ${topCategory[0]}, at ${formatCurrency(topCategory[1])}.`);

  const lastByCategory = {};
  lastMonth.filter((t) => t.type === 'expense').forEach((t) => { lastByCategory[t.category] = (lastByCategory[t.category] || 0) + t.amount; });
  Object.entries(byCategory).forEach(([cat, amt]) => {
    const prev = lastByCategory[cat];
    if (prev && prev > 0) {
      const diff = Math.round(((amt - prev) / prev) * 100);
      if (diff <= -15) insights.push(`You spent ${formatCurrency(prev - amt)} less on ${cat} than last month. Nice work.`);
      else if (diff >= 15) insights.push(`${cat} spending increased by ${diff}% this month.`);
    }
  });

  if (thisIncome > 0) {
    const savingsRate = Math.round(((thisIncome - thisExpense) / thisIncome) * 100);
    if (savingsRate > 0) insights.push(`You're currently saving ${savingsRate}% of your income this month. Keep it up!`);
  }

  if (!insights.length) insights.push('Add a few transactions to start seeing personalized insights here.');
  return insights.slice(0, 4);
}
PW.generateInsights = generateInsights;

/* ---------------- Init ---------------- */

function initApp() {
  initSampleData();
  PW.settings = loadSettings();
  applyTheme(PW.settings.theme);
  renderShell();
  renderModalsRoot();
  wireQuickActions();

  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) themeToggle.addEventListener('change', toggleTheme);
  document.getElementById('topbar-theme-toggle')?.addEventListener('click', toggleTheme);

  const avatarInitials = (PW.settings.name || 'TaraBudget User')
    .split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  const avatarEl = document.getElementById('topbar-avatar');
  if (avatarEl) avatarEl.textContent = avatarInitials || 'PW';

  document.addEventListener('pw:data-changed', () => {
    if (typeof window.PW_PAGE_REFRESH === 'function') window.PW_PAGE_REFRESH();
  });

  if (typeof window.PW_PAGE_INIT === 'function') window.PW_PAGE_INIT();

  refreshIcons();
}

document.addEventListener('DOMContentLoaded', initApp);
