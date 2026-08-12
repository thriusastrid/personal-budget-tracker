/* ============================================================
  TaraBudget · storage.js
   Every read/write to localStorage goes through this file.
   ============================================================ */

const STORAGE_KEYS = {
  TRANSACTIONS: 'pw_transactions',
  BUDGETS: 'pw_budgets',
  GOALS: 'pw_goals',
  SETTINGS: 'pw_settings',
  SEEDED: 'pw_seeded'
};

const DEFAULT_SETTINGS = {
  name: 'Marc Albrie Casa',
  email: 'casamacky@gmail.com',
  avatar: '',
  currency: 'PHP',
  theme: 'light',
  dateFormat: 'MMM D, YYYY',
  firstDayOfWeek: 'Sunday',
  notifications: {
    budgetAlerts: true,
    spendingAlerts: true,
    savingsReminders: true
  }
};

function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    console.error(`TaraBudget: failed to parse ${key}`, err);
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.error(`TaraBudget: failed to save ${key}`, err);
    return false;
  }
}

/* ---------------- Transactions ---------------- */

function loadTransactions() {
  return readJSON(STORAGE_KEYS.TRANSACTIONS, []);
}

function saveTransactions(list) {
  return writeJSON(STORAGE_KEYS.TRANSACTIONS, list);
}

function addTransaction(tx) {
  const list = loadTransactions();
  const record = { id: uid('txn'), createdAt: new Date().toISOString(), ...tx };
  list.unshift(record);
  saveTransactions(list);
  return record;
}

function updateTransaction(id, patch) {
  const list = loadTransactions();
  const idx = list.findIndex((t) => t.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...patch };
  saveTransactions(list);
  return list[idx];
}

function deleteTransaction(id) {
  const list = loadTransactions().filter((t) => t.id !== id);
  saveTransactions(list);
}

/* ---------------- Budgets ---------------- */

function loadBudgets() {
  return readJSON(STORAGE_KEYS.BUDGETS, []);
}

function saveBudgets(list) {
  return writeJSON(STORAGE_KEYS.BUDGETS, list);
}

function addBudget(budget) {
  const list = loadBudgets();
  const record = { id: uid('bud'), createdAt: new Date().toISOString(), ...budget };
  list.push(record);
  saveBudgets(list);
  return record;
}

function updateBudget(id, patch) {
  const list = loadBudgets();
  const idx = list.findIndex((b) => b.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...patch };
  saveBudgets(list);
  return list[idx];
}

function deleteBudget(id) {
  const list = loadBudgets().filter((b) => b.id !== id);
  saveBudgets(list);
}

/* ---------------- Savings Goals ---------------- */

function loadGoals() {
  return readJSON(STORAGE_KEYS.GOALS, []);
}

function saveGoals(list) {
  return writeJSON(STORAGE_KEYS.GOALS, list);
}

function addGoal(goal) {
  const list = loadGoals();
  const record = { id: uid('goal'), createdAt: new Date().toISOString(), saved: 0, ...goal };
  list.push(record);
  saveGoals(list);
  return record;
}

function updateGoal(id, patch) {
  const list = loadGoals();
  const idx = list.findIndex((g) => g.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...patch };
  saveGoals(list);
  return list[idx];
}

function deleteGoal(id) {
  const list = loadGoals().filter((g) => g.id !== id);
  saveGoals(list);
}

function addToGoalAmount(id, amount) {
  const list = loadGoals();
  const idx = list.findIndex((g) => g.id === id);
  if (idx === -1) return null;
  list[idx].saved = Math.max(0, (list[idx].saved || 0) + amount);
  saveGoals(list);
  return list[idx];
}

/* ---------------- Settings ---------------- */

function loadSettings() {
  const stored = readJSON(STORAGE_KEYS.SETTINGS, null);
  if (!stored) return { ...DEFAULT_SETTINGS };
  return { ...DEFAULT_SETTINGS, ...stored, notifications: { ...DEFAULT_SETTINGS.notifications, ...(stored.notifications || {}) } };
}

function saveSettings(settings) {
  return writeJSON(STORAGE_KEYS.SETTINGS, settings);
}

function updateSettings(patch) {
  const current = loadSettings();
  const next = { ...current, ...patch };
  if (patch.notifications) {
    next.notifications = { ...current.notifications, ...patch.notifications };
  }
  saveSettings(next);
  return next;
}

/* ---------------- Sample / Demo Data ---------------- */

