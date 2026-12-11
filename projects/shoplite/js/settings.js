/* =========================================================
   SHOPLITE ADMIN — Settings Page
   ========================================================= */

(function() {
  'use strict';

  const { formatCurrency, saveStore, showToast } = window.Admin;

  function init() {
    loadSettings();
    bindForms();
  }

  function loadSettings() {
    const settings = window.Admin.store.settings || {};

    document.getElementById('store-name').value = settings.storeName || 'ShopLite';
    document.getElementById('store-url').value = settings.storeUrl || 'https://shoplite.example.com';
    document.getElementById('currency').value = settings.currency || 'USD';
    document.getElementById('timezone').value = settings.timezone || 'UTC';
    document.getElementById('store-description').value = settings.description || '';

    document.getElementById('free-shipping-threshold').value = settings.shipping?.freeThreshold || 100;
    document.getElementById('flat-rate-shipping').value = settings.shipping?.flatRate || 10;
    document.getElementById('shipping-enabled').checked = settings.shipping?.enabled !== false;

    document.getElementById('tax-rate').value = settings.taxRate || 0;
    document.getElementById('tax-inclusive').value = settings.taxInclusive || 'exclusive';
  }

  function bindForms() {
    // General settings
    document.getElementById('general-settings-form')?.addEventListener('submit', e => {
      e.preventDefault();
      const form = e.target;
      const settings = window.Admin.store.settings;
      settings.storeName = form.storeName.value;
      settings.storeUrl = form.storeUrl.value;
      settings.currency = form.currency.value;
      settings.timezone = form.timezone.value;
      settings.description = form.description.value;
      saveStore();
      showToast('General settings saved');
    });

    // Shipping settings
    document.getElementById('shipping-settings-form')?.addEventListener('submit', e => {
      e.preventDefault();
      const form = e.target;
      const settings = window.Admin.store.settings;
      settings.shipping = {
        freeThreshold: parseInt(form.freeThreshold.value) || 0,
        flatRate: parseFloat(form.flatRate.value) || 0,
        enabled: form.shippingEnabled.checked
      };
      saveStore();
      showToast('Shipping settings saved');
    });

    // Tax settings
    document.getElementById('tax-settings-form')?.addEventListener('submit', e => {
      e.preventDefault();
      const form = e.target;
      const settings = window.Admin.store.settings;
      settings.taxRate = parseFloat(form.taxRate.value) || 0;
      settings.taxInclusive = form.taxInclusive.value;
      saveStore();
      showToast('Tax settings saved');
    });

    // Account settings
    document.getElementById('account-settings-form')?.addEventListener('submit', e => {
      e.preventDefault();
      const form = e.target;
      const password = form.password.value;
      const confirm = form.passwordConfirm.value;

      if (password && password !== confirm) {
        showToast('Passwords do not match', 'error');
        return;
      }

      if (password && password.length < 6) {
        showToast('Password must be at least 6 characters', 'error');
        return;
      }

      // In a real app, you'd hash and save the password
      showToast('Account settings updated');
    });

    // Danger zone
    document.getElementById('clear-data-btn')?.addEventListener('click', () => {
      if (confirm('This will permanently delete ALL data. Type "DELETE" to confirm:')) {
        const input = prompt('Type DELETE to confirm:');
        if (input === 'DELETE') {
          window.Admin.store = { orders: [], products: [], customers: [], settings: window.Admin.store.settings };
          saveStore();
          showToast('All data cleared');
          setTimeout(() => location.reload(), 1000);
        }
      }
    });

    document.getElementById('reset-demo-btn')?.addEventListener('click', () => {
      if (confirm('Reset to demo data? This will overwrite any changes.')) {
        localStorage.removeItem('shoplite-admin');
        showToast('Demo data restored');
        setTimeout(() => location.reload(), 1000);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
