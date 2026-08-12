/* ============================================================
  TaraBudget · settings.js
   ============================================================ */

function populateSettingsForm() {
  const s = loadSettings();
  document.getElementById('settings-name').value = s.name;
  document.getElementById('settings-email').value = s.email;
  document.getElementById('settings-avatar').textContent = (s.name || 'PW').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  document.getElementById('settings-currency').value = s.currency;
  document.getElementById('settings-date-format').value = s.dateFormat;
  document.getElementById('settings-first-day').value = s.firstDayOfWeek;
  document.getElementById('settings-theme-toggle').checked = s.theme === 'dark';
  document.getElementById('notif-budget').checked = s.notifications.budgetAlerts;
  document.getElementById('notif-spending').checked = s.notifications.spendingAlerts;
  document.getElementById('notif-savings').checked = s.notifications.savingsReminders;
}

function wireProfileSave() {
  document.getElementById('save-profile-btn').addEventListener('click', () => {
    const name = document.getElementById('settings-name').value.trim();
    const email = document.getElementById('settings-email').value.trim();
    updateSettings({ name, email });
    PW.settings = loadSettings();
    populateSettingsForm();
    document.getElementById('topbar-avatar') && (document.getElementById('topbar-avatar').textContent = document.getElementById('settings-avatar').textContent);
    showToast('Profile updated.');
  });
}

function wirePreferences() {
  document.getElementById('settings-currency').addEventListener('change', (e) => {
    updateSettings({ currency: e.target.value });
    PW.settings = loadSettings();
    showToast('Currency updated.');
    document.dispatchEvent(new CustomEvent('pw:data-changed'));
  });
  document.getElementById('settings-date-format').addEventListener('change', (e) => {
    updateSettings({ dateFormat: e.target.value });
    showToast('Date format updated.');
  });
  document.getElementById('settings-first-day').addEventListener('change', (e) => {
    updateSettings({ firstDayOfWeek: e.target.value });
    showToast('Preference saved.');
  });
  document.getElementById('settings-theme-toggle').addEventListener('change', () => {
    toggleTheme();
  });
  document.addEventListener('pw:theme-changed', (e) => {
    document.getElementById('settings-theme-toggle').checked = e.detail.theme === 'dark';
  });
}

function wireNotifications() {
  const map = { 'notif-budget': 'budgetAlerts', 'notif-spending': 'spendingAlerts', 'notif-savings': 'savingsReminders' };
  Object.entries(map).forEach(([id, key]) => {
    document.getElementById(id).addEventListener('change', (e) => {
      updateSettings({ notifications: { [key]: e.target.checked } });
      showToast('Notification preference saved.');
    });
  });
}

function wireDataActions() {
  document.getElementById('export-data-btn').addEventListener('click', () => {
    const data = exportAllData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tarabudget-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Data exported.');
  });

  const fileInput = document.getElementById('import-file-input');
  document.getElementById('import-data-btn').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    const file = fileInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        importAllData(data);
        showToast('Data imported successfully.');
        PW.settings = loadSettings();
        populateSettingsForm();
        document.dispatchEvent(new CustomEvent('pw:data-changed'));
      } catch (err) {
        showToast("That file couldn't be read. Please choose a valid TaraBudget export.", 'error');
      }
      fileInput.value = '';
    };
    reader.readAsText(file);
  });

  document.getElementById('reset-demo-btn').addEventListener('click', () => {
    openConfirmModal('This will replace your current transactions, budgets, and goals with fresh demo data. Continue?', () => {
      resetDemoData();
      showToast('Demo data has been reset.');
      document.dispatchEvent(new CustomEvent('pw:data-changed'));
    });
  });

  document.getElementById('clear-data-btn').addEventListener('click', () => {
    openConfirmModal('This will permanently delete all of your TaraBudget data from this browser. This cannot be undone.', () => {
      clearAllData();
      showToast('All data cleared.');
      setTimeout(() => window.location.reload(), 600);
    });
  });
}

function wireSettingsNavScrollSpy() {
  const links = Array.from(document.querySelectorAll('.settings-nav a'));
  const sections = links.map((l) => document.querySelector(l.getAttribute('href')));

  links.forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      document.querySelector(link.getAttribute('href')).scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const id = `#${entry.target.id}`;
        links.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === id));
      }
    });
  }, { rootMargin: '-40% 0px -50% 0px' });

  sections.forEach((s) => s && observer.observe(s));
}

window.PW_PAGE_INIT = function () {
  populateSettingsForm();
  wireProfileSave();
  wirePreferences();
  wireNotifications();
  wireDataActions();
  wireSettingsNavScrollSpy();
};

window.PW_PAGE_REFRESH = populateSettingsForm;
