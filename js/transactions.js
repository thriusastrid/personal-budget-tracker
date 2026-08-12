/* ============================================================
  TaraBudget · transactions.js
   ============================================================ */

const TXN_PAGE_SIZE = 8;
let txnCurrentPage = 1;

function populateCategoryFilter() {
  const select = document.getElementById('filter-category');
  const all = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES].map((c) => c.name);
  const unique = [...new Set(all)];
  select.innerHTML = '<option value="all">All Categories</option>' + unique.map((c) => `<option value="${c}">${c}</option>`).join('');
}

function isWithinDateFilter(dateStr, filter) {
  const d = new Date(dateStr);
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (filter === 'today') return d >= startOfDay;
  if (filter === 'week') {
    const start = new Date(startOfDay);
    start.setDate(start.getDate() - start.getDay());
    return d >= start;
  }
  if (filter === 'month') return d >= new Date(now.getFullYear(), now.getMonth(), 1);
  if (filter === 'lastmonth') {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 1);
    return d >= start && d < end;
  }
  if (filter === 'year') return d >= new Date(now.getFullYear(), 0, 1);
  return true;
}

function getFilteredTransactions() {
  const search = document.getElementById('txn-search').value.trim().toLowerCase();
  const type = document.getElementById('filter-type').value;
  const category = document.getElementById('filter-category').value;
  const dateFilter = document.getElementById('filter-date').value;
  const sortBy = document.getElementById('sort-by').value;

  let list = loadTransactions();

  if (search) list = list.filter((t) => t.name.toLowerCase().includes(search) || (t.description || '').toLowerCase().includes(search));
  if (type !== 'all') list = list.filter((t) => t.type === type);
  if (category !== 'all') list = list.filter((t) => t.category === category);
  if (dateFilter !== 'all') list = list.filter((t) => isWithinDateFilter(t.date, dateFilter));

  list = list.slice().sort((a, b) => {
    if (sortBy === 'date-desc') return new Date(b.date) - new Date(a.date);
    if (sortBy === 'date-asc') return new Date(a.date) - new Date(b.date);
    if (sortBy === 'amount-desc') return b.amount - a.amount;
    if (sortBy === 'amount-asc') return a.amount - b.amount;
    if (sortBy === 'name-asc') return a.name.localeCompare(b.name);
    return 0;
  });

  return list;
}

function txnRowMarkup(t, variant) {
  const meta = findCategoryMeta(t.category, t.type);
  if (variant === 'table') {
    return `
    <tr data-id="${t.id}">
      <td><span class="cell-icon" style="background:${meta.color}22; color:${meta.color};"><i data-lucide="${meta.icon}"></i></span></td>
      <td>
        <div class="cell-name">${t.name}</div>
        <div class="text-muted" style="font-size:12px;">${t.description || ''}</div>
      </td>
      <td>${t.category}</td>
      <td>${formatDate(t.date, 'relative')}</td>
      <td>${t.paymentMethod || '—'}</td>
      <td class="cell-amount" style="color:${t.type === 'income' ? 'var(--income)' : 'var(--expense)'}">${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount)}</td>
      <td>
        <div class="cell-actions">
          <button class="icon-btn btn--sm" data-action="edit" data-id="${t.id}" aria-label="Edit transaction"><i data-lucide="pencil"></i></button>
          <button class="icon-btn btn--sm" data-action="delete" data-id="${t.id}" aria-label="Delete transaction"><i data-lucide="trash-2"></i></button>
        </div>
      </td>
    </tr>`;
  }
  return `
  <div class="txn-card" data-id="${t.id}">
    <span class="txn-card__icon" style="background:${meta.color}22; color:${meta.color};"><i data-lucide="${meta.icon}"></i></span>
    <div class="txn-card__body">
      <div class="txn-card__name">${t.name}</div>
      <div class="txn-card__meta"><span>${t.category}</span><span>·</span><span>${formatDate(t.date, 'relative')}</span></div>
    </div>
    <div class="txn-card__right">
      <div class="txn-card__amount" style="color:${t.type === 'income' ? 'var(--income)' : 'var(--expense)'}">${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount)}</div>
      <div class="txn-card__actions">
        <button class="icon-btn btn--sm" data-action="edit" data-id="${t.id}" aria-label="Edit transaction"><i data-lucide="pencil"></i></button>
        <button class="icon-btn btn--sm" data-action="delete" data-id="${t.id}" aria-label="Delete transaction"><i data-lucide="trash-2"></i></button>
      </div>
    </div>
  </div>`;
}

