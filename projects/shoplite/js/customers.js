/* =========================================================
   SHOPLITE ADMIN — Customers Page
   ========================================================= */

(function() {
  'use strict';

  const { formatCurrency, formatDate, renderTablePage, showToast, saveStore } = window.Admin;

  let filteredCustomers = [];
  let currentSort = 'ltv-desc';

  function init() {
    loadCustomers();
    bindSort();
  }

  function loadCustomers() {
    const customers = window.Admin.store.customers || [];
    applySort(customers);
  }

  function applySort(customers) {
    let result = [...customers];

    switch (currentSort) {
      case 'ltv-desc':
        result.sort((a, b) => b.totalSpent - a.totalSpent);
        break;
      case 'orders-desc':
        result.sort((a, b) => b.orders - a.orders);
        break;
      case 'newest':
        result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        break;
      case 'oldest':
        result.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        break;
      case 'name-asc':
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;
    }

    filteredCustomers = result;
    renderTable();
    updateStats();
  }

  function updateStats() {
    const customers = window.Admin.store.customers || [];
    const orders = window.Admin.store.orders || [];

    const totalCustomers = customers.length;
    const totalLTV = customers.reduce((s, c) => s + c.totalSpent, 0);
    const totalOrders = orders.length;
    const aov = totalOrders > 0 ? orders.reduce((s, o) => s + o.total, 0) / totalOrders : 0;
    const repeatCustomers = customers.filter(c => c.orders > 1).length;
    const repeatRate = totalCustomers > 0 ? (repeatCustomers / totalCustomers * 100).toFixed(1) : 0;

    document.getElementById('stat-total-customers').textContent = totalCustomers;
    document.getElementById('stat-ltv').textContent = formatCurrency(totalLTV);
    document.getElementById('stat-aov').textContent = formatCurrency(aov);
    document.getElementById('stat-repeat').textContent = repeatRate + '%';
  }

  function renderTable() {
    const columns = [
      c => `<div class="customer-cell"><div class="customer-avatar">${c.name.charAt(0)}</div><div><strong>${c.name}</strong><br><small style="color:var(--muted)">${c.id}</small></div></div>`,
      c => c.email,
      c => `<span style="font-family:var(--mono);font-weight:600;color:var(--acid)">${c.orders}</span>`,
      c => formatCurrency(c.totalSpent),
      c => formatCurrency(c.orders > 0 ? c.totalSpent / c.orders : 0),
      c => c.lastOrder ? formatDate(c.lastOrder, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—',
      c => formatDate(c.createdAt),
      c => `<button class="btn btn-ghost btn-sm view-customer" data-id="${c.id}" title="View details"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg></button>`
    ];

    renderTablePage('customers-body', filteredCustomers, columns, 1, window.Admin.pageSize);

    // Bind view buttons
    document.querySelectorAll('.view-customer').forEach(btn => {
      btn.addEventListener('click', () => openCustomerModal(btn.dataset.id));
    });
  }

  function bindSort() {
    const sortSelect = document.getElementById('customer-sort');
    if (sortSelect) {
      sortSelect.addEventListener('change', () => {
        currentSort = sortSelect.value;
        loadCustomers();
      });
    }
  }

  function openCustomerModal(customerId) {
    const customer = (window.Admin.store.customers || []).find(c => c.id === customerId);
    const orders = (window.Admin.store.orders || []).filter(o => o.customer.email === customer.email);

    if (!customer) return;

    // Create modal dynamically
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
      <div class="modal-backdrop"></div>
      <div class="modal-content modal-large">
        <header class="modal-header">
          <h2>Customer Details</h2>
          <button class="modal-close" aria-label="Close"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>
        </header>
        <div class="modal-body">
          <div class="customer-detail">
            <div class="customer-header">
              <div class="customer-avatar-large">${customer.name.charAt(0)}</div>
              <div>
                <h3>${customer.name}</h3>
                <p class="customer-meta">${customer.email} · ${customer.id}</p>
                <p class="customer-meta">Joined ${formatDate(customer.createdAt)}</p>
              </div>
              <div class="customer-stats">
                <div class="stat"><span class="stat-value">${customer.orders}</span><span class="stat-label">Orders</span></div>
                <div class="stat"><span class="stat-value">${formatCurrency(customer.totalSpent)}</span><span class="stat-label">Total Spent</span></div>
                <div class="stat"><span class="stat-value">${formatCurrency(customer.orders > 0 ? customer.totalSpent / customer.orders : 0)}</span><span class="stat-label">AOV</span></div>
              </div>
            </div>

            <div class="customer-orders">
              <h4 style="font-family:var(--mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--acid);margin:24px 0 12px">Recent Orders</h4>
              ${orders.length === 0 ? '<p style="color:var(--muted);text-align:center;padding:20px">No orders yet</p>' : `
                <div class="table-wrapper" style="max-height:300px;overflow-y:auto">
                  <table>
                    <thead>
                      <tr>
                        <th>Order</th>
                        <th>Date</th>
                        <th>Items</th>
                        <th>Total</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${orders.slice().sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 10).map(o => `
                        <tr>
                          <td><code>${o.id}</code></td>
                          <td>${formatDate(o.createdAt, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
                          <td>${o.items.length}</td>
                          <td>${formatCurrency(o.total)}</td>
                          <td>${window.Admin.renderStatusBadge(o.status)}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              `}
            </div>
          </div>
        </div>
        <footer class="modal-footer">
          <button class="btn btn-outline modal-close-btn">Close</button>
        </footer>
      </div>
    `;

    document.body.appendChild(modal);

    // Show modal
    modal.hidden = false;
    document.body.style.overflow = 'hidden';

    // Close handlers
    const closeModal = () => {
      modal.hidden = true;
      document.body.style.overflow = '';
      setTimeout(() => modal.remove(), 300);
    };

    modal.querySelector('.modal-close')?.addEventListener('click', closeModal);
    modal.querySelector('.modal-close-btn')?.addEventListener('click', closeModal);
    modal.querySelector('.modal-backdrop')?.addEventListener('click', closeModal);
    document.addEventListener('keydown', function escClose(e) {
      if (e.key === 'Escape') {
        closeModal();
        document.removeEventListener('keydown', escClose);
      }
    });
  }

  // Add customer cell styles
  const style = document.createElement('style');
  style.textContent = `
    .customer-cell { display:flex;align-items:center;gap:12px }
    .customer-avatar { width:36px;height:36px;border-radius:50%;background:var(--acid);color:var(--ink);display:flex;align-items:center;justify-content:center;font-family:var(--sans);font-weight:700;font-size:14px }
    .customer-avatar-large { width:56px;height:56px;border-radius:50%;background:var(--acid);color:var(--ink);display:flex;align-items:center;justify-content:center;font-family:var(--sans);font-weight:700;font-size:24px;margin-right:16px }
    .customer-header { display:flex;align-items:center;gap:16px;margin-bottom:24px;padding-bottom:16px;border-bottom:1px solid var(--line) }
    .customer-meta { color:var(--muted);font-size:13px;margin-top:2px }
    .customer-stats { display:flex;gap:24px;margin-top:16px }
    .customer-stats .stat { display:flex;flex-direction:column;gap:4px }
    .customer-stats .stat-value { font-family:var(--sans);font-weight:700;font-size:1.25rem;color:var(--bone) }
    .customer-stats .stat-label { font-family:var(--mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted) }
    .customer-orders h4 { margin-bottom:12px }
  `;
  document.head.appendChild(style);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
