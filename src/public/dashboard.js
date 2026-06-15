/* =============================================
   dashboard.js — Finance Tracker Dashboard
   =============================================
   Handles all dashboard interactivity:
   - Section navigation
   - Transaction CRUD
   - Budget management + progress
   - Monthly reports with currency conversion
   - Category management
   - Receipt upload
   - Toast notifications
============================================= */

const API = ''
let token = localStorage.getItem('token')
let allCategories = []
let displayCurrency = 'INR'
let lastAddedCategoryId = null
let currentPage = 1
let currentPagination = null

const DEFAULT_EXPENSE_CATEGORIES = [
  'Food & Dining', 'Transportation', 'Utilities', 'Entertainment',
  'Shopping', 'Healthcare', 'Groceries', 'Rent', 'Insurance'
]
const DEFAULT_INCOME_CATEGORIES = [
  'Salary', 'Freelance', 'Investments', 'Bonus', 'Gifts'
]

// ─── On load ────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  // Handle token from Google OAuth redirect (query param)
  const urlParams = new URLSearchParams(window.location.search)
  const queryToken = urlParams.get('token')
  if (queryToken) {
    localStorage.setItem('token', queryToken)
    token = queryToken
    window.history.replaceState({}, '', '/dashboard.html')
  }

  if (!token) {
    window.location.href = '/'
    return
  }

  // Set default dates
  const today = new Date()
  const txDateEl = document.getElementById('tx-date')
  if (txDateEl) txDateEl.value = today.toISOString().split('T')[0]
  const receiptDateEl = document.getElementById('receipt-date')
  if (receiptDateEl) receiptDateEl.value = today.toISOString().split('T')[0]

  const budgetMonthEl = document.getElementById('budget-month')
  const budgetYearEl = document.getElementById('budget-year')
  const reportMonthEl = document.getElementById('report-month')
  const reportYearEl = document.getElementById('report-year')
  if (budgetMonthEl) budgetMonthEl.value = today.getMonth() + 1
  if (budgetYearEl) budgetYearEl.value = today.getFullYear()
  if (reportMonthEl) reportMonthEl.value = today.getMonth() + 1
  if (reportYearEl) reportYearEl.value = today.getFullYear()

  const budgetMonthLabel = document.getElementById('budget-month-label')
  if (budgetMonthLabel) {
    budgetMonthLabel.textContent = today.toLocaleString('default', { month: 'long', year: 'numeric' })
  }

  // Initial data load
  loadProfile()
  loadCategories()
  loadSummary()
  populateMonthFilter()
  loadTransactions()
  loadBudgetProgress()
  loadRecurringExpenses()
})

// ─── Auth ────────────────────────────────────────────────────
function authHeaders() {
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
}

function handleLogout() {
  localStorage.removeItem('token')
  window.location.href = '/'
}

// ─── Section Navigation ──────────────────────────────────────
function showSection(name) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'))
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'))
  document.getElementById('section-' + name)?.classList.add('active')
  document.getElementById('nav-' + name)?.classList.add('active')

  // Lazy-load data when switching sections
  if (name === 'budgets') loadBudgetProgress()
  if (name === 'categories') loadCategories()
  if (name === 'recurring') loadRecurringExpenses()
  if (name === 'overview') { loadSummary(); loadTransactions(); }
}

