/* =========================================================
   SHOPLITE — Main App
   Product rendering, filtering, search, UI interactions
   ========================================================= */

(function() {
  'use strict';

  const { products, categories } = window.SHOP;
  const { formatPriceNum } = window.ShopUtils;
  const Cart = window.Cart;

  // ===== STATE =====
  let currentCategory = 'all';
  let currentSort = 'newest';
  let productsPerPage = 8;
  let displayedCount = productsPerPage;
  let searchQuery = '';

  // ===== DOM =====
  const featuredGrid = document.getElementById('featured-grid');
  const productsGrid = document.getElementById('products-grid');
  const categoryFilters = document.getElementById('category-filters');
  const categoryGrid = document.getElementById('category-grid');
  const sortSelect = document.getElementById('sort-select');
  const loadMoreBtn = document.querySelector('#load-more button');
  const searchToggle = document.getElementById('search-toggle');
  const searchClose = document.getElementById('search-close');
  const searchOverlay = document.getElementById('search-overlay');
  const searchInput = document.getElementById('search-input');
  const searchResults = document.getElementById('search-results');
  const searchForm = document.getElementById('search-form');
  const newsletterForm = document.getElementById('newsletter-form');
  const newsletterNote = document.getElementById('newsletter-note');
  const yearEl = document.querySelector('[data-year]');

  // ===== INIT =====
  function init() {
    yearEl.textContent = new Date().getFullYear();
    renderFeatured();
    renderProducts();
    renderCategoryFilters();
    renderCategoryGrid();
    bindEvents();
    updateCartCount();
  }

  // ===== RENDER =====
  function renderFeatured() {
    if (!featuredGrid) return;
    const featured = products.filter(p => p.featured && p.inStock).slice(0, 4);
    featuredGrid.innerHTML = featured.map(p => productCard(p, true)).join('');
    bindProductCards(featuredGrid);
  }

  function renderProducts() {
    if (!productsGrid) return;

    let filtered = products.filter(p => p.inStock);

    // Category filter
    if (currentCategory !== 'all') {
      filtered = filtered.filter(p => p.category === currentCategory);
    }

    // Search filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.tags?.some(t => t.toLowerCase().includes(q))
      );
    }

    // Sort
    filtered.sort((a, b) => {
      switch (currentSort) {
        case 'price-asc': return a.price - b.price;
        case 'price-desc': return b.price - a.price;
        case 'name-asc': return a.name.localeCompare(b.name);
        case 'newest':
        default: return products.indexOf(b) - products.indexOf(a);
      }
    });

    // Paginate
    const toShow = filtered.slice(0, displayedCount);
    productsGrid.innerHTML = toShow.map(p => productCard(p)).join('');
    bindProductCards(productsGrid);

    // Load more visibility
    if (loadMoreBtn) {
      loadMoreBtn.style.display = displayedCount < filtered.length ? 'inline-flex' : 'none';
    }
  }

  function renderCategoryFilters() {
    if (!categoryFilters) return;
    const cats = ['all', ...categories.map(c => c.id)];
    categoryFilters.innerHTML = cats.map(id => {
      const cat = categories.find(c => c.id === id);
      const label = id === 'all' ? 'All' : cat?.name || id;
      return `<button class="filter-chip ${id === currentCategory ? 'is-active' : ''}" data-category="${id}">${label}</button>`;
    }).join('');

    categoryFilters.querySelectorAll('.filter-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        currentCategory = btn.dataset.category;
        displayedCount = productsPerPage;
        renderProducts();
        renderCategoryFilters(); // re-render to update active state
      });
    });
  }

  function renderCategoryGrid() {
    if (!categoryGrid) return;
    categoryGrid.innerHTML = categories.map(cat => `
      <a class="category-card" href="#all-products" data-category="${cat.id}">
        <span class="category-icon">${cat.icon}</span>
        <h3>${cat.name}</h3>
        <span class="category-count">${cat.count} products</span>
      </a>
    `).join('');

    categoryGrid.querySelectorAll('.category-card').forEach(card => {
      card.addEventListener('click', e => {
        e.preventDefault();
        currentCategory = card.dataset.category;
        displayedCount = productsPerPage;
        renderProducts();
        renderCategoryFilters();
        document.getElementById('all-products').scrollIntoView({ behavior: 'smooth' });
      });
    });
  }

  function productCard(product, featured = false) {
    const badge = product.tags?.includes('bestseller') ? '<span class="product-badge bestseller">Bestseller</span>' :
                  product.tags?.includes('new') ? '<span class="product-badge new">New</span>' :
                  product.tags?.includes('premium') ? '<span class="product-badge premium">Premium</span>' : '';

    const comparePrice = product.compareAt ? `<span class="product-compare">${formatPriceNum(product.compareAt)}</span>` : '';

    return `
      <article class="product-card" data-id="${product.id}">
        <div class="product-media">
          <div class="product-image" style="background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); display:flex;align-items:center;justify-content:center;font-size:48px;">
            ${getProductEmoji(product.category)}
          </div>
          ${badge}
        </div>
        <div class="product-info">
          <p class="product-category">${getCategoryName(product.category)}</p>
          <h3 class="product-name">${product.name}</h3>
          <div class="product-price">
            <span class="product-current">${formatPriceNum(product.price)}</span>
            ${comparePrice}
          </div>
          <div class="product-meta">
            <span class="rating">★ ${product.rating} (${product.reviews})</span>
          </div>
          <button class="btn btn-primary btn-add" data-id="${product.id}" ${!product.inStock ? 'disabled' : ''}>
            ${product.inStock ? 'Add to cart' : 'Out of stock'}
          </button>
        </div>
      </article>
    `;
  }

  function getProductEmoji(category) {
    const map = {
      audio: '🎧', wearables: '⌚', bags: '🎒',
      footwear: '👟', photography: '📷', accessories: '☕'
    };
    return map[category] || '📦';
  }

  function getCategoryName(id) {
    return categories.find(c => c.id === id)?.name || id;
  }

  function bindProductCards(container) {
    container.querySelectorAll('.btn-add').forEach(btn => {
      btn.addEventListener('click', e => {
        e.preventDefault();
        const id = btn.dataset.id;
        const product = products.find(p => p.id === id);
        if (!product || !product.inStock) return;

        Cart.addItem(product);
        showToast(`${product.name} added to cart`);
        updateCartCount();
        btn.textContent = 'Added!';
        btn.style.background = 'var(--acid)';
        btn.style.color = 'var(--ink)';
        setTimeout(() => {
          btn.textContent = 'Add to cart';
          btn.style.background = '';
          btn.style.color = '';
        }, 1500);
      });
    });

    // Click card to go to product detail (placeholder)
    container.querySelectorAll('.product-card').forEach(card => {
      card.addEventListener('click', e => {
        if (e.target.closest('.btn-add')) return;
        const id = card.dataset.id;
        // Could navigate to product page
        console.log('View product:', id);
      });
    });
  }

  // ===== SEARCH =====
  function bindEvents() {
    // Sort
    if (sortSelect) {
      sortSelect.addEventListener('change', () => {
        currentSort = sortSelect.value;
        displayedCount = productsPerPage;
        renderProducts();
      });
    }

    // Load more
    if (loadMoreBtn) {
      loadMoreBtn.addEventListener('click', () => {
        displayedCount += productsPerPage;
        renderProducts();
      });
    }

    // Search overlay
    if (searchToggle) {
      searchToggle.addEventListener('click', openSearch);
    }
    if (searchClose) {
      searchClose.addEventListener('click', closeSearch);
    }
    if (searchOverlay) {
      searchOverlay.addEventListener('click', e => {
        if (e.target === searchOverlay) closeSearch();
      });
    }

    // Search input with debounce
    let searchDebounce;
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        clearTimeout(searchDebounce);
        searchDebounce = setTimeout(() => {
          searchQuery = searchInput.value.trim();
          displayedCount = productsPerPage;
          renderProducts();
          renderSearchResults(searchQuery);
        }, 150);
      });
      searchInput.addEventListener('focus', () => renderSearchResults(searchInput.value.trim()));
    }

    // Search form submit
    if (searchForm) {
      searchForm.addEventListener('submit', e => {
        e.preventDefault();
        searchQuery = searchInput.value.trim();
        displayedCount = productsPerPage;
        renderProducts();
        closeSearch();
        document.getElementById('all-products').scrollIntoView({ behavior: 'smooth' });
      });
    }

    // Newsletter
    if (newsletterForm) {
      newsletterForm.addEventListener('submit', e => {
        e.preventDefault();
        const email = document.getElementById('newsletter-email').value.trim();
        if (!email.includes('@')) { showToast('Enter a valid email', 'error'); return; }
        // Simulate subscribe
        newsletterNote.textContent = 'Thanks for subscribing!';
        newsletterNote.style.color = 'var(--acid)';
        newsletterForm.reset();
        setTimeout(() => { newsletterNote.textContent = ''; }, 4000);
      });
    }

    // Keyboard shortcuts
    document.addEventListener('keydown', e => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        openSearch();
        searchInput?.focus();
      }
      if (e.key === 'Escape') closeSearch();
    });
  }

  function openSearch() {
    searchOverlay.hidden = false;
    searchOverlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(() => searchInput?.focus(), 100);
  }

  function closeSearch() {
    searchOverlay.hidden = true;
    searchOverlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    searchInput.value = '';
    searchResults.innerHTML = '';
  }

  function renderSearchResults(query) {
    if (!searchResults) return;
    if (!query || query.length < 2) {
      searchResults.innerHTML = '<p class="search-hint">Type to search products...</p>';
      return;
    }
    const q = query.toLowerCase();
    const matches = products.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.tags?.some(t => t.toLowerCase().includes(q))
    ).slice(0, 5);

    if (matches.length === 0) {
      searchResults.innerHTML = '<p class="search-hint">No products found</p>';
      return;
    }

    searchResults.innerHTML = matches.map(p => `
      <a class="search-result-item" href="#all-products" data-id="${p.id}">
        <span class="search-result-name">${highlightMatch(p.name, q)}</span>
        <span class="search-result-meta">${getCategoryName(p.category)} · ${formatPriceNum(p.price)}</span>
      </a>
    `).join('');

    searchResults.querySelectorAll('.search-result-item').forEach(item => {
      item.addEventListener('click', e => {
        e.preventDefault();
        closeSearch();
        document.getElementById('all-products').scrollIntoView({ behavior: 'smooth' });
      });
    });
  }

  function highlightMatch(text, query) {
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return text.replace(regex, '<mark>$1</mark>');
  }

  // ===== CART COUNT =====
  function updateCartCount() {
    const count = Cart.getItemCount();
    document.querySelectorAll('#cart-count, [data-cart-count]').forEach(el => {
      el.textContent = count;
      el.style.display = count > 0 ? 'flex' : 'none';
    });
  }

  Cart.subscribe(updateCartCount);

  // ===== TOAST =====
  function showToast(message, type = 'success') {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    toast.style.cssText = `
      position:fixed;bottom:24px;right:24px;z-index:10000;
      padding:14px 24px;border-radius:10px;font-family:var(--mono);
      font-size:12px;letter-spacing:.05em;text-transform:uppercase;
      background:var(--ink-2);border:1px solid var(--line);
      color:var(--bone);box-shadow:0 10px 40px -10px rgba(0,0,0,.5);
      animation:slideIn .3s var(--ease);
      ${type === 'success' ? 'border-color:var(--acid)' : 'border-color:var(--red)'}
    `;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.animation = 'slideOut .3s var(--ease-2)';
      setTimeout(() => toast.remove(), 300);
    }, 2500);
  }

  // Add toast animations
  const style = document.createElement('style');
  style.textContent = `
    @keyframes slideIn { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:none; } }
    @keyframes slideOut { from { opacity:1; transform:none; } to { opacity:0; transform:translateY(20px); } }
  `;
  document.head.appendChild(style);

  // ===== START =====
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
