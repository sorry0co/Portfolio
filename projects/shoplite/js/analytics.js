/* =========================================================
   SHOPLITE ADMIN — Analytics Page
   ========================================================= */

(function() {
  'use strict';

  const { formatCurrency, formatDate, renderTablePage, showToast, saveStore } = window.Admin;
  let revenueChart, ordersVisitorsChart, topProductsChart, trafficSourcesChart;
  let currentPeriod = '30d';

  function init() {
    loadAnalytics();
    bindPeriodSelector();
    initCharts();
    renderCategoryTable();
  }

  function loadAnalytics() {
    const { store } = window.Admin;
    const orders = store.orders || [];
    const products = store.products || [];
    const customers = store.customers || [];

    // Filter by period
    const days = currentPeriod === '7d' ? 7 : currentPeriod === '30d' ? 30 : currentPeriod === '90d' ? 90 : 365;
    const cutoff = Date.now() - days * 86400000;
    const filteredOrders = orders.filter(o => new Date(o.createdAt).getTime() >= cutoff);

    // Calculate metrics
    const revenue = filteredOrders.reduce((s, o) => s + o.total, 0);
    const orderCount = filteredOrders.length;
    const visitorCount = Math.floor(orderCount * (3 + Math.random() * 5)); // Mock
    const conversion = visitorCount > 0 ? (orderCount / visitorCount * 100).toFixed(2) : 0;
    const aov = orderCount > 0 ? revenue / orderCount : 0;
    const returningRate = (20 + Math.random() * 15).toFixed(1); // Mock

    // Update stat cards
    document.getElementById('analytics-revenue').textContent = formatCurrency(revenue);
    document.getElementById('analytics-orders').textContent = orderCount;
    document.getElementById('analytics-visitors').textContent = visitorCount.toLocaleString();
    document.getElementById('analytics-conversion').textContent = conversion + '%';
    document.getElementById('analytics-aov').textContent = formatCurrency(aov);
    document.getElementById('analytics-returning').textContent = returningRate + '%';

    // Mock trends
    document.getElementById('analytics-revenue-trend').textContent = '+' + (5 + Math.random() * 10).toFixed(1) + '%';
    document.getElementById('analytics-orders-trend').textContent = '+' + (3 + Math.random() * 8).toFixed(1) + '%';
    document.getElementById('analytics-visitors-trend').textContent = '+' + (2 + Math.random() * 12).toFixed(1) + '%';
    document.getElementById('analytics-conversion-trend').textContent = '-' + (0.5 + Math.random() * 3).toFixed(1) + '%';
    document.getElementById('analytics-aov-trend').textContent = '+' + (1 + Math.random() * 5).toFixed(1) + '%';
    document.getElementById('analytics-returning-trend').textContent = '+' + (1 + Math.random() * 4).toFixed(1) + '%';

    // Update charts
    updateCharts(filteredOrders, products);
  }

  function bindPeriodSelector() {
    document.querySelectorAll('.period-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        currentPeriod = btn.dataset.period;
        loadAnalytics();
      });
    });
  }

  function initCharts() {
    const Chart = window.Chart;
    if (!Chart) return;

    // Revenue Chart
    const revCtx = document.getElementById('revenue-chart');
    if (revCtx) {
      revenueChart = new Chart(revCtx, {
        type: 'line',
        data: { labels: [], datasets: [{ label: 'Revenue', data: [], borderColor: '#ccff00', backgroundColor: 'rgba(204,255,0,0.1)', fill: true, tension: 0.4, pointRadius: 0 }] },
        options: getChartOptions('$')
      });
    }

    // Orders vs Visitors
    const ovCtx = document.getElementById('orders-visitors-chart');
    if (ovCtx) {
      ordersVisitorsChart = new Chart(ovCtx, {
        type: 'bar',
        data: { labels: [], datasets: [
          { label: 'Orders', data: [], backgroundColor: '#ccff00' },
          { label: 'Visitors', data: [], backgroundColor: 'rgba(204,255,0,0.3)' }
        ]},
        options: getChartOptions('')
      });
    }

    // Top Products
    const tpCtx = document.getElementById('top-products-chart');
    if (tpCtx) {
      topProductsChart = new Chart(tpCtx, {
        type: 'bar',
        data: { labels: [], datasets: [{ label: 'Revenue', data: [], backgroundColor: '#ccff00', indexAxis: 'y' }]},
        options: { ...getChartOptions('$'), indexAxis: 'y', plugins: { legend: { display: false } } }
      });
    }

    // Traffic Sources
    const tsCtx = document.getElementById('traffic-sources-chart');
    if (tsCtx) {
      trafficSourcesChart = new Chart(tsCtx, {
        type: 'doughnut',
        data: { labels: ['Direct', 'Search', 'Social', 'Referral', 'Email'], datasets: [{ data: [40, 30, 15, 10, 5], backgroundColor: ['#ccff00', '#8be9fd', '#ff79c6', '#bd93f9', '#f1fa8c'], borderWidth: 0 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#edeae3', font: { family: 'JetBrains Mono', size: 10 } } } } }
      });
    }
  }

  function getChartOptions(prefix = '') {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#121219',
          titleColor: '#edeae3',
          bodyColor: '#edeae3',
          borderColor: 'rgba(237,234,227,0.1)',
          borderWidth: 1,
          padding: 12,
          displayColors: false,
          callbacks: {
            label: ctx => `${ctx.dataset.label}: ${prefix}${ctx.parsed.y.toLocaleString()}`
          }
        }
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: '#7a766e', font: { family: 'JetBrains Mono', size: 10 } } },
        y: { grid: { color: 'rgba(237,234,227,0.05)' }, ticks: { color: '#7a766e', font: { family: 'JetBrains Mono', size: 10 }, callback: val => prefix + val.toLocaleString() } }
      }
    };
  }

  function updateCharts(orders, products) {
    const days = currentPeriod === '7d' ? 7 : currentPeriod === '30d' ? 30 : currentPeriod === '90d' ? 90 : 365;
    const labels = [];
    const revenueData = [];
    const orderData = [];
    const visitorData = [];

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
      const dayEnd = dayStart + 86400000;

      labels.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));

      const dayOrders = orders.filter(o => {
        const t = new Date(o.createdAt).getTime();
        return t >= dayStart && t < dayEnd;
      });

      const dayRevenue = dayOrders.reduce((s, o) => s + o.total, 0);
      revenueData.push(dayRevenue);
      orderData.push(dayOrders.length);
      visitorData.push(Math.floor(dayOrders.length * (3 + Math.random() * 5)));
    }

    if (revenueChart) {
      revenueChart.data.labels = labels;
      revenueChart.data.datasets[0].data = revenueData;
      revenueChart.update('none');
    }
    if (ordersVisitorsChart) {
      ordersVisitorsChart.data.labels = labels;
      ordersVisitorsChart.data.datasets[0].data = orderData;
      ordersVisitorsChart.data.datasets[1].data = visitorData;
      ordersVisitorsChart.update('none');
    }

    // Top products
    const topProducts = products.slice().sort((a, b) => ((b.sold || 0) * b.price) - ((a.sold || 0) * a.price)).slice(0, 8);
    if (topProductsChart) {
      topProductsChart.data.labels = topProducts.map(p => p.name);
      topProductsChart.data.datasets[0].data = topProducts.map(p => (p.sold || 0) * p.price);
      topProductsChart.update('none');
    }
  }

  function renderCategoryTable() {
    const { store } = window.Admin;
    const products = store.products || [];
    const orders = store.orders || [];

    const categories = [...new Set(products.map(p => p.category))];
    const rows = categories.map(cat => {
      const catProducts = products.filter(p => p.category === cat);
      const catOrders = orders.filter(o => o.items.some(i => catProducts.some(cp => cp.id === i.productId)));
      const revenue = catOrders.reduce((s, o) => s + o.items.filter(i => catProducts.some(cp => cp.id === i.productId)).reduce((s2, i) => s2 + i.price * i.qty, 0), 0);
      const orderCount = catOrders.length;
      const visitors = Math.floor(orderCount * (3 + Math.random() * 5));
      const conversion = visitors > 0 ? (orderCount / visitors * 100).toFixed(2) : 0;
      const aov = orderCount > 0 ? revenue / orderCount : 0;

      return `<tr>
        <td><span class="category-tag">${cat}</span></td>
        <td>${formatCurrency(revenue)}</td>
        <td>${orderCount}</td>
        <td>${conversion}%</td>
        <td>${formatCurrency(aov)}</td>
      </tr>`;
    }).join('');

    document.getElementById('category-table-body').innerHTML = rows || '<tr class="empty-row"><td colspan="5">No data</td></tr>';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
