// App State
let activeCategory = '';
let itemsPerPage = 50;

// State for bidirectional pagination using cursor history tracking
let cursorHistory = [null]; 
let currentCursorIndex = 0;
let nextCursorValue = null;

// DOM Selectors
const categorySelect = document.getElementById('category-select');
const limitSelect = document.getElementById('limit-select');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const productTableBody = document.getElementById('product-list-body');
const loadingIndicator = document.getElementById('loading-overlay');
const emptyStateDiv = document.getElementById('empty-state');
const debugLatency = document.getElementById('query-latency');
const currentPageNum = document.getElementById('current-page-num');
const activeCursorBox = document.getElementById('active-cursor');
const simulateBtn = document.getElementById('simulate-insert-btn');
const toastAlert = document.getElementById('simulation-toast');

// Init application when document loads
document.addEventListener('DOMContentLoaded', async () => {
  setupHandlers();
  await loadCategories();
  await loadProducts(null);
});

// Configure event listeners
function setupHandlers() {
  // Category filter dropdown change handler
  categorySelect.addEventListener('change', (e) => {
    activeCategory = e.target.value;
    resetPaginationState();
    loadProducts(null);
  });

  // Items per page change handler
  limitSelect.addEventListener('change', (e) => {
    itemsPerPage = parseInt(e.target.value) || 50;
    resetPaginationState();
    loadProducts(null);
  });

  // Previous page click handler
  prevBtn.addEventListener('click', () => {
    if (currentCursorIndex > 0) {
      currentCursorIndex--;
      const olderCursor = cursorHistory[currentCursorIndex];
      loadProducts(olderCursor);
    }
  });

  // Next page click handler
  nextBtn.addEventListener('click', () => {
    if (nextCursorValue) {
      currentCursorIndex++;
      // If we haven't visited this page index before, push the nextCursorValue
      if (currentCursorIndex >= cursorHistory.length) {
        cursorHistory.push(nextCursorValue);
      }
      loadProducts(nextCursorValue);
    }
  });

  // Simulation button handler
  simulateBtn.addEventListener('click', runInsertSimulation);
}

// Reset pagination to first page
function resetPaginationState() {
  cursorHistory = [null];
  currentCursorIndex = 0;
  nextCursorValue = null;
  prevBtn.disabled = true;
  nextBtn.disabled = true;
}

// Load categories list from database API
async function loadCategories() {
  try {
    const res = await fetch('/api/categories');
    if (!res.ok) throw new Error('Could not fetch categories');
    
    const data = await res.json();
    data.categories.sort().forEach(categoryName => {
      const option = document.createElement('option');
      option.value = categoryName;
      option.textContent = categoryName;
      categorySelect.appendChild(option);
    });
  } catch (error) {
    console.error('Error fetching categories:', error);
  }
}

// Fetch products from server
async function loadProducts(cursor = null) {
  showLoader(true);
  
  // Format query parameters
  const cursorParam = cursor ? `&cursor=${encodeURIComponent(cursor)}` : '';
  const categoryParam = activeCategory ? `&category=${encodeURIComponent(activeCategory)}` : '';
  const requestUrl = `/api/products?limit=${itemsPerPage}${categoryParam}${cursorParam}`;

  const requestStartTime = Date.now();

  try {
    const res = await fetch(requestUrl);
    if (!res.ok) throw new Error('Server returned an error');

    const data = await res.json();
    const duration = Date.now() - requestStartTime;

    // Update metrics cards
    debugLatency.textContent = `${duration} ms (DB Query: ${data.debug.query_duration_ms} ms)`;
    currentPageNum.textContent = currentCursorIndex + 1;
    nextCursorValue = data.next_cursor;
    activeCursorBox.value = nextCursorValue || 'null (end of catalog)';

    // Render database results to UI table
    renderTableRows(data.products);
    updateButtons();

  } catch (error) {
    console.error('Error fetching products:', error);
    productTableBody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: #ef4444;">Error loading data: ${error.message}</td></tr>`;
  } finally {
    showLoader(false);
  }
}

// Render product list to table rows

function renderTableRows(products) {
  productTableBody.innerHTML = '';

  if (!products || products.length === 0) {
    emptyStateDiv.classList.remove('hidden');
    return;
  }

  emptyStateDiv.classList.add('hidden');

  products.forEach(product => {
    const tr = document.createElement('tr');
    
    // Convert creation date to readable string
    const dateFormatted = new Date(product.created_at).toLocaleString();

    tr.innerHTML = `
      <td>
        <div class="product-name">${sanitizeHTML(product.name)}</div>
        <div style="font-size: 0.75rem; color: #6b7280; margin-top: 3px;">ID: ${product._id}</div>
      </td>
      <td>
        <span class="product-category">${sanitizeHTML(product.category)}</span>
      </td>
      <td class="product-price">
        $${product.price.toFixed(2)}
      </td>
      <td class="product-date">
        ${dateFormatted}
      </td>
    `;
    productTableBody.appendChild(tr);
  });
}

// Enable/Disable pagination buttons
function updateButtons() {
  // If we are on Page 1 (index 0), disable Previous
  prevBtn.disabled = currentCursorIndex === 0;
  
  // If next cursor is null, we reached the end, disable Next
  nextBtn.disabled = nextCursorValue === null;
}

// Trigger background simulation inserts API
async function runInsertSimulation() {
  simulateBtn.disabled = true;
  simulateBtn.textContent = 'Simulating...';

  try {
    const res = await fetch('/api/products/simulate-insert', { method: 'POST' });
    if (!res.ok) throw new Error('Simulation API returned error');

    toastAlert.textContent = '⚡ Inserted 50 new items in background. Go to Page 1 or click Next to check stability!';
    toastAlert.classList.remove('hidden');

    setTimeout(() => {
      toastAlert.classList.add('hidden');
    }, 6000);

  } catch (error) {
    alert(`Simulation failed: ${error.message}`);
  } finally {
    simulateBtn.disabled = false;
    simulateBtn.innerHTML = '<span class="btn-icon">⚡</span> Simulate 50 Inserts';
  }
}

// Toggle loading screen spinner
function showLoader(visible) {
  if (visible) {
    loadingIndicator.classList.remove('hidden');
  } else {
    loadingIndicator.classList.add('hidden');
  }
}

// Standard HTML Sanitizer to prevent XSS
function sanitizeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
