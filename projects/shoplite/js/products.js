/* =========================================================
   SHOPLITE ADMIN — Products Page
   ========================================================= */

(function() {
  'use strict';

  const { formatCurrency, renderStatusBadge, renderTablePage, showToast, openModal, closeModal, saveStore } = window.Admin;

  let filteredProducts = [];
  let currentFilters = { category: 'all', stock: 'all' };
  let editingProductId = null;
  let productTags = [];

  function init() {
    loadProducts();
    bindFilters();
    bindModal();
    bindForm();
  }

  function loadProducts() {
    const products = window.Admin.store.products || [];
    applyFilters(products);
    populateCategoryFilter();
  }

  function populateCategoryFilter() {
    const select = document.getElementById('category-filter');
    if (!select) return;
    const categories = [...new Set((window.Admin.store.products || []).map(p => p.category))];
    select.innerHTML = '<option value="all">All Categories</option>' +
      categories.map(c => `<option value="${c}">${c}</option>`).join('');
  }

  function applyFilters(products) {
    let result = [...products];

    if (currentFilters.category !== 'all') {
      result = result.filter(p => p.category === currentFilters.category);
    }
    if (currentFilters.stock !== 'all') {
      if (currentFilters.stock === 'in-stock') result = result.filter(p => (p.stock || 0) > 10);
      else if (currentFilters.stock === 'low-stock') result = result.filter(p => (p.stock || 0) > 0 && (p.stock || 0) <= 10);
      else if (currentFilters.stock === 'out-of-stock') result = result.filter(p => (p.stock || 0) === 0);
    }

    result.sort((a, b) => (b.sold || 0) - (a.sold || 0));
    filteredProducts = result;
    renderTable();
  }

  function renderTable() {
    const columns = [
      p => `<div class="product-cell"><img src="${p.images?.[0] || ''}" alt="" class="product-thumb" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><span class="product-thumb-placeholder" style="display:none">${getCategoryEmoji(p.category)}</span><div><strong>${p.name}</strong><br><small style="color:var(--muted)">${p.sku || p.id}</small></div></div>`,
      p => `<span class="category-tag">${p.category}</span>`,
      p => formatCurrency(p.price),
      p => `<span class="stock-value ${(p.stock || 0) === 0 ? 'out' : (p.stock || 0) <= 10 ? 'low' : ''}">${p.stock || 0}</span>`,
      p => p.sold || 0,
      p => formatCurrency((p.sold || 0) * p.price),
      p => {
        let status = 'in-stock';
        if ((p.stock || 0) === 0) status = 'out-of-stock';
        else if ((p.stock || 0) <= 10) status = 'low-stock';
        return renderStatusBadge(status);
      },
      p => `
        <div class="action-buttons">
          <button class="btn btn-ghost btn-sm edit-product" data-id="${p.id}" title="Edit"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg></button>
          <button class="btn btn-ghost btn-sm delete-product" data-id="${p.id}" title="Delete"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg></button>
        </div>
      `
    ];

    renderTablePage('products-body', filteredProducts, columns, 1, window.Admin.pageSize);

    // Bind action buttons
    document.querySelectorAll('.edit-product').forEach(btn => {
      btn.addEventListener('click', () => openEditModal(btn.dataset.id));
    });
    document.querySelectorAll('.delete-product').forEach(btn => {
      btn.addEventListener('click', () => confirmDelete(btn.dataset.id));
    });
  }

  function bindFilters() {
    const catFilter = document.getElementById('category-filter');
    const stockFilter = document.getElementById('stock-filter');

    if (catFilter) {
      catFilter.addEventListener('change', () => {
        currentFilters.category = catFilter.value;
        renderTable();
      });
    }
    if (stockFilter) {
      stockFilter.addEventListener('change', () => {
        currentFilters.stock = stockFilter.value;
        renderTable();
      });
    }
  }

  function bindModal() {
    // Add product button
    document.getElementById('add-product-btn')?.addEventListener('click', () => openAddModal());

    // Close buttons
    document.getElementById('modal-cancel')?.addEventListener('click', () => closeModal('product-modal'));
    document.getElementById('product-modal')?.querySelector('.modal-close')?.addEventListener('click', () => closeModal('product-modal'));

    // Form submit
    document.getElementById('product-form')?.addEventListener('submit', handleFormSubmit);
  }

  function openAddModal() {
    editingProductId = null;
    productTags = [];
    document.getElementById('modal-title').textContent = 'Add Product';
    resetForm();
    populateCategorySelect();
    openModal('product-modal');
  }

  function openEditModal(productId) {
    const product = (window.Admin.store.products || []).find(p => p.id === productId);
    if (!product) return;

    editingProductId = productId;
    productTags = product.tags ? [...product.tags] : [];

    document.getElementById('modal-title').textContent = 'Edit Product';
    populateForm(product);
    populateCategorySelect(product.category);
    renderTags();
    openModal('product-modal');
  }

  function populateCategorySelect(selected = '') {
    const select = document.getElementById('product-category');
    if (!select) return;
    const categories = [...new Set((window.Admin.store.products || []).map(p => p.category))];
    select.innerHTML = '<option value="">Select category</option>' +
      categories.map(c => `<option value="${c}" ${c === selected ? 'selected' : ''}>${c}</option>`).join('');
  }

  function populateForm(product) {
    document.getElementById('product-name').value = product.name || '';
    document.getElementById('product-price').value = product.price || '';
    document.getElementById('product-compare').value = product.compareAt || '';
    document.getElementById('product-stock').value = product.stock || 0;
    document.getElementById('product-sku').value = product.sku || product.id || '';
    document.getElementById('product-description').value = product.description || '';
    document.getElementById('product-image').value = product.images?.[0] || '';
  }

  function resetForm() {
    document.getElementById('product-form').reset();
    document.getElementById('product-stock').value = 0;
    productTags = [];
    renderTags();
  }

  function bindForm() {
    // Tag input
    const tagInput = document.getElementById('tag-input');
    if (tagInput) {
      tagInput.addEventListener('keydown', e => {
        if (e.key === 'Enter' && tagInput.value.trim()) {
          e.preventDefault();
          const tag = tagInput.value.trim().toLowerCase();
          if (!productTags.includes(tag)) {
            productTags.push(tag);
            renderTags();
          }
          tagInput.value = '';
        }
      });
    }
  }

  function renderTags() {
    const list = document.getElementById('tags-list');
    const hidden = document.getElementById('tags-hidden');
    if (!list) return;

    list.innerHTML = productTags.map(tag => `
      <span class="tag-chip">${tag}<button type="button" data-tag="${tag}">×</button></span>
    `).join('');

    if (hidden) hidden.value = JSON.stringify(productTags);

    list.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        productTags = productTags.filter(t => t !== btn.dataset.tag);
        renderTags();
      });
    });
  }

  function handleFormSubmit(e) {
    e.preventDefault();

    const formData = new FormData(e.target);
    const product = {
      name: formData.get('name'),
      category: formData.get('category'),
      price: parseFloat(formData.get('price')),
      compareAt: formData.get('compareAt') ? parseFloat(formData.get('compareAt')) : null,
      stock: parseInt(formData.get('stock')) || 0,
      sku: formData.get('sku') || '',
      description: formData.get('description') || '',
      images: formData.get('image') ? [formData.get('image')] : [],
      tags: productTags,
      inStock: (parseInt(formData.get('stock')) || 0) > 0
    };

    // Validation
    if (!product.name || !product.category || isNaN(product.price) || product.price < 0) {
      showToast('Please fill all required fields', 'error');
      return;
    }

    if (editingProductId) {
      // Update existing
      const idx = window.Admin.store.products.findIndex(p => p.id === editingProductId);
      if (idx !== -1) {
        product.id = editingProductId;
        product.sold = window.Admin.store.products[idx].sold || 0;
        product.createdAt = window.Admin.store.products[idx].createdAt;
        window.Admin.store.products[idx] = product;
        showToast('Product updated');
      }
    } else {
      // Add new
      product.id = product.sku || product.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      product.sold = 0;
      product.createdAt = new Date().toISOString();
      window.Admin.store.products.unshift(product);
      showToast('Product added');
    }

    saveStore();
    closeModal('product-modal');
    loadProducts();
    window.Admin.updateDashboardStats();
  }

  function confirmDelete(productId) {
    if (!confirm('Delete this product? This cannot be undone.')) return;

    const idx = window.Admin.store.products.findIndex(p => p.id === productId);
    if (idx !== -1) {
      window.Admin.store.products.splice(idx, 1);
      saveStore();
      loadProducts();
      window.Admin.updateDashboardStats();
      showToast('Product deleted');
    }
  }

  function getCategoryEmoji(category) {
    const map = { audio: '🎧', wearables: '⌚', bags: '🎒', footwear: '👟', photography: '📷', accessories: '☕' };
    return map[category] || '📦';
  }

  // Add styles
  const style = document.createElement('style');
  style.textContent = `
    .product-cell { display:flex;align-items:center;gap:12px }
    .product-thumb { width:40px;height:40px;border-radius:6px;object-fit:cover;background:var(--ink-3) }
    .product-thumb-placeholder { width:40px;height:40px;border-radius:6px;background:var(--ink-3);display:flex;align-items:center;justify-content:center;font-size:18px }
    .category-tag { display:inline-block;padding:2px 8px;border-radius:4px;font-family:var(--mono);font-size:10px;letter-spacing:.05em;text-transform:uppercase;background:var(--acid-soft);color:var(--acid) }
    .stock-value { font-family:var(--mono);font-weight:600 }
    .stock-value.out { color:var(--red) }
    .stock-value.low { color:var(--gold) }
    .action-buttons { display:flex;gap:4px }
    .btn-sm { padding:6px 10px;font-size:10px }
    .btn-ghost { background:transparent;border:1px solid transparent;color:var(--muted) }
    .btn-ghost:hover { background:var(--ink);border-color:var(--line);color:var(--acid) }
    .tags-input { display:flex;flex-wrap:wrap;gap:8px;align-items:center }
    .tag-chip { display:inline-flex;align-items:center;gap:6px;padding:4px 10px;background:var(--acid-soft);color:var(--acid);border-radius:99px;font-family:var(--mono);font-size:10px }
    .tag-chip button { background:none;border:none;color:inherit;font-size:14px;line-height:1;padding:0;cursor:pointer }
    .form-grid { display:grid;grid-template-columns:1fr 1fr;gap:16px }
    .form-group.form-full { grid-column:1/-1 }
    .form-group label { display:block;font-family:var(--mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin-bottom:8px }
    .form-group input,.form-group select,.form-group textarea { width:100%;padding:12px 14px;background:var(--ink);border:1px solid var(--line);border-radius:var(--radius-sm);color:var(--bone);font-size:14px }
    .form-group input:focus,.form-group select:focus,.form-group textarea:focus { border-color:var(--acid);outline:none;box-shadow:0 0 0 3px var(--acid-soft) }
    .modal-large { max-width:720px }
    @media (max-width: 720px) { .form-grid { grid-template-columns:1fr } }
  `;
  document.head.appendChild(style);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