// ─── Toast Notifications ─────────────────────────────────────
function toast(message, type = 'info') {
  const container = document.getElementById('toast-container')
  const el = document.createElement('div')
  el.className = `toast ${type}`
  const icons = { success: '✅', error: '❌', info: 'ℹ️' }
  el.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${message}</span>`
  container.appendChild(el)
  setTimeout(() => el.remove(), 4000)
}

// ─── Currency ────────────────────────────────────────────────
function onCurrencyChange() {
  displayCurrency = document.getElementById('global-currency').value
  loadSummary()
}

function currencySymbol(code) {
  const symbols = { INR: '₹', USD: '$', EUR: '€', GBP: '£', JPY: '¥', AED: 'د.إ', SGD: 'S$', CAD: 'C$', AUD: 'A$' }
  return symbols[code] || code + ' '
}

function formatAmount(amount, currency) {
  return currencySymbol(currency) + Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

// ─── Profile ─────────────────────────────────────────────────
async function loadProfile() {
  try {
    const res = await fetch(`${API}/api/profile`, { headers: authHeaders() })
    if (!res.ok) { window.location.href = '/'; return }
    const data = await res.json()
    document.getElementById('welcome-msg').textContent = `👋 Welcome, ${data.name}`
  } catch (e) {
    console.error('Profile load failed', e)
  }
}

// ─── Dashboard Summary ───────────────────────────────────────
async function loadSummary() {
  try {
    const currency = displayCurrency
    const now = new Date()
    const res = await fetch(
      `${API}/api/reports/summary?currency=${currency}`,
      { headers: authHeaders() }
    )
    const data = await res.json()
    const sym = currencySymbol(currency)
    document.getElementById('total-income').textContent = formatAmount(data.totalIncome, currency)
    document.getElementById('total-expense').textContent = formatAmount(data.totalExpense, currency)
    document.getElementById('total-savings').textContent = formatAmount(data.totalSavings, currency)

    // Update charts
    updateOverviewChart(data.monthlyTrend)
    updateCategoryChart(data.expenseByCategory)
  } catch (e) {
    console.error('Summary load failed', e)
  }
}

let overviewChart = null
let categoryChart = null

function updateOverviewChart(monthlyTrend) {
  const ctx = document.getElementById('chart-overview')?.getContext('2d')
  if (!ctx) return

  const months = monthlyTrend.map(d => d.month.slice(5))
  const income = monthlyTrend.map(d => d.income)
  const expense = monthlyTrend.map(d => d.expense)

  if (overviewChart) overviewChart.destroy()

  overviewChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: months,
      datasets: [
        {
          label: 'Income',
          data: income,
          backgroundColor: '#27ae60',
          borderColor: '#27ae60',
          borderWidth: 1
        },
        {
          label: 'Expenses',
          data: expense,
          backgroundColor: '#e74c3c',
          borderColor: '#e74c3c',
          borderWidth: 1
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top',
          labels: { usePointStyle: true, padding: 20 }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { callback: v => '₹' + v.toLocaleString() }
        }
      }
    }
  })
}

function updateCategoryChart(expenseByCategory) {
  const ctx = document.getElementById('chart-category')?.getContext('2d')
  if (!ctx || !expenseByCategory.length) return

  const categories = expenseByCategory.slice(0, 5).map(c => c.category)
  const amounts = expenseByCategory.slice(0, 5).map(c => c.amount)
  const colors = ['#3498db', '#e74c3c', '#f39c12', '#9b59b6', '#1abc9c']

  if (categoryChart) categoryChart.destroy()

  categoryChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: categories,
      datasets: [{
        data: amounts,
        backgroundColor: colors
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: { padding: 20 }
        }
      }
    }
  })
}

// ─── Categories ──────────────────────────────────────────────
async function loadCategories() {
  try {
    const res = await fetch(`${API}/api/categories`, { headers: authHeaders() })
    allCategories = await res.json()
    renderCategoryList()
    populateCategoryDropdowns()
  } catch (e) {
    console.error('Categories load failed', e)
  }
}

function renderCategoryList() {
  const list = document.getElementById('cat-list')
  if (!list) return
  if (!allCategories.length) {
    list.innerHTML = '<div class="empty-state"><div class="empty-icon">🏷️</div>No categories yet.</div>'
    return
  }
  list.innerHTML = allCategories.map(c => `
    <div class="cat-row">
      <span>${c.name} <span class="badge badge-${c.type.toLowerCase()}">${c.type}</span></span>
      <button class="btn-danger btn-sm" onclick="deleteCategory('${c.id}')">Delete</button>
    </div>
  `).join('')
}

function populateCategoryDropdowns(prefix = '') {
  const expenseCats = allCategories.filter(c => c.type === 'EXPENSE')
  const incomeCats = allCategories.filter(c => c.type === 'INCOME')

  const buildCategoryOptions = (cats, defaultList) => {
    const existingNames = new Set(cats.map(c => c.name))
    const suggestedCats = defaultList.filter(name => !existingNames.has(name))

    let html = cats.map(c => `<option value="${c.id}">${c.name}</option>`).join('')

    if (suggestedCats.length > 0) {
      html += suggestedCats.map(name => `<option value="__suggest__${name}">${name} (+ create)</option>`).join('')
    }

    return html
  }

  // Transaction category (changes with type)
  const txCat = document.getElementById(prefix ? `${prefix}-category` : 'tx-category')
  if (txCat) {
    const typeEl = document.getElementById(prefix ? `${prefix}-type` : 'tx-type')
    const type = typeEl?.value || 'EXPENSE'
    const cats = type === 'EXPENSE' ? expenseCats : incomeCats
    const defaultList = type === 'EXPENSE' ? DEFAULT_EXPENSE_CATEGORIES : DEFAULT_INCOME_CATEGORIES

    txCat.innerHTML = '<option value="">— Select category —</option>' +
      '<option value="__add__" style="font-weight: bold; color: var(--primary)">+ Add New Category</option>' +
      buildCategoryOptions(cats, defaultList)

    // Auto-select last added category if applicable
    if (lastAddedCategoryId && type === (txCat.dataset.lastType || 'EXPENSE')) {
      txCat.value = lastAddedCategoryId
      txCat.dataset.lastType = type
      lastAddedCategoryId = null
    } else {
      txCat.dataset.lastType = type
    }

    // Add change listener for category selection
    txCat.onchange = function() {
      if (this.value === '__add__') {
        showAddCategoryModal(`${prefix || 'tx'}-category`)
        this.value = ''
      } else if (this.value.startsWith('__suggest__')) {
        const categoryName = this.value.replace('__suggest__', '')
        const type = document.getElementById(prefix ? `${prefix}-type` : 'tx-type')?.value || 'EXPENSE'
        createSuggestedCategory(categoryName, type, prefix || 'tx')
        this.value = ''
      }
    }
  }

  // Budget category (expense only)
  const budgetCat = document.getElementById('budget-category')
  if (budgetCat && !prefix) {
    budgetCat.innerHTML = '<option value="">— Select category —</option>' +
      '<option value="__add__" style="font-weight: bold; color: var(--primary)">+ Add New Category</option>' +
      buildCategoryOptions(expenseCats, DEFAULT_EXPENSE_CATEGORIES)

    // Auto-select last added category
    if (lastAddedCategoryId) {
      budgetCat.value = lastAddedCategoryId
      lastAddedCategoryId = null
    }

    budgetCat.onchange = function() {
      if (this.value === '__add__') {
        showAddCategoryModal('budget-category')
        this.value = ''
      } else if (this.value.startsWith('__suggest__')) {
        const categoryName = this.value.replace('__suggest__', '')
        createSuggestedCategory(categoryName, 'EXPENSE', 'budget')
        this.value = ''
      }
    }
  }

  // Recurring category dropdown
  const recCat = document.getElementById('rec-category')
  if (recCat && !prefix) {
    recCat.innerHTML = '<option value="">— Select category —</option>' +
      '<option value="__add__" style="font-weight: bold; color: var(--primary)">+ Add New Category</option>' +
      buildCategoryOptions(expenseCats, DEFAULT_EXPENSE_CATEGORIES)

    // Auto-select last added category
    if (lastAddedCategoryId) {
      recCat.value = lastAddedCategoryId
      lastAddedCategoryId = null
    }

    recCat.onchange = function() {
      if (this.value === '__add__') {
        showAddCategoryModal('rec-category')
        this.value = ''
      } else if (this.value.startsWith('__suggest__')) {
        const categoryName = this.value.replace('__suggest__', '')
        createSuggestedCategory(categoryName, 'EXPENSE', 'rec')
        this.value = ''
      }
    }
  }
}

function onTxTypeChange() {
  populateCategoryDropdowns()
  const catGroup = document.getElementById('tx-category-group')
  if (catGroup) {
    catGroup.style.display = document.getElementById('tx-type').value === 'EXPENSE' ? 'block' : 'none'
  }
}

function quickAddIncome() {
  document.getElementById('tx-type').value = 'INCOME'
  onTxTypeChange()
  showSection('transactions')
  document.getElementById('tx-amount').focus()
}

function quickAddExpense() {
  document.getElementById('tx-type').value = 'EXPENSE'
  onTxTypeChange()
  showSection('transactions')
  document.getElementById('tx-amount').focus()
}

// ─── Quick Transaction Modal ──────────────────────────────────
function showAddTransactionModal() {
  const modal = document.getElementById('modal-quick-tx')
  document.getElementById('modal-tx-date').value = new Date().toISOString().split('T')[0]
  document.getElementById('modal-tx-type').value = 'EXPENSE'
  onModalTxTypeChange()
  modal.style.display = 'flex'
  document.getElementById('modal-tx-amount').focus()
}

function showFABOptions() {
  const modal = document.getElementById('modal-fab-options')
  if (modal) modal.style.display = 'flex'
}

function closeFABOptions() {
  const modal = document.getElementById('modal-fab-options')
  if (modal) modal.style.display = 'none'
}

function selectFABOption(type) {
  closeFABOptions()
  if (type === 'transaction') {
    showAddTransactionModal()
  } else if (type === 'csv') {
    showSection('transactions')
    document.getElementById('csv-file').focus()
  }
}

function populateMonthFilter() {
  const select = document.getElementById('filter-month')
  if (!select) return

  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth()

  select.innerHTML = '<option value="">All Months</option>'

  // Add last 12 months
  for (let i = 0; i < 12; i++) {
    const date = new Date(currentYear, currentMonth - i, 1)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const label = date.toLocaleString('default', { month: 'long', year: 'numeric' })
    const option = document.createElement('option')
    option.value = `${year}-${month}`
    option.textContent = label
    select.appendChild(option)
  }
}

function closeQuickTxModal() {
  document.getElementById('modal-quick-tx').style.display = 'none'
}

function onModalTxTypeChange() {
  const catGroup = document.getElementById('modal-tx-cat-group')
  const type = document.getElementById('modal-tx-type').value
  catGroup.style.display = type === 'EXPENSE' ? 'block' : 'none'
  if (type === 'EXPENSE') {
    populateModalCategoryDropdown()
  }
}

function populateModalCategoryDropdown() {
  const select = document.getElementById('modal-tx-cat')
  const expenseCats = allCategories.filter(c => c.type === 'EXPENSE')
  const existingNames = new Set(expenseCats.map(c => c.name))
  const suggestedCats = DEFAULT_EXPENSE_CATEGORIES.filter(name => !existingNames.has(name))

  select.innerHTML = '<option value="">— Select category —</option>'

  expenseCats.forEach(cat => {
    const opt = document.createElement('option')
    opt.value = cat.id
    opt.textContent = cat.name
    select.appendChild(opt)
  })

  if (suggestedCats.length > 0) {
    suggestedCats.forEach(name => {
      const opt = document.createElement('option')
      opt.value = `__suggest__${name}`
      opt.textContent = `${name} (+ create)`
      select.appendChild(opt)
    })
  }

  const addOpt = document.createElement('option')
  addOpt.value = '__add__'
  addOpt.textContent = '+ Add New Category'
  addOpt.style.fontWeight = 'bold'
  addOpt.style.color = 'var(--primary)'
  select.appendChild(addOpt)
}

async function onModalCategoryChange() {
  const val = document.getElementById('modal-tx-cat').value
  if (val === '__add__') {
    closeQuickTxModal()
    showAddCategoryModal('quick-tx')
  } else if (val.startsWith('__suggest__')) {
    const categoryName = val.replace('__suggest__', '')
    try {
      const res = await fetch(`${API}/api/categories`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ name: categoryName, type: 'EXPENSE' })
      })

      const data = await res.json()
      if (!res.ok) {
        toast(data.message || 'Failed to create category', 'error')
        return
      }

      lastAddedCategoryId = data.id
      await loadCategories()
      toast(`Category "${categoryName}" created!`, 'success')

      // Auto-select in modal
      document.getElementById('modal-tx-cat').value = data.id
    } catch (e) {
      toast('Error creating category', 'error')
    }
  }
}

async function submitQuickTransaction() {
  const amount = document.getElementById('modal-tx-amount').value
  const description = document.getElementById('modal-tx-desc').value.trim()
  const type = document.getElementById('modal-tx-type').value
  const currency = document.getElementById('modal-tx-curr').value
  const categoryId = type === 'EXPENSE' ? document.getElementById('modal-tx-cat').value : null
  const date = document.getElementById('modal-tx-date').value

  if (!amount || !date) {
    toast('Amount and date are required', 'error')
    return
  }

  try {
    const res = await fetch(`${API}/api/transactions`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        amount: Number(amount),
        description,
        type,
        currency,
        categoryId: categoryId || null,
        date
      })
    })

    const data = await res.json()
    if (!res.ok) {
      toast(data.message || 'Failed to add transaction', 'error')
      return
    }

    closeQuickTxModal()
    await loadTransactions()
    await loadSummary()
    toast('Transaction created!', 'success')
  } catch (e) {
    toast('Error creating transaction', 'error')
  }
}

// ─── Create Suggested Category ────────────────────────────────
async function createSuggestedCategory(name, type, dropdownPrefix = '') {
  try {
    const res = await fetch(`${API}/api/categories`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ name, type })
    })

    const data = await res.json()
    if (!res.ok) {
      toast(data.message || 'Failed to create category', 'error')
      return
    }

    lastAddedCategoryId = data.id
    await loadCategories()
    toast(`Category "${name}" created!`, 'success')

    // Auto-select the newly created category in the appropriate dropdown
    setTimeout(() => {
      const dropdownId = dropdownPrefix ? `${dropdownPrefix}-category` : 'tx-category'
      const dropdown = document.getElementById(dropdownId)
      if (dropdown && dropdown.querySelector(`option[value="${data.id}"]`)) {
        dropdown.value = data.id
      }
    }, 300)
  } catch (e) {
    toast('Error creating category', 'error')
  }
}

// ─── Add Category Modal ────────────────────────────────────────
function showAddCategoryModal(source = null) {
  const modal = document.getElementById('modal-add-cat')
  modal.dataset.source = source || 'quick-tx'
  modal.style.display = 'flex'
  document.getElementById('modal-cat-name').focus()
}

function closeAddCategoryModal() {
  document.getElementById('modal-add-cat').style.display = 'none'
}

async function submitQuickCategory() {
  const name = document.getElementById('modal-cat-name').value.trim()
  const type = document.getElementById('modal-cat-type').value

  if (!name) {
    toast('Category name is required', 'error')
    return
  }

  try {
    const res = await fetch(`${API}/api/categories`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ name, type })
    })

    const data = await res.json()
    if (!res.ok) {
      toast(data.message || 'Failed to add category', 'error')
      return
    }

    lastAddedCategoryId = data.id
    document.getElementById('modal-cat-name').value = ''
    document.getElementById('modal-cat-type').value = 'EXPENSE'
    closeAddCategoryModal()
    await loadCategories()
    toast(`Category "${name}" created!`, 'success')

    // Reopen quick transaction modal if that was the source
    const modal = document.getElementById('modal-add-cat')
    if (modal.dataset.source === 'quick-tx') {
      setTimeout(() => showAddTransactionModal(), 300)
    }
  } catch (e) {
    toast('Error creating category', 'error')
  }
}

async function addCategory() {
  const name = document.getElementById('cat-name').value.trim()
  const type = document.getElementById('cat-type').value
  if (!name) { toast('Please enter a category name', 'error'); return }

  try {
    const res = await fetch(`${API}/api/categories`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ name, type })
    })
    const data = await res.json()
    if (!res.ok) { toast(data.message || 'Failed to add category', 'error'); return }
    lastAddedCategoryId = data.id
    document.getElementById('cat-name').value = ''
    await loadCategories()
    toast(`Category "${name}" added!`, 'success')
  } catch (e) {
    toast('Error adding category', 'error')
  }
}

async function deleteCategory(id) {
  if (!confirm('Delete this category? Existing transactions will become uncategorized.')) return
  try {
    const res = await fetch(`${API}/api/categories/${id}`, {
      method: 'DELETE', headers: authHeaders()
    })
    if (!res.ok) { toast('Failed to delete category', 'error'); return }
    await loadCategories()
    toast('Category deleted', 'success')
  } catch (e) {
    toast('Error deleting category', 'error')
  }
}

// ─── CSV Import ──────────────────────────────────────────────
async function importCSV() {
  const fileInput = document.getElementById('csv-file')
  const file = fileInput.files[0]

  if (!file) {
    toast('Please select a CSV file', 'error')
    return
  }

  if (!file.name.endsWith('.csv')) {
    toast('Please select a valid CSV file', 'error')
    return
  }

  const btn = document.getElementById('btn-import-csv')
  btn.disabled = true
  btn.textContent = 'Importing...'

  try {
    const formData = new FormData()
    formData.append('csvFile', file)

    const res = await fetch(`${API}/api/transactions/import-csv`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData
    })

    const data = await res.json()

    if (!res.ok) {
      toast(data.message || 'Import failed', 'error')
      return
    }

    // Show summary
    const summary = document.getElementById('import-summary')
    document.getElementById('summary-imported').textContent = data.summary.imported
    document.getElementById('summary-duplicates').textContent = data.summary.duplicates
    document.getElementById('summary-errors').textContent = data.summary.errors

    // Show errors if any
    if (data.errors && data.errors.length > 0) {
      const errorsList = document.getElementById('errors-list')
      errorsList.innerHTML = data.errors.map(err =>
        `<div style="margin-bottom:8px">Row ${err.row}: ${err.message}</div>`
      ).join('')
      document.getElementById('import-errors').style.display = 'block'
    } else {
      document.getElementById('import-errors').style.display = 'none'
    }

    summary.style.display = 'block'

    // Clear file input
    fileInput.value = ''

    // Reload transactions
    await loadTransactions()
    await loadSummary()

    toast(`Successfully imported ${data.summary.imported} transactions!`, 'success')
  } catch (e) {
    toast('Error importing CSV', 'error')
    console.error(e)
  } finally {
    btn.disabled = false
    btn.textContent = 'Import Transactions'
  }
}

// ─── Transactions ────────────────────────────────────────────
async function loadTransactions(page = 1) {
  try {
    const typeFilter = document.getElementById('filter-type')?.value || ''
    const monthFilter = document.getElementById('filter-month')?.value || ''
    const params = new URLSearchParams()
    if (typeFilter) params.append('type', typeFilter)
    if (monthFilter) {
      const [year, month] = monthFilter.split('-')
      const startDate = new Date(year, parseInt(month) - 1, 1).toISOString().split('T')[0]
      const endDate = new Date(year, parseInt(month), 0).toISOString().split('T')[0]
      params.append('from', startDate)
      params.append('to', endDate)
    }
    params.append('page', page)
    params.append('limit', 25)
    const url = `${API}/api/transactions${params.toString() ? `?${params.toString()}` : ''}`
    const res = await fetch(url, { headers: authHeaders() })
    const result = await res.json()

    currentPage = page
    currentPagination = result.pagination

    renderTransactionTable(result.data, 'tx-body', true)
    renderTransactionTable(result.data.slice(0, 5), 'overview-tx-body', false)
    renderPaginationControls()
  } catch (e) {
    console.error('Transactions load failed', e)
  }
}

function renderPaginationControls() {
  const container = document.getElementById('pagination-controls')
  if (!container || !currentPagination) return

  const { page, pages, total } = currentPagination

  if (pages <= 1) {
    container.innerHTML = ''
    return
  }

  let html = `<div style="display:flex;align-items:center;justify-content:space-between;margin-top:16px">`
  html += `<div style="font-size:13px;color:var(--text-muted)">Showing page <strong>${page}</strong> of <strong>${pages}</strong> (${total} total)</div>`
  html += `<div style="display:flex;gap:8px">`

  if (page > 1) {
    html += `<button class="btn-secondary btn-sm" onclick="loadTransactions(${page - 1})">← Previous</button>`
  }

  if (page < pages) {
    html += `<button class="btn-secondary btn-sm" onclick="loadTransactions(${page + 1})">Next →</button>`
  }

  html += `</div></div>`
  container.innerHTML = html
}

function renderTransactionTable(data, tbodyId, showActions) {
  const tbody = document.getElementById(tbodyId)
  if (!tbody) return

  if (!data.length) {
    const cols = showActions ? 8 : 5
    tbody.innerHTML = `<tr><td colspan="${cols}" class="empty-state"><div class="empty-icon">💳</div>No transactions yet.</td></tr>`
    return
  }

  tbody.innerHTML = data.map(t => {
    const isIncome = t.type === 'INCOME'
    const amtClass = isIncome ? 'amount-income' : 'amount-expense'
    const amtSign = isIncome ? '+' : (Number(t.amount) < 0 ? '' : '-')
    const dateStr = new Date(t.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    const receipt = t.receiptUrl
      ? `<a class="receipt-link" href="${t.receiptUrl}" target="_blank">View 📎</a>`
      : `<span class="text-muted">—</span>`
    const actions = showActions ? `
      <td>
        <button class="btn-secondary btn-sm" onclick="editTransaction('${t.id}')">Edit</button>
        <button class="btn-danger btn-sm" style="margin-left:4px" onclick="deleteTransaction('${t.id}')">Delete</button>
      </td>` : ''

    return `
      <tr>
        <td>${dateStr}</td>
        <td>${t.description || '<span class="text-muted">—</span>'}</td>
        <td>${t.category?.name || '<span class="text-muted">—</span>'}</td>
        <td><span class="badge badge-${t.type.toLowerCase()}">${t.type}</span></td>
        <td class="${amtClass}">${amtSign}${currencySymbol(t.currency)}${Number(t.amount).toFixed(2)}</td>
        ${showActions ? `<td class="text-muted">${t.currency}</td><td>${receipt}</td>` : ''}
        ${actions}
      </tr>`
  }).join('')
}

async function addTransaction() {
  const amount = document.getElementById('tx-amount').value
  const description = document.getElementById('tx-description').value.trim()
  const type = document.getElementById('tx-type').value
  const currency = document.getElementById('tx-currency').value
  const categoryId = document.getElementById('tx-category').value || null
  const date = document.getElementById('tx-date').value
  const fileInput = document.getElementById('tx-file')
  const file = fileInput?.files[0]

  if (!amount || !date) { toast('Amount and date are required', 'error'); return }

  const btn = document.getElementById('btn-add-tx')
  btn.disabled = true; btn.textContent = 'Adding…'

  try {
    let res

    if (file) {
      // With receipt
      const formData = new FormData()
      formData.append('amount', amount)
      formData.append('description', description)
      formData.append('type', type)
      formData.append('currency', currency)
      formData.append('categoryId', categoryId || '')
      formData.append('date', date)
      formData.append('receipt', file)

      res = await fetch(`${API}/api/transactions/with-receipt`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      })
    } else {
      // Without receipt
      res = await fetch(`${API}/api/transactions`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ amount: Number(amount), description, type, currency, categoryId, date })
      })
    }

    const data = await res.json()
    if (!res.ok) { toast(data.message || 'Failed to add transaction', 'error'); return }

    // Reset form
    document.getElementById('tx-amount').value = ''
    document.getElementById('tx-description').value = ''
    document.getElementById('tx-date').value = new Date().toISOString().split('T')[0]
    document.getElementById('tx-category').value = ''
    if (fileInput) fileInput.value = ''

    await loadTransactions()
    await loadSummary()
    toast('Transaction added!', 'success')
  } catch (e) {
    toast('Error adding transaction', 'error')
  } finally {
    btn.disabled = false; btn.textContent = 'Add Transaction'
  }
}

async function deleteTransaction(id) {
  if (!confirm('Delete this transaction?')) return
  try {
    const res = await fetch(`${API}/api/transactions/${id}`, {
      method: 'DELETE', headers: authHeaders()
    })
    if (!res.ok) { toast('Failed to delete', 'error'); return }
    await loadTransactions()
    await loadSummary()
    toast('Transaction deleted', 'success')
  } catch (e) {
    toast('Error deleting transaction', 'error')
  }
}

async function editTransaction(id) {
  const amount = prompt('New amount (leave blank to keep):')
  const description = prompt('New description (leave blank to keep):')
  if (amount === null && description === null) return

  const body = {}
  if (amount !== null && amount !== '') body.amount = Number(amount)
  if (description !== null && description !== '') body.description = description

  try {
    const res = await fetch(`${API}/api/transactions/${id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify(body)
    })
    if (!res.ok) { const d = await res.json(); toast(d.message || 'Failed to update', 'error'); return }
    await loadTransactions()
    await loadSummary()
    toast('Transaction updated', 'success')
  } catch (e) {
    toast('Error updating transaction', 'error')
  }
}

