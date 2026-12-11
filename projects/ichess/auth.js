/* =========================================================
   MI CHESS — Auth
   Simple localStorage auth with session persistence
   ========================================================= */

(function() {
  'use strict';

  const loginForm = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');

  if (loginForm) {
    loginForm.addEventListener('submit', e => {
      e.preventDefault();
      const email = document.getElementById('email').value.trim().toLowerCase();
      const password = document.getElementById('password').value;

      const users = JSON.parse(localStorage.getItem('mi-chess-users') || '{}');
      const user = users[email];

      if (!user) {
        showError('No account found. Create one first.');
        return;
      }
      if (user.password !== password) {
        showError('Incorrect password.');
        return;
      }

      // Create session
      localStorage.setItem('mi-chess-session', JSON.stringify({ email, name: user.name }));
      window.location.href = 'dashboard.html';
    });
  }

  if (signupForm) {
    signupForm.addEventListener('submit', e => {
      e.preventDefault();
      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim().toLowerCase();
      const password = document.getElementById('password').value;

      if (name.length < 2) { showError('Enter your name.'); return; }
      if (password.length < 6) { showError('Password must be at least 6 characters.'); return; }

      const users = JSON.parse(localStorage.getItem('mi-chess-users') || '{}');
      if (users[email]) { showError('Account already exists. Log in instead.'); return; }

      users[email] = { name, password, created: Date.now() };
      localStorage.setItem('mi-chess-users', JSON.stringify(users));

      // Auto-login
      localStorage.setItem('mi-chess-session', JSON.stringify({ email, name }));
      window.location.href = 'dashboard.html';
    });
  }

  // Check session on dashboard
  const session = JSON.parse(localStorage.getItem('mi-chess-session') || 'null');
  if (window.location.pathname.includes('dashboard.html') && !session) {
    window.location.href = 'index.html';
  }

  function showError(msg) {
    const existing = document.querySelector('.auth-error');
    if (existing) existing.remove();
    const div = document.createElement('div');
    div.className = 'auth-error';
    div.style.cssText = 'color:#ff4444;font-size:13px;margin-top:12px;padding:10px;background:rgba(255,68,68,.1);border:1px solid rgba(255,68,68,.3);border-radius:8px;text-align:center';
    div.textContent = msg;
    const form = loginForm || signupForm;
    form.appendChild(div);
    setTimeout(() => div.remove(), 4000);
  }

  // Logout handler
  document.querySelectorAll('.logout').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault();
      localStorage.removeItem('mi-chess-session');
      window.location.href = 'index.html';
    });
  });
})();