function renderTransactionsList() {
  const all = getFilteredTransactions();
  const totalPages = Math.max(1, Math.ceil(all.length / TXN_PAGE_SIZE));
  txnCurrentPage = Math.min(txnCurrentPage, totalPages);
  const pageItems = all.slice((txnCurrentPage - 1) * TXN_PAGE_SIZE, txnCurrentPage * TXN_PAGE_SIZE);

  const tbody = document.getElementById('txn-table-body');
  const cardsList = document.getElementById('txn-cards-list');
  const emptyState = document.getElementById('txn-empty-state');
  const pagination = document.getElementById('txn-pagination');

  if (!all.length) {
    tbody.innerHTML = '';
    cardsList.innerHTML = '';
    pagination.innerHTML = '';
    const hasAnyTxns = loadTransactions().length > 0;
    emptyState.innerHTML = `
      <div class="empty-state">
        <div class="empty-state__icon"><i data-lucide="${hasAnyTxns ? 'search-x' : 'receipt'}"></i></div>
        <h3>${hasAnyTxns ? 'No matching transactions' : 'No transactions yet'}</h3>
        <p>${hasAnyTxns ? 'Try adjusting your search or filters.' : "Start tracking your money by adding your first income or expense."}</p>
        ${hasAnyTxns ? '' : '<button class="btn btn--primary" id="empty-add-txn"><i data-lucide="plus"></i> Add Transaction</button>'}
      </div>`;
    refreshIcons();
    document.getElementById('empty-add-txn')?.addEventListener('click', () => openAddTransactionModal('expense'));
    return;
  }

  emptyState.innerHTML = '';
  tbody.innerHTML = pageItems.map((t) => txnRowMarkup(t, 'table')).join('');
  cardsList.innerHTML = pageItems.map((t) => txnRowMarkup(t, 'card')).join('');

  let pagesHtml = `<button data-page="prev" ${txnCurrentPage === 1 ? 'disabled' : ''} aria-label="Previous page"><i data-lucide="chevron-left" style="width:16px;height:16px;"></i></button>`;
  for (let p = 1; p <= totalPages; p++) {
    pagesHtml += `<button data-page="${p}" class="${p === txnCurrentPage ? 'is-active' : ''}">${p}</button>`;
  }
  pagesHtml += `<button data-page="next" ${txnCurrentPage === totalPages ? 'disabled' : ''} aria-label="Next page"><i data-lucide="chevron-right" style="width:16px;height:16px;"></i></button>`;
  pagination.innerHTML = totalPages > 1 ? pagesHtml : '';

  refreshIcons();
  wireRowActions();
  wirePagination(totalPages);
}

function wireRowActions() {
  document.querySelectorAll('[data-action="edit"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const t = loadTransactions().find((x) => x.id === btn.dataset.id);
      if (t) openAddTransactionModal(t.type, t);
    });
  });
  document.querySelectorAll('[data-action="delete"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openConfirmModal('This transaction will be permanently deleted.', () => {
        deleteTransaction(btn.dataset.id);
        showToast('Transaction deleted.');
        document.dispatchEvent(new CustomEvent('pw:data-changed'));
      });
    });
  });
}

function wirePagination(totalPages) {
  document.querySelectorAll('#txn-pagination button').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.page === 'prev') txnCurrentPage = Math.max(1, txnCurrentPage - 1);
      else if (btn.dataset.page === 'next') txnCurrentPage = Math.min(totalPages, txnCurrentPage + 1);
      else txnCurrentPage = Number(btn.dataset.page);
      renderTransactionsList();
      document.querySelector('.page-content').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
}

function wireToolbar() {
  ['txn-search', 'filter-type', 'filter-category', 'filter-date', 'sort-by'].forEach((id) => {
    const el = document.getElementById(id);
    const evt = id === 'txn-search' ? 'input' : 'change';
    el.addEventListener(evt, () => { txnCurrentPage = 1; renderTransactionsList(); });
  });
}

window.PW_PAGE_INIT = function () {
  populateCategoryFilter();
  wireToolbar();
  renderTransactionsList();
};

window.PW_PAGE_REFRESH = renderTransactionsList;