// ─── Budgets ──────────────────────────────────────────────────
async function saveBudget() {
  const categoryId = document.getElementById('budget-category').value
  const limit = document.getElementById('budget-limit').value
  const month = document.getElementById('budget-month').value
  const year = document.getElementById('budget-year').value

  if (!categoryId) { toast('Please select a category', 'error'); return }
  if (!limit || Number(limit) <= 0) { toast('Please enter a valid limit', 'error'); return }

  try {
    const res = await fetch(`${API}/api/budgets`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ categoryId, limit: Number(limit), month: Number(month), year: Number(year) })
    })
    const data = await res.json()
    if (!res.ok) { toast(data.message || 'Failed to save budget', 'error'); return }
    await loadBudgetProgress()
    document.getElementById('budget-limit').value = ''
    toast('Budget saved!', 'success')
  } catch (e) {
    toast('Error saving budget', 'error')
  }
}

async function loadBudgetProgress() {
  try {
    const now = new Date()
    const month = now.getMonth() + 1
    const year = now.getFullYear()
    const res = await fetch(`${API}/api/budgets/progress?month=${month}&year=${year}`, {
      headers: authHeaders()
    })
    const data = await res.json()
    renderBudgetProgress(data)
  } catch (e) {
    console.error('Budget progress load failed', e)
  }
}

