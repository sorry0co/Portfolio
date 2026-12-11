/* =========================================================
   FUNIRO — Checkout Page
   ========================================================= */

(function() {
  'use strict';

  const Cart = window.FuniroCart;
  const { formatPrice: formatCurrency } = window.FuniroUtils || {
    formatPrice: (n) => '₦' + n.toLocaleString()
  };

  let shippingCost = 2500;

  function init() {
    renderOrderSummary();
    bindShippingMethods();
    bindForm();
    updateCartCount();
  }

  function renderOrderSummary() {
    const items = Cart.getCartItems();
    const container = document.getElementById('order-items');
    const subtotal = Cart.getSubtotal();

    if (items.length === 0) {
      container.innerHTML = '<p style="color:var(--muted);text-align:center;padding:20px">Your cart is empty</p>';
      updateTotals(0);
      return;
    }

    container.innerHTML = items.map(item => `
      <div class="order-item">
        <div class="order-item-info">
          <span class="order-item-name">${item.name}</span>
          <span class="order-item-qty">Qty: ${item.qty}</span>
        </div>
        <span class="order-item-price">${formatCurrency(item.price * item.qty)}</span>
      </div>
    `).join('');

    updateTotals(subtotal);
  }

  function updateTotals(subtotal) {
    const total = subtotal + shippingCost;
    document.getElementById('summary-subtotal').textContent = formatCurrency(subtotal);
    document.getElementById('summary-shipping').textContent = shippingCost === 0 ? 'Free' : formatCurrency(shippingCost);
    document.getElementById('summary-total').textContent = formatCurrency(total);

    // Also update cart page if on cart page
    document.getElementById('cart-subtotal')?.textContent = formatCurrency(subtotal);
    document.getElementById('cart-total')?.textContent = formatCurrency(total);
  }

  function bindShippingMethods() {
    document.querySelectorAll('input[name="shipping"]').forEach(input => {
      input.addEventListener('change', () => {
        shippingCost = input.value === 'standard' ? 2500 : input.value === 'express' ? 5000 : 0;
        updateTotals(Cart.getSubtotal());
      });
    });
  }

  function bindForm() {
    const form = document.getElementById('checkout-form');
    if (!form) return;

    form.addEventListener('submit', e => {
      e.preventDefault();

      const formData = new FormData(form);
      const order = {
        email: formData.get('email'),
        phone: formData.get('phone'),
        shipping: {
          firstName: formData.get('firstName'),
          lastName: formData.get('lastName'),
          address: formData.get('address'),
          city: formData.get('city'),
          state: formData.get('state'),
          zip: formData.get('zip'),
          country: formData.get('country')
        },
        shippingMethod: formData.get('shipping'),
        paymentMethod: formData.get('payment'),
        items: Cart.getCartItems(),
        subtotal: Cart.getSubtotal(),
        shipping: shippingCost,
        total: Cart.getSubtotal() + shippingCost,
        createdAt: new Date().toISOString(),
        id: 'FUN-' + Date.now().toString(36).toUpperCase()
      };

      // Save order to localStorage (simulate backend)
      saveOrder(order);

      // Clear cart
      Cart.clearCart();

      // Show success
      showToast(`Order ${order.id} placed successfully!`);

      // Redirect to success page (or show modal)
      setTimeout(() => {
        window.location.href = 'index.html';
      }, 2000);
    });
  }

  function saveOrder(order) {
    try {
      const orders = JSON.parse(localStorage.getItem('funiro-orders') || '[]');
      orders.unshift(order);
      localStorage.setItem('funiro-orders', JSON.stringify(orders));
    } catch (e) {
      console.error('Failed to save order', e);
    }
  }

  function showToast(message) {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'toast toast-success';
    toast.textContent = message;
    toast.style.cssText = `
      position:fixed;bottom:24px;right:24px;z-index:10000;
      padding:14px 24px;border-radius:10px;font-family:var(--mono);
      font-size:12px;letter-spacing:.05em;text-transform:uppercase;
      background:var(--ink-2);border:1px solid var(--acid);
      color:var(--bone);box-shadow:0 10px 40px -10px rgba(0,0,0,.5);
      animation:slideIn .3s var(--ease);
    `;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.animation = 'slideOut .3s var(--ease-2)';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  function updateCartCount() {
    const count = Cart.getItemCount();
    document.querySelectorAll('#cart-count, [data-cart-count]').forEach(el => {
      el.textContent = count;
      el.style.display = count > 0 ? 'flex' : 'none';
    });
  }

  Cart.subscribe(updateCartCount);

  // Add toast animations
  const style = document.createElement('style');
  style.textContent = `
    @keyframes slideIn { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:none; } }
    @keyframes slideOut { from { opacity:1; transform:none; } to { opacity:0; transform:translateY(20px); } }
  `;
  document.head.appendChild(style);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
