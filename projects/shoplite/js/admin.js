/* =========================================================
   SHOPLITE ADMIN — Core Module
   Shared state, utilities, auth, UI components
   ========================================================= */

(function() {
  'use strict';

  // ===== STATE =====
  const ADMIN_KEY = 'shoplite-admin';
  const SESSION_KEY = 'shoplite-admin-session';

  // Mock data store (in real app, this would be API)
  let store = {
    orders: [],
    products: [],
    customers: [],
    settings: {
      storeName: 'ShopLite',
      currency: 'USD',
      taxRate: 0,
      shipping: { freeThreshold: 100, flatRate: 10 }
    }
  };

  let currentUser = null;
  let currentPage = 1;
  const pageSize = 10;

  // ===== INIT =====
  function initAdmin() {
    loadStore();
    checkAuth();
    initSidebar();
    initTopbar();
    initModals();
    initShortcuts();
    updateDashboardStats();
  }

  function loadStore() {
    try {
      const saved = JSON.parse(localStorage.getItem(ADMIN_KEY));
      if (saved) store = { ...store, ...saved };
    } catch (e) {
      // Seed with sample data if empty
      seedSampleData();
    }
    // Sync products from main shop data
    if (window.SHOP && window.SHOP.products) {
      store.products = window.SHOP.products.map(p => ({
        ...p,
        id: p.id,
        sku: p.id.toUpperCase(),
        sold: Math.floor(Math.random() * 50),
        createdAt: Date.now() - Math.random() * 30 * 86400000
      }));
    }
  }

  function seedSampleData() {
    const statuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
    const paymentMethods = ['card', 'paypal', 'apple_pay', 'google_pay'];

    // Generate sample orders
    for (let i = 0; i < 25; i++) {
      const products = store.products.slice(0, 3).sort(() => Math.random() - 0.5).slice(0, Math.floor(Math.random() * 3) + 1);
      const items = products.map(p => ({
        productId: p.id,
        name: p.name,
        price: p.price,
        qty: Math.floor(Math.random() * 3) + 1,
        image: p.images?.[0]
      }));
      const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
      const shipping = subtotal >= 100 ? 0 : 10;
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const date = new Date(Date.now() - Math.random() * 30 * 86400000);

      store.orders.push({
        id: 'ORD-' + String(1000 + i).padStart(4, '0'),
        customer: { name: `Customer ${i + 1}`, email: `customer${i + 1}@example.com` },
        items,
        subtotal,
        shipping,
        tax: 0,
        total: subtotal + shipping,
        status,
        paymentMethod: paymentMethods[Math.floor(Math.random() * paymentMethods.length)],
        createdAt: date.toISOString(),
        updatedAt: date.toISOString()
      });
    }

    // Customers
    for (let i = 0; i < 15; i++) {
      const orders = store.orders.filter(o => o.customer.email === `customer${i + 1}@example.com`);
      const totalSpent = orders.reduce((s, o) => s + o.total, 0);
      store.customers.push({
        id: 'CUST-' + String(i + 1).padStart(3, '0'),
        name: `Customer ${i + 1}`,
        email: `customer${i + 1}@example.com`,
        orders: orders.length,
        totalSpent,
        lastOrder: orders.length ? orders[0].createdAt : null,
        createdAt: new Date(Date.now() - Math.random() * 60 * 86400000).toISOString()
      });
    }

    saveStore();
  }

  function saveStore() {
    localStorage.setItem(ADMIN_KEY, JSON.stringify(store));
  }

  function checkAuth() {
    try {
      const session = JSON.parse(localStorage.getItem(SESSION_KEY));
      if (!session && !window.location.pathname.includes('login')) {
        window.location.href = 'login.html';
        return;
      }
      currentUser = session || { name: 'Yazid Aminu', email: 'yazidaminu498@gmail.com', avatar: 'YA' };
    } catch {
      currentUser = { name: 'Yazid Aminu', email: 'yazidaminu498@gmail.com', avatar: 'YA' };
    }
  }

  // ===== SIDEBAR =====
  function initSidebar() {
    const sidebar = document.getElementById('sidebar');
    const toggle = document.getElementById('menu-toggle');
    if (!sidebar || !toggle) return;

    toggle.addEventListener('click', () => {
      sidebar.classList.toggle('collapsed');
      document.querySelector('.main-content').classList.toggle('sidebar-collapsed');
    });

    // Mobile overlay
    if (window.innerWidth < 1024) {
      const overlay = document.createElement('div');
      overlay.className = 'sidebar-overlay';
      document.body.appendChild(overlay);
      overlay.addEventListener('click', () => {
        sidebar.classList.remove('open');
        overlay.hidden = true;
      });
      toggle.addEventListener('click', () => {
        sidebar.classList.toggle('open');
        overlay.hidden = !sidebar.classList.contains('open');
      });
    }

    // Active link highlighting
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.sidebar__nav a').forEach(link => {
      if (link.getAttribute('href') === currentPage) {
        link.classList.add('is-active');
      }
    });
  }

  // ===== TOPBAR =====
  function initTopbar() {
    // User menu
    const userBtn = document.getElementById('user-btn');
    const dropdown = document.getElementById('user-dropdown');
    if (userBtn && dropdown) {
      userBtn.addEventListener('click', e => {
        e.stopPropagation();
        dropdown.classList.toggle('open');
      });
      document.addEventListener('click', () => dropdown.classList.remove('open'));
    }

    // Logout
    document.getElementById('logout-btn')?.addEventListener('click', () => {
      localStorage.removeItem(SESSION_KEY);
      window.location.href = 'login.html';
    });

    // Search shortcut
    document.addEventListener('keydown', e => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        document.querySelector('.search-box input')?.focus();
      }
    });
  }

  // ===== MODALS =====
  function initModals() {
    document.querySelectorAll('.modal').forEach(modal => {
      const closeBtn = modal.querySelector('.modal-close');
      const backdrop = modal.querySelector('.modal-backdrop');
      const closeAction = () => {
        modal.hidden = true;
        document.body.style.overflow = '';
      };
      closeBtn?.addEventListener('click', closeAction);
      backdrop?.addEventListener('click', closeAction);
    });

    // ESC to close
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal:not([hidden])').forEach(m => {
          m.hidden = true;
          document.body.style.overflow = '';
        });
      }
    });
  }

  function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
      modal.hidden = false;
      document.body.style.overflow = 'hidden';
      modal.querySelector('input, select, textarea')?.focus();
    }
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
      modal.hidden = true;
      document.body.style.overflow = '';
    }
  }

  // ===== SHORTCUTS =====
  function initShortcuts() {
    // Global shortcuts
  }

  // ===== UTILITIES =====
  function formatCurrency(amount, currency = 'USD') {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency, minimumFractionDigits: 2 }).format(amount);
  }

  function formatDate(dateString, options = {}) {
    const defaultOptions = { month: 'short', day: 'numeric', year: 'numeric' };
    return new Date(dateString).toLocaleDateString('en-US', { ...defaultOptions, ...options });
  }

  function formatRelativeTime(dateString) {
    const diff = Date.now() - new Date(dateString).getTime();
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor(diff / 3600000);
    const mins = Math.floor(diff / 60000);
    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (mins > 0) return `${mins}m ago`;
    return 'Just now';
  }

  function getStatusConfig(status) {
    const configs = {
      pending: { label: 'Pending', class: 'status-pending', icon: '⏳' },
      processing: { label: 'Processing', class: 'status-processing', icon: '⚙️' },
      shipped: { label: 'Shipped', class: 'status-shipped', icon: '📦' },
      delivered: { label: 'Delivered', class: 'status-delivered', icon: '✅' },
      cancelled: { label: 'Cancelled', class: 'status-cancelled', icon: '❌' },
      'in-stock': { label: 'In Stock', class: 'status-in-stock', icon: '✅' },
      'low-stock': { label: 'Low Stock', class: 'status-low-stock', icon: '⚠️' },
      'out-of-stock': { label: 'Out of Stock', class: 'status-out-of-stock', icon: '❌' }
    };
    return configs[status] || { label: status, class: '', icon: '' };
  }

  function renderStatusBadge(status) {
    const config = getStatusConfig(status);
    return `<span class="status-badge ${config.class}">${config.icon} ${config.label}</span>`;
  }

  function showToast(message, type = 'success') {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="flex:none">
        ${type === 'success' ? '<polyline points="20 6 9 17 4 12"></polyline>' : '<circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line>'}
      </svg>
      <span>${message}</span>
    `;
    toast.style.cssText = `
      position:fixed;bottom:24px;right:24px;z-index:10000;
      display:flex;align-items:center;gap:10px;padding:14px 20px;
      border-radius:10px;font-family:var(--mono);font-size:11px;
      letter-spacing:.05em;text-transform:uppercase;
      background:var(--ink-2);border:1px solid var(--line);
      color:var(--bone);box-shadow:0 10px 40px -10px rgba(0,0,0,.5);
      animation:slideIn .3s var(--ease);
      ${type === 'success' ? 'border-color:var(--acid)' : 'border-color:var(--red)'}
    `;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.animation = 'slideOut .3s var(--ease-2)';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // ===== DASHBOARD STATS =====
  function updateDashboardStats() {
    const revenueEl = document.getElementById('stat-revenue');
    const ordersEl = document.getElementById('stat-orders');
    const customersEl = document.getElementById('stat-customers');
    const conversionEl = document.getElementById('stat-conversion');

    if (revenueEl) revenueEl.textContent = formatCurrency(store.orders.reduce((s, o) => s + o.total, 0));
    if (ordersEl) ordersEl.textContent = store.orders.length;
    if (customersEl) customersEl.textContent = store.customers.length;
    if (conversionEl) conversionEl.textContent = store.customers.length ? ((store.orders.length / (store.customers.length * 3)) * 100).toFixed(1) + '%' : '0%';

    // Recent orders table
    const ordersBody = document.getElementById('recent-orders-body');
    if (ordersBody) {
      const recent = store.orders.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
      if (recent.length === 0) {
        ordersBody.innerHTML = '<tr class="empty-row"><td colspan="6">No orders yet</td></tr>';
      } else {
        ordersBody.innerHTML = recent.map(o => `
          <tr>
            <td><code>${o.id}</code></td>
            <td>${o.customer.name}</td>
            <td>${o.items.length}</td>
            <td>${formatCurrency(o.total)}</td>
            <td>${renderStatusBadge(o.status)}</td>
            <td>${formatDate(o.createdAt)}</td>
          </tr>
        `).join('');
      }
    }

    // Top products
    const productsBody = document.getElementById('top-products-body');
    if (productsBody) {
      const top = store.products.slice().sort((a, b) => (b.sold || 0) - (a.sold || 0)).slice(0, 5);
      if (top.length === 0) {
        productsBody.innerHTML = '<tr class="empty-row"><td colspan="5">No products yet</td></tr>';
      } else {
        productsBody.innerHTML = top.map(p => `
          <tr>
            <td>${p.name}</td>
            <td><span class="category-tag">${p.category}</span></td>
            <td>${p.stock || 0}</td>
            <td>${p.sold || 0}</td>
            <td>${formatCurrency((p.sold || 0) * p.price)}</td>
          </tr>
        `).join('');
      }
    }

    // Orders badge
    const badge = document.getElementById('orders-badge');
    if (badge) badge.textContent = store.orders.filter(o => o.status === 'pending' || o.status === 'processing').length;
  }

  // ===== TABLE RENDERING =====
  function renderTablePage(bodyId, data, columns, page = 1, size = pageSize) {
    const body = document.getElementById(bodyId);
    if (!body) return;

    const totalPages = Math.ceil(data.length / size);
    currentPage = Math.max(1, Math.min(page, totalPages));
    const start = (currentPage - 1) * size;
    const pageData = data.slice(start, start + size);

    if (pageData.length === 0) {
      body.innerHTML = `<tr class="empty-row"><td colspan="${columns.length}">No data</td></tr>`;
    } else {
      body.innerHTML = pageData.map(row => {
        const cells = columns.map(col => {
          const value = typeof col === 'function' ? col(row) : row[col];
          return `<td>${value ?? ''}</td>`;
        }).join('');
        return `<tr data-id="${row.id}">${cells}</tr>`;
      }).join('');
    }

    // Update pagination
    const prevBtn = document.getElementById('prev-page');
    const nextBtn = document.getElementById('next-page');
    const pageInfo = document.getElementById('page-info');
    if (prevBtn) { prevBtn.disabled = currentPage <= 1; prevBtn.onclick = () => renderTablePage(bodyId, data, columns, currentPage - 1, size); }
    if (nextBtn) { nextBtn.disabled = currentPage >= totalPages; nextBtn.onclick = () => renderTablePage(bodyId, data, columns, currentPage + 1, size); }
    if (pageInfo) pageInfo.textContent = `Page ${currentPage} of ${totalPages || 1}`;

    return { currentPage, totalPages };
  }

  // ===== EXPORTS =====
  window.Admin = {
    store,
    currentUser,
    saveStore,
    formatCurrency,
    formatDate,
    formatRelativeTime,
    getStatusConfig,
    renderStatusBadge,
    showToast,
    openModal,
    closeModal,
    renderTablePage,
    updateDashboardStats,
    pageSize
  };
})();