function renderBudgetProgress(budgets) {
  const container = document.getElementById('budget-progress-list')
  if (!container) return

  if (!budgets.length) {
    container.innerHTML = '<div class="empty-state"><div class="empty-icon">🎯</div>No budgets for this month.</div>'
    return
  }

  container.innerHTML = budgets.map(b => {
    const pct = b.percentage
    const fillClass = pct >= 100 ? 'danger' : pct >= 80 ? 'warn' : ''
    const statusText = b.isOverBudget ? '🔴 OVER BUDGET' : pct >= 80 ? '🟡 Near limit' : '🟢 On track'
    return `
      <div class="budget-card">
        <div class="budget-header">
          <span class="budget-name">${b.category?.name || 'General'}</span>
          <span style="font-size:12px;color:${b.isOverBudget ? 'var(--danger)' : 'var(--text-muted)'}">${statusText}</span>
        </div>
        <div class="progress-bar-bg">
          <div class="progress-bar-fill ${fillClass}" style="width:${Math.min(pct, 100)}%"></div>
        </div>
        <div class="budget-amounts mt-4">
          Spent: <strong>₹${b.spent.toFixed(2)}</strong> / Limit: <strong>₹${b.limit.toFixed(2)}</strong>
          <span style="float:right">${pct.toFixed(1)}%</span>
        </div>
      </div>`
  }).join('')
}

