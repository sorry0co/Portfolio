/* =========================================================
   SHOPLITE — Cart Module
   Persistent localStorage cart with events
   ========================================================= */

(function() {
  'use strict';

  const CART_KEY = 'shoplite-cart';
  const listeners = new Set();

  function getCart() {
    try { return JSON.parse(localStorage.getItem(CART_KEY)) || { items: [], updated: Date.now() }; }
    catch { return { items: [], updated: Date.now() }; }
  }

  function saveCart(cart) {
    cart.updated = Date.now();
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    notify();
  }

  function notify() { listeners.forEach(fn => fn(getCart())); }

  function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }

  function getItemCount() {
    return getCart().items.reduce((sum, i) => sum + i.qty, 0);
  }

  function getSubtotal() {
    return getCart().items.reduce((sum, i) => sum + i.price * i.qty, 0);
  }

  function addItem(product, qty = 1) {
    const cart = getCart();
    const existing = cart.items.find(i => i.id === product.id);
    if (existing) {
      existing.qty += qty;
    } else {
      cart.items.push({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.images?.[0] || '',
        qty: Math.max(1, qty)
      });
    }
    saveCart(cart);
    return cart;
  }

  function removeItem(productId) {
    const cart = getCart();
    cart.items = cart.items.filter(i => i.id !== productId);
    saveCart(cart);
    return cart;
  }

  function updateQty(productId, qty) {
    const cart = getCart();
    const item = cart.items.find(i => i.id === productId);
    if (item) {
      item.qty = Math.max(0, Math.floor(qty));
      if (item.qty === 0) cart.items = cart.items.filter(i => i.id !== productId);
    }
    saveCart(cart);
    return cart;
  }

  function clearCart() {
    saveCart({ items: [], updated: Date.now() });
  }

  function getCartItems() { return getCart().items; }

  // Expose
  window.Cart = {
    getCart,
    getItemCount,
    getSubtotal,
    addItem,
    removeItem,
    updateQty,
    clearCart,
    getCartItems,
    subscribe
  };

  // Update all cart count badges on load
  function updateBadges() {
    const count = getItemCount();
    document.querySelectorAll('[data-cart-count]').forEach(el => {
      el.textContent = count;
      el.style.display = count > 0 ? 'flex' : 'none';
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateBadges);
  } else {
    updateBadges();
  }

  // Listen for cart changes
  Cart.subscribe(updateBadges);

  // Cross-tab sync
  window.addEventListener('storage', e => {
    if (e.key === CART_KEY) updateBadges();
  });
})();
