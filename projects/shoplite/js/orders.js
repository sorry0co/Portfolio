/* =========================================================
   SHOPLITE ADMIN — Orders Page
   ========================================================= */

(function() {
  'use strict';

  const { formatCurrency, formatDate, renderStatusBadge, renderTablePage, showToast, openModal, closeModal } = window.Admin;

  let filteredOrders = [];
  let currentFilters = { status: 'all', date: '30d' };

  function init() {
    loadOrders();
    bindFilters();
    bindModal();
  }

  function loadOrders() {
    const orders = window.Admin.store.orders || [];
    applyFilters(orders);
  }

  function applyFilters(orders) {
    let result = [...orders];

    // Status filter
    if (currentFilters.status !== 'all') {
      result = result.filter(o => o.status === currentFilters.status);
    }

    // Date filter
    if (currentFilters.date !== 'all') {
      const days = currentFilters.date === '7d' ? 7 : currentFilters.date === '30d' ? 30 : 90;
      const cutoff = Date.now() - days * 86400000;
      result = result.filter(o => new Date(o.createdAt).getTime() >= cutoff);
    }

    // Sort by date desc
    result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    filteredOrders = result;
    renderTable();
  }

  function renderTable() {
    const columns = [
      o => `<code>${o.id}</code>`,
      o => `${o.customer.name}<br><small style="color:var(--muted)">${o.customer.email}</small>`,
      o => o.items.map(i => `${i.name} × ${i.qty}`).join('<br>'),
      o => formatCurrency(o.total),
      o => renderStatusBadge(o.status),
      o => o.paymentMethod.replace('_', ' ').toUpperCase(),
      o => formatDate(o.createdAt, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
      o => `<button class="btn btn-ghost btn-sm view-order" data-id="${o.id}" title="View details"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg></button>`
    ];

    renderTablePage('orders-body', filteredOrders, columns, 1, window.Admin.pageSize);

    // Bind view buttons
    document.querySelectorAll('.view-order').forEach(btn => {
      btn.addEventListener('click', () => openOrderModal(btn.dataset.id));
    });
  }

  function bindFilters() {
    const statusFilter = document.getElementById('status-filter');
    const dateFilter = document.getElementById('date-filter');

    if (statusFilter) {
      statusFilter.addEventListener('change', () => {
        currentFilters.status = statusFilter.value;
        renderTable();
      });
    }
    if (dateFilter) {
      dateFilter.addEventListener('change', () => {
        currentFilters.date = dateFilter.value;
        renderTable();
      });
    }
  }

  function bindModal() {
    document.getElementById('modal-close-btn')?.addEventListener('click', () => closeModal('order-modal'));
    document.getElementById('modal-print')?.addEventListener('click', () => window.print());
  }

  function openOrderModal(orderId) {
    const order = (window.Admin.store.orders || []).find(o => o.id === orderId);
    if (!order) return;

    const modalBody = document.getElementById('modal-body');
    modalBody.innerHTML = `
      <div class="order-detail">
        <div class="order-detail-header">
          <div>
            <h3>${order.id}</h3>
            <p class="order-meta">${formatDate(order.createdAt, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })} · ${renderStatusBadge(order.status)}</p>
          </div>
          <div class="order-total-large">${formatCurrency(order.total)}</div>
        </div>

        <div class="order-section">
          <h4>Customer</h4>
          <p>${order.customer.name} · ${order.customer.email}</p>
        </div>

        <div class="order-section">
          <h4>Items</h4>
          <div class="order-items">
            ${order.items.map(item => `
              <div class="order-item-row">
                <div class="order-item-info">
                  <span class="order-item-name">${item.name}</span>
                  <span class="order-item-qty">Qty: ${item.qty}</span>
                </div>
                <span class="order-item-price">${formatCurrency(item.price * item.qty)}</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="order-section order-breakdown">
          <h4>Breakdown</h4>
          <div class="breakdown-row"><span>Subtotal</span><span>${formatCurrency(order.subtotal)}</span></div>
          <div class="breakdown-row"><span>Shipping</span><span>${formatCurrency(order.shipping)}</span></div>
          <div class="breakdown-row"><span>Tax</span><span>${formatCurrency(order.tax)}</span></div>
          <div class="breakdown-row total"><span>Total</span><span>${formatCurrency(order.total)}</span></div>
        </div>

        <div class="order-section">
          <h4>Payment</h4>
          <p>Method: ${order.paymentMethod.replace('_', ' ').toUpperCase()}</p>
        </div>
      </div>
    `;

    openModal('order-modal');
  }

  // Add modal styles
  const style = document.createElement('style');
  style.textContent = `
    .order-detail-header { display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:24px;padding-bottom:16px;border-bottom:1px solid var(--line) }
    .order-meta { color:var(--muted);font-size:13px;margin-top:4px }
    .order-total-large { font-family:var(--sans);font-weight:700;font-size:1.5rem;color:var(--acid) }
    .order-section { margin-bottom:20px }
    .order-section h4 { font-family:var(--mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--acid);margin-bottom:12px }
    .order-items { display:flex;flex-direction:column;gap:12px }
    .order-item-row { display:flex;justify-content:space-between;padding:12px;background:var(--ink);border-radius:var(--radius-sm) }
    .order-item-info { display:flex;flex-direction:column;gap:2px }
    .order-item-name { font-weight:500 }
    .order-item-qty { font-family:var(--mono);font-size:11px;color:var(--muted) }
    .order-item-price { font-family:var(--mono);font-weight:600;color:var(--bone) }
    .breakdown-row { display:flex;justify-content:space-between;padding:8px 0;font-size:14px }
    .breakdown-row span:first-child { color:var(--muted) }
    .breakdown-row span:last-child { color:var(--bone);font-variant-numeric:tabular-nums }
    .breakdown-row.total { padding-top:12px;border-top:1px solid var(--line);margin-top:8px;font-family:var(--sans);font-weight:700;font-size:1.1rem }
  `;
  document.head.appendChild(style);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