// ─── Reports ──────────────────────────────────────────────────
async function generateReport() {
  const month = document.getElementById('report-month').value
  const year = document.getElementById('report-year').value
  const currency = displayCurrency

  try {
    const res = await fetch(`${API}/api/reports/monthly?month=${month}&year=${year}&currency=${currency}`, {
      headers: authHeaders()
    })
    const data = await res.json()
    if (!res.ok) { toast(data.message || 'Failed to generate report', 'error'); return }

    const sym = currencySymbol(currency)
    document.getElementById('rep-income').textContent = formatAmount(data.totalIncome, currency)
    document.getElementById('rep-expense').textContent = formatAmount(data.totalExpense, currency)
    document.getElementById('rep-savings').textContent = formatAmount(data.savings, currency)

    const renderCats = (cats, containerId) => {
      const el = document.getElementById(containerId)
      if (!cats.length) { el.innerHTML = '<div class="text-muted">No data</div>'; return }
      el.innerHTML = cats.map(c =>
        `<div class="cat-row"><span>${c.category}</span><span>${sym}${c.amount.toFixed(2)}</span></div>`
      ).join('')
    }

    renderCats(data.incomeByCategory, 'rep-income-cats')
    renderCats(data.expenseByCategory, 'rep-expense-cats')

    document.getElementById('report-output').style.display = 'block'
    toast(`Report for ${new Date(year, month - 1).toLocaleString('default', { month: 'long' })} ${year} generated!`, 'success')

    // Store report data for downloads
    window.currentReportData = {
      month: new Date(year, month - 1).toLocaleString('default', { month: 'long' }),
      year,
      currency,
      data
    }
  } catch (e) {
    toast('Error generating report', 'error')
  }
}