function buildSampleData() {
  const today = new Date();
  const iso = (d) => d.toISOString();
  const daysAgo = (n) => {
    const d = new Date(today);
    d.setDate(d.getDate() - n);
    return d;
  };

  const transactions = [
    { type: 'income', amount: 30000, name: 'Salary', category: 'Salary', date: iso(daysAgo(11)), description: 'Monthly salary', recurring: true, paymentMethod: 'Bank' },
    { type: 'income', amount: 5000, name: 'Freelance Project', category: 'Freelance', date: iso(daysAgo(8)), description: 'Logo design gig', recurring: false, paymentMethod: 'GCash' },
    { type: 'income', amount: 2000, name: 'Allowance', category: 'Allowance', date: iso(daysAgo(20)), description: 'Monthly allowance', recurring: true, paymentMethod: 'Cash' },
    { type: 'expense', amount: 250, name: "McDonald's", category: 'Food', date: iso(today), description: 'Lunch with friends', recurring: false, paymentMethod: 'Cash' },
    { type: 'expense', amount: 350, name: 'Grab', category: 'Transportation', date: iso(daysAgo(1)), description: 'Ride to work', recurring: false, paymentMethod: 'GCash' },
    { type: 'expense', amount: 4500, name: 'Groceries & Food', category: 'Food', date: iso(daysAgo(3)), description: 'Weekly groceries', recurring: false, paymentMethod: 'Debit Card' },
    { type: 'expense', amount: 2000, name: 'Transport Pass', category: 'Transportation', date: iso(daysAgo(4)), description: 'Monthly commute pass', recurring: true, paymentMethod: 'Maya' },
    { type: 'expense', amount: 3000, name: 'Electricity & Water', category: 'Bills', date: iso(daysAgo(6)), description: 'Utility bills', recurring: true, paymentMethod: 'Bank' },
    { type: 'expense', amount: 1200, name: 'Movie Night', category: 'Entertainment', date: iso(daysAgo(9)), description: 'Cinema with friends', recurring: false, paymentMethod: 'Cash' },
    { type: 'expense', amount: 1500, name: 'New Shoes', category: 'Shopping', date: iso(daysAgo(13)), description: 'Running shoes', recurring: false, paymentMethod: 'Credit Card' },
    { type: 'expense', amount: 899, name: 'Netflix & Spotify', category: 'Subscriptions', date: iso(daysAgo(15)), description: 'Monthly subscriptions', recurring: true, paymentMethod: 'Credit Card' },
    { type: 'expense', amount: 600, name: 'Vitamins', category: 'Health', date: iso(daysAgo(18)), description: 'Monthly supplements', recurring: false, paymentMethod: 'Cash' },
    { type: 'expense', amount: 1800, name: 'Textbooks', category: 'Education', date: iso(daysAgo(22)), description: 'School materials', recurring: false, paymentMethod: 'Bank' },
    { type: 'income', amount: 30000, name: 'Salary', category: 'Salary', date: iso(daysAgo(41)), description: 'Monthly salary', recurring: true, paymentMethod: 'Bank' },
    { type: 'expense', amount: 5200, name: 'Groceries & Food', category: 'Food', date: iso(daysAgo(35)), description: 'Groceries', recurring: false, paymentMethod: 'Debit Card' },
    { type: 'expense', amount: 2200, name: 'Ride Shares', category: 'Transportation', date: iso(daysAgo(33)), description: 'Commute', recurring: false, paymentMethod: 'GCash' },
    { type: 'expense', amount: 3000, name: 'Bills', category: 'Bills', date: iso(daysAgo(30)), description: 'Utilities', recurring: true, paymentMethod: 'Bank' },
    { type: 'expense', amount: 900, name: 'Concert Tickets', category: 'Entertainment', date: iso(daysAgo(28)), description: 'Weekend concert', recurring: false, paymentMethod: 'Credit Card' }
  ].map((t) => ({ id: uid('txn'), createdAt: iso(today), ...t }));

  const budgets = [
    { id: uid('bud'), category: 'Food', amount: 5000, createdAt: iso(today) },
    { id: uid('bud'), category: 'Transportation', amount: 2500, createdAt: iso(today) },
    { id: uid('bud'), category: 'Bills', amount: 3200, createdAt: iso(today) },
    { id: uid('bud'), category: 'Entertainment', amount: 1500, createdAt: iso(today) },
    { id: uid('bud'), category: 'Shopping', amount: 2000, createdAt: iso(today) }
  ];

  const goals = [
    { id: uid('goal'), name: 'New Laptop', icon: 'laptop', target: 40000, saved: 18500, targetDate: '2026-12-31', createdAt: iso(today) },
    { id: uid('goal'), name: 'Emergency Fund', icon: 'shield', target: 50000, saved: 32000, targetDate: '2027-03-31', createdAt: iso(today) },
    { id: uid('goal'), name: 'Beach Vacation', icon: 'palmtree', target: 15000, saved: 6200, targetDate: '2026-11-30', createdAt: iso(today) }
  ];

  return { transactions, budgets, goals };
}

function initSampleData() {
  const seeded = localStorage.getItem(STORAGE_KEYS.SEEDED);
  if (seeded) return;
  saveTransactions([]);
  saveBudgets([]);
  saveGoals([]);
  saveSettings(DEFAULT_SETTINGS);
  localStorage.setItem(STORAGE_KEYS.SEEDED, 'true');
}

function resetDemoData() {
  const { transactions, budgets, goals } = buildSampleData();
  saveTransactions(transactions);
  saveBudgets(budgets);
  saveGoals(goals);
  localStorage.setItem(STORAGE_KEYS.SEEDED, 'true');
}

function clearAllData() {
  Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
}

function exportAllData() {
  return {
    transactions: loadTransactions(),
    budgets: loadBudgets(),
    goals: loadGoals(),
    settings: loadSettings(),
    exportedAt: new Date().toISOString()
  };
}

function importAllData(data) {
  if (!data || typeof data !== 'object') throw new Error('Invalid file');
  if (Array.isArray(data.transactions)) saveTransactions(data.transactions);
  if (Array.isArray(data.budgets)) saveBudgets(data.budgets);
  if (Array.isArray(data.goals)) saveGoals(data.goals);
  if (data.settings) saveSettings({ ...DEFAULT_SETTINGS, ...data.settings });
  localStorage.setItem(STORAGE_KEYS.SEEDED, 'true');
}
