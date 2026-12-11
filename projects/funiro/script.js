/* =========================================================
   FUNIRO — Main Script
   Navigation, product filtering, cart integration
   ========================================================= */

(function() {
  'use strict';

  const Cart = window.FuniroCart;

  // ===== MOBILE MENU =====
  const menuButton = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav-links");

  if (menuButton && nav) {
    menuButton.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("open");
      menuButton.setAttribute("aria-expanded", isOpen);
    });
  }

  // ===== PRODUCT FILTERING =====
  document.querySelectorAll(".filter").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelector(".filter.active")?.classList.remove("active");
      button.classList.add("active");
      const category = button.dataset.filter;
      document.querySelectorAll(".product-card").forEach((card) => {
        card.hidden = category !== "all" && card.dataset.category !== category;
      });
    });
  });

  // ===== CART INTEGRATION =====
  function initCart() {
    // Bind quick-add buttons
    document.querySelectorAll(".quick-add").forEach((button) => {
      button.addEventListener("click", () => {
        const product = {
          id: button.dataset.name.toLowerCase().replace(/\s+/g, '-'),
          name: button.dataset.name,
          price: parseInt(button.dataset.price) || 0,
          image: button.closest('.product-card')?.querySelector('img')?.src || ''
        };

        Cart.addItem(product);
        showToast(`${product.name} added to bag`);
        updateCartCount();
        button.textContent = "Added";
        setTimeout(() => button.textContent = "Add to bag +", 1100);
      });
    });

    // Update cart count on load
    updateCartCount();
    Cart.subscribe(updateCartCount);
  }

  function updateCartCount() {
    const count = Cart.getItemCount();
    document.querySelectorAll("#cart-count, [data-cart-count]").forEach(el => {
      el.textContent = count;
      el.style.display = count > 0 ? 'flex' : 'none';
    });
  }

  // ===== NEWSLETTER =====
  const newsletterForm = document.querySelector("#newsletter-form");
  if (newsletterForm) {
    newsletterForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const messageEl = document.querySelector("#newsletter-message");
      if (messageEl) {
        messageEl.textContent = "Thanks for joining the list.";
        messageEl.style.color = "var(--acid)";
      }
      event.target.reset();
    });
  }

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
    }, 3000);
  }

  // Add toast animations
  const style = document.createElement('style');
  style.textContent = `
    @keyframes slideIn { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:none; } }
    @keyframes slideOut { from { opacity:1; transform:none; } to { opacity:0; transform:translateY(20px); } }
  `;
  document.head.appendChild(style);

  // ===== INIT =====
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCart);
  } else {
    initCart();
  }
})();