function downloadReportPDF() {
  if (!window.currentReportData) { toast('Generate report first', 'error'); return }

  const { month, year, currency, data } = window.currentReportData
  const sym = currencySymbol(currency)

  const htmlContent = `
    <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
      <h1 style="color: #6c63ff; border-bottom: 2px solid #6c63ff; padding-bottom: 10px;">
        Finance Report - ${month} ${year}
      </h1>

      <div style="display: flex; gap: 20px; margin: 20px 0;">
        <div style="background: #f5f5f5; padding: 15px; border-radius: 8px; flex: 1;">
          <div style="font-weight: bold; color: #666; font-size: 12px;">Total Income</div>
          <div style="font-size: 24px; font-weight: bold; margin-top: 5px; color: #2ecc71;">
            ${sym}${data.totalIncome.toFixed(2)}
          </div>
        </div>
        <div style="background: #f5f5f5; padding: 15px; border-radius: 8px; flex: 1;">
          <div style="font-weight: bold; color: #666; font-size: 12px;">Total Expense</div>
          <div style="font-size: 24px; font-weight: bold; margin-top: 5px; color: #e74c3c;">
            ${sym}${data.totalExpense.toFixed(2)}
          </div>
        </div>
        <div style="background: #f5f5f5; padding: 15px; border-radius: 8px; flex: 1;">
          <div style="font-weight: bold; color: #666; font-size: 12px;">Net Savings</div>
          <div style="font-size: 24px; font-weight: bold; margin-top: 5px; color: #6c63ff;">
            ${sym}${data.savings.toFixed(2)}
          </div>
        </div>
      </div>

      <div style="font-size: 16px; font-weight: bold; color: #6c63ff; margin-top: 20px; margin-bottom: 10px;">
        Income by Category
      </div>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <tr style="background: #6c63ff; color: white;">
          <th style="padding: 10px; text-align: left;">Category</th>
          <th style="padding: 10px; text-align: left;">Amount</th>
        </tr>
        ${data.incomeByCategory.map((c, i) => `
          <tr style="background: ${i % 2 === 0 ? '#fff' : '#f9f9f9'};">
            <td style="padding: 10px; border-bottom: 1px solid #ddd;">${c.category}</td>
            <td style="padding: 10px; border-bottom: 1px solid #ddd;">${sym}${c.amount.toFixed(2)}</td>
          </tr>
        `).join('')}
      </table>

      <div style="font-size: 16px; font-weight: bold; color: #6c63ff; margin-top: 20px; margin-bottom: 10px;">
        Expense by Category
      </div>
      <table style="width: 100%; border-collapse: collapse;">
        <tr style="background: #6c63ff; color: white;">
          <th style="padding: 10px; text-align: left;">Category</th>
          <th style="padding: 10px; text-align: left;">Amount</th>
        </tr>
        ${data.expenseByCategory.map((c, i) => `
          <tr style="background: ${i % 2 === 0 ? '#fff' : '#f9f9f9'};">
            <td style="padding: 10px; border-bottom: 1px solid #ddd;">${c.category}</td>
            <td style="padding: 10px; border-bottom: 1px solid #ddd;">${sym}${c.amount.toFixed(2)}</td>
          </tr>
        `).join('')}
      </table>

      <p style="margin-top: 30px; color: #999; font-size: 12px;">
        Generated on ${new Date().toLocaleString()}
      </p>
    </div>
  `

  const element = document.createElement('div')
  element.innerHTML = htmlContent

  const opt = {
    margin: 10,
    filename: `Finance-Report-${month}-${year}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2 },
    jsPDF: { orientation: 'portrait', unit: 'mm', format: 'a4' }
  }

  html2pdf().set(opt).from(element).save()
  toast('Report downloaded as PDF', 'success')
}

function downloadReportHTML() {
  if (!window.currentReportData) { toast('Generate report first', 'error'); return }

  const { month, year, currency, data } = window.currentReportData
  const sym = currencySymbol(currency)

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Finance Report - ${month} ${year}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; color: #333; }
        h1 { color: #6c63ff; border-bottom: 2px solid #6c63ff; padding-bottom: 10px; }
        .summary { display: flex; gap: 20px; margin: 20px 0; }
        .block { background: #f5f5f5; padding: 15px; border-radius: 8px; flex: 1; }
        .block-title { font-weight: bold; color: #666; font-size: 12px; }
        .block-value { font-size: 24px; font-weight: bold; margin-top: 5px; }
        .income { color: #2ecc71; }
        .expense { color: #e74c3c; }
        .savings { color: #6c63ff; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        th { background: #6c63ff; color: white; padding: 10px; text-align: left; }
        td { padding: 10px; border-bottom: 1px solid #ddd; }
        tr:hover { background: #f9f9f9; }
        .section-title { font-size: 16px; font-weight: bold; color: #6c63ff; margin-top: 20px; margin-bottom: 10px; }
      </style>
    </head>
    <body>
      <h1>Finance Report - ${month} ${year}</h1>

      <div class="summary">
        <div class="block">
          <div class="block-title">Total Income</div>
          <div class="block-value income">${sym}${data.totalIncome.toFixed(2)}</div>
        </div>
        <div class="block">
          <div class="block-title">Total Expense</div>
          <div class="block-value expense">${sym}${data.totalExpense.toFixed(2)}</div>
        </div>
        <div class="block">
          <div class="block-title">Net Savings</div>
          <div class="block-value savings">${sym}${data.savings.toFixed(2)}</div>
        </div>
      </div>

      <div class="section-title">Income by Category</div>
      <table>
        <tr><th>Category</th><th>Amount</th></tr>
        ${data.incomeByCategory.map(c => `<tr><td>${c.category}</td><td>${sym}${c.amount.toFixed(2)}</td></tr>`).join('')}
      </table>

      <div class="section-title">Expense by Category</div>
      <table>
        <tr><th>Category</th><th>Amount</th></tr>
        ${data.expenseByCategory.map(c => `<tr><td>${c.category}</td><td>${sym}${c.amount.toFixed(2)}</td></tr>`).join('')}
      </table>

      <p style="margin-top:30px;color:#999;font-size:12px">Generated on ${new Date().toLocaleString()}</p>
    </body>
    </html>
  `

  const blob = new Blob([html], { type: 'text/html' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `Finance-Report-${month}-${year}.html`
  a.click()
  URL.revokeObjectURL(url)
  toast('Report downloaded as HTML', 'success')
}

function downloadReportCSV() {
  if (!window.currentReportData) { toast('Generate report first', 'error'); return }

  const { month, year, currency, data } = window.currentReportData

  let csv = `Finance Report - ${month} ${year}\n`
  csv += `Currency: ${currency}\n\n`
  csv += `Summary\n`
  csv += `Total Income,${data.totalIncome}\n`
  csv += `Total Expense,${data.totalExpense}\n`
  csv += `Net Savings,${data.savings}\n\n`

  csv += `Income by Category\n`
  csv += `Category,Amount\n`
  data.incomeByCategory.forEach(c => {
    csv += `"${c.category}",${c.amount}\n`
  })

  csv += `\nExpense by Category\n`
  csv += `Category,Amount\n`
  data.expenseByCategory.forEach(c => {
    csv += `"${c.category}",${c.amount}\n`
  })

  csv += `\nGenerated on,${new Date().toLocaleString()}\n`

  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `Finance-Report-${month}-${year}.csv`
  a.click()
  URL.revokeObjectURL(url)
  toast('Report downloaded as CSV', 'success')
}

// ─── Recurring Expenses ─────────────────────────────────────────
async function loadRecurringExpenses() {
  try {
    const res = await fetch(`${API}/api/recurring-expenses`, { headers: authHeaders() })
    const data = await res.json()
    renderRecurringExpensesList(data)
  } catch (e) {
    console.error('Failed to load recurring expenses', e)
  }
}

function renderRecurringExpensesList(expenses) {
  const list = document.getElementById('rec-list')
  if (!expenses.length) {
    list.innerHTML = '<div class="empty-state"><div class="empty-icon">🔄</div>No recurring expenses yet.</div>'
    return
  }

  list.innerHTML = expenses.map(exp => {
    const next = new Date(exp.nextDueDate).toLocaleDateString('en-IN')
    const sym = currencySymbol(exp.currency)
    return `
      <div class="budget-item">
        <div class="budget-header">
          <span class="budget-name">${exp.name} ${exp.category?.name ? `(${exp.category.name})` : ''}</span>
          <span style="font-size:12px;color:var(--text-muted)">${exp.frequency}</span>
        </div>
        <div class="budget-amounts mt-4">
          Amount: <strong>${sym}${Number(exp.amount).toFixed(2)}</strong>
          <span style="float:right">Due: ${next}</span>
        </div>
        <div style="margin-top:8px">
          <button class="btn-secondary btn-sm" onclick="editRecurringExpense('${exp.id}')">Edit</button>
          <button class="btn-danger btn-sm" style="margin-left:4px" onclick="deleteRecurringExpense('${exp.id}')">Delete</button>
        </div>
      </div>`
  }).join('')
}

async function addRecurringExpense() {
  const name = document.getElementById('rec-name').value.trim()
  const amount = document.getElementById('rec-amount').value
  const currency = document.getElementById('rec-currency').value
  const frequency = document.getElementById('rec-frequency').value
  const categoryId = document.getElementById('rec-category').value || null
  const nextDueDate = document.getElementById('rec-duedate').value

  if (!name || !amount || !frequency || !nextDueDate) {
    toast('Please fill all required fields', 'error')
    return
  }

  try {
    const res = await fetch(`${API}/api/recurring-expenses`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        name,
        amount: Number(amount),
        currency,
        frequency,
        categoryId,
        nextDueDate
      })
    })
    const data = await res.json()
    if (!res.ok) { toast(data.message || 'Failed to add', 'error'); return }

    document.getElementById('rec-name').value = ''
    document.getElementById('rec-amount').value = ''
    document.getElementById('rec-duedate').value = ''
    document.getElementById('rec-category').value = ''

    await loadRecurringExpenses()
    toast('Recurring expense added!', 'success')
  } catch (e) {
    toast('Error adding recurring expense', 'error')
  }
}

async function editRecurringExpense(id) {
  // Simple implementation - user can delete and re-add for now
  toast('Edit via delete and re-add for now', 'info')
}

async function deleteRecurringExpense(id) {
  if (!confirm('Delete this recurring expense?')) return
  try {
    const res = await fetch(`${API}/api/recurring-expenses/${id}`, {
      method: 'DELETE',
      headers: authHeaders()
    })
    if (!res.ok) { toast('Failed to delete', 'error'); return }
    await loadRecurringExpenses()
    toast('Deleted', 'success')
  } catch (e) {
    toast('Error deleting', 'error')
  }
}
