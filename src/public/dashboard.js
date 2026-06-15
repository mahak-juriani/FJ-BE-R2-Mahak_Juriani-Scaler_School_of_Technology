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
let pendingDeleteAction = null
let pendingDeleteMessage = ''
let allTransactions = []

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
  if (txDateEl) {
    txDateEl.value = today.toISOString().split('T')[0]
    // Auto-open calendar on click
    txDateEl.addEventListener('click', function() {
      if (this.showPicker) this.showPicker()
    })
  }
  const receiptDateEl = document.getElementById('receipt-date')
  if (receiptDateEl) {
    receiptDateEl.value = today.toISOString().split('T')[0]
    receiptDateEl.addEventListener('click', function() {
      if (this.showPicker) this.showPicker()
    })
  }

  const budgetMonthEl = document.getElementById('budget-month')
  const budgetYearEl = document.getElementById('budget-year')
  const reportMonthEl = document.getElementById('report-month')
  const reportYearEl = document.getElementById('report-year')
  const overallBudgetMonthEl = document.getElementById('overall-budget-month')
  const overallBudgetYearEl = document.getElementById('overall-budget-year')

  if (budgetMonthEl) budgetMonthEl.value = today.getMonth() + 1
  if (budgetYearEl) budgetYearEl.value = today.getFullYear()
  if (reportMonthEl) reportMonthEl.value = today.getMonth() + 1
  if (reportYearEl) reportYearEl.value = today.getFullYear()
  if (overallBudgetMonthEl) overallBudgetMonthEl.value = today.getMonth() + 1
  if (overallBudgetYearEl) overallBudgetYearEl.value = today.getFullYear()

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
  loadOverallBudgetDisplay()
  loadRecurringTransactions()

  // Initialize recurring type selector
  const recDueDateEl = document.getElementById('rec-duedate')
  if (recDueDateEl) {
    recDueDateEl.addEventListener('click', function() {
      if (this.showPicker) this.showPicker()
    })
  }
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
  if (name === 'budgets') { loadBudgetProgress(); loadOverallBudgetDisplay(); }
  if (name === 'categories') loadCategories()
  if (name === 'recurring') loadRecurringTransactions()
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
    document.getElementById('user-email').textContent = data.email || '—'
  } catch (e) {
    console.error('Profile load failed', e)
  }
}

function showEditEmailModal() {
  const emailEl = document.getElementById('user-email')
  document.getElementById('new-email').value = emailEl.textContent
  document.getElementById('modal-edit-email').style.display = 'flex'
  document.getElementById('new-email').focus()
}

function closeEditEmailModal() {
  document.getElementById('modal-edit-email').style.display = 'none'
}

async function updateEmail() {
  const email = document.getElementById('new-email').value.trim()
  const currentEmail = document.getElementById('user-email').textContent

  if (!email) {
    toast('Email is required', 'error')
    return
  }

  if (email === currentEmail) {
    closeEditEmailModal()
    toast('No changes made', 'info')
    return
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    toast('Please enter a valid email', 'error')
    return
  }

  try {
    const res = await fetch(`${API}/api/profile`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ email })
    })

    const data = await res.json()
    if (!res.ok) {
      toast(data.message || 'Failed to update email', 'error')
      return
    }

    document.getElementById('user-email').textContent = email
    closeEditEmailModal()
    showMailSentModal(email, 'Email Updated - Alert Notification Preferences')
    toast('Email updated! Budget and savings alerts will go here.', 'success')
  } catch (e) {
    toast('Error updating email', 'error')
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

    // Show empty state for new users with no transactions
    const emptyStateCards = document.getElementById('empty-state-cards')
    const chartCard = document.querySelector('.panel-grid .card:first-child')
    const recentTxCard = document.querySelector('#overview-tx-body')?.closest('.card')

    if (data.totalIncome === 0 && data.totalExpense === 0 && emptyStateCards) {
      emptyStateCards.style.display = 'block'
      if (chartCard) chartCard.style.display = 'none'
      if (recentTxCard) recentTxCard.style.display = 'none'
    } else {
      if (emptyStateCards) emptyStateCards.style.display = 'none'
      if (chartCard) chartCard.style.display = 'block'
      if (recentTxCard) recentTxCard.style.display = 'block'

      // Update charts only if there's data
      updateOverviewChart(data.monthlyTrend)
      updateCategoryChart(data.expenseByCategory)
    }
  } catch (e) {
    console.error('Summary load failed', e)
  }
}

let overviewChart = null
let categoryChart = null

function updateOverviewChart(monthlyTrend) {
  const ctx = document.getElementById('chart-overview')?.getContext('2d')
  if (!ctx) return

  const months = monthlyTrend.map(d => {
    const [year, month] = d.month.split('-')
    return new Date(year, parseInt(month) - 1).toLocaleString('default', { month: 'short' })
  })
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
}

let descriptionTimeout = null

async function onDescriptionChange() {
  clearTimeout(descriptionTimeout)
  const description = document.getElementById('tx-description').value.trim()
  const categorySelect = document.getElementById('tx-category')
  const typeSelect = document.getElementById('tx-type')

  if (!description || description.length < 3) return

  // Debounce AI call
  descriptionTimeout = setTimeout(async () => {
    try {
      const res = await fetch(`${API}/api/ai/detect-category-and-type`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ description })
      })

      const data = await res.json()
      if (!res.ok) return

      // Set transaction type
      if (data.type) {
        typeSelect.value = data.type
        onTxTypeChange()
      }

      // Set category
      if (data.category) {
        const options = categorySelect.querySelectorAll('option')
        for (const option of options) {
          if (option.textContent.includes(data.category.name)) {
            categorySelect.value = option.value
            break
          }
        }
      }
    } catch (e) {
      console.log('AI detection skipped - API unavailable')
    }
  }, 1000)
}

function goToAddIncome() {
  showSection('transactions')
  setTimeout(() => {
    document.getElementById('tx-type').value = 'INCOME'
    onTxTypeChange()
    document.getElementById('tx-amount').focus()
  }, 100)
}

function goToAddExpense() {
  showSection('transactions')
  setTimeout(() => {
    document.getElementById('tx-type').value = 'EXPENSE'
    onTxTypeChange()
    document.getElementById('tx-amount').focus()
  }, 100)
}

// ─── Quick Transaction Modal ──────────────────────────────────
function showAddTransactionModal() {
  const modal = document.getElementById('modal-quick-tx')
  const dateEl = document.getElementById('modal-tx-date')
  dateEl.value = new Date().toISOString().split('T')[0]
  document.getElementById('modal-tx-type').value = 'EXPENSE'
  onModalTxTypeChange()

  // Auto-open calendar on click
  dateEl.addEventListener('click', function() {
    if (this.showPicker) this.showPicker()
  })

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
  // Clear form
  document.getElementById('modal-tx-amount').value = ''
  document.getElementById('modal-tx-desc').value = ''
  document.getElementById('modal-tx-cat').value = ''
  const receiptInput = document.getElementById('modal-tx-receipt')
  if (receiptInput) receiptInput.value = ''
}

function onModalTxTypeChange() {
  const type = document.getElementById('modal-tx-type').value
  populateModalCategoryDropdown()
}

function populateModalCategoryDropdown() {
  const select = document.getElementById('modal-tx-cat')
  const type = document.getElementById('modal-tx-type').value
  const cats = allCategories.filter(c => c.type === type)
  const defaultList = type === 'EXPENSE' ? DEFAULT_EXPENSE_CATEGORIES : DEFAULT_INCOME_CATEGORIES
  const existingNames = new Set(cats.map(c => c.name))
  const suggestedCats = defaultList.filter(name => !existingNames.has(name))

  select.innerHTML = '<option value="">— Select category —</option>'

  cats.forEach(cat => {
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
  const receiptInput = document.getElementById('modal-tx-receipt')
  const receipt = receiptInput?.files[0]

  if (!amount || !date) {
    toast('Amount and date are required', 'error')
    return
  }

  try {
    let res

    if (receipt) {
      // With receipt
      const formData = new FormData()
      formData.append('amount', amount)
      formData.append('description', description)
      formData.append('type', type)
      formData.append('currency', currency)
      formData.append('categoryId', categoryId || '')
      formData.append('date', date)
      formData.append('receipt', receipt)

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
        body: JSON.stringify({
          amount: Number(amount),
          description,
          type,
          currency,
          categoryId: categoryId || null,
          date
        })
      })
    }

    const data = await res.json()
    if (!res.ok) {
      toast(data.message || 'Failed to add transaction', 'error')
      return
    }

    closeQuickTxModal()
    showSection('transactions')
    currentPage = 1
    await loadTransactions(1)
    await loadSummary()
    toast('Transaction created! ✓', 'success')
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

function showDeleteConfirmModal(action, message = 'Are you sure you want to delete this?') {
  pendingDeleteAction = action
  pendingDeleteMessage = message
  document.getElementById('delete-confirm-message').textContent = message
  document.getElementById('modal-confirm-delete').style.display = 'flex'
}

function closeDeleteConfirmModal() {
  document.getElementById('modal-confirm-delete').style.display = 'none'
  pendingDeleteAction = null
  pendingDeleteMessage = ''
}

async function confirmDelete() {
  if (!pendingDeleteAction) return
  closeDeleteConfirmModal()
  await pendingDeleteAction()
}

async function deleteCategory(id) {
  showDeleteConfirmModal(
    async () => {
      try {
        const res = await fetch(`${API}/api/categories/${id}`, {
          method: 'DELETE', headers: authHeaders()
        })
        if (!res.ok) { toast('Failed to delete category', 'error'); return }
        await loadCategories()
        toast('Category deleted ✓', 'success')
      } catch (e) {
        toast('Error deleting category', 'error')
      }
    },
    'Delete this category? Existing transactions will become uncategorized.'
  )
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
  const progressContainer = document.getElementById('import-progress-container')
  const progressBar = document.getElementById('import-progress-bar')
  const progressText = progressContainer.querySelector('div:nth-of-type(1)')

  btn.disabled = true
  btn.textContent = 'Importing...'
  progressContainer.style.display = 'block'
  progressBar.style.width = '0%'

  // Simulate progress updates during import
  let progressInterval = setInterval(() => {
    const currentWidth = parseFloat(progressBar.style.width) || 0
    if (currentWidth < 85) {
      progressBar.style.width = (currentWidth + Math.random() * 10) + '%'
    }
  }, 300)

  try {
    const formData = new FormData()
    formData.append('csvFile', file)

    const res = await fetch(`${API}/api/transactions/import-csv`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
      timeout: 300000 // 5 minute timeout for large imports
    })

    const data = await res.json()

    clearInterval(progressInterval)
    progressBar.style.width = '100%'

    if (!res.ok) {
      progressText.textContent = 'Import failed ✗'
      progressText.style.color = '#e74c3c'
      toast(data.message || 'Import failed', 'error')
      console.error('Import error:', data)
      return
    }

    progressText.textContent = 'Import complete! ✓'
    progressText.style.color = '#27ae60'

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

    // Reload transactions - clear any filters to show all imported transactions
    document.getElementById('filter-month').value = ''
    document.getElementById('filter-type').value = ''
    await loadTransactions(1)
    await loadSummary()

    toast(`✓ Successfully imported ${data.summary.imported} transactions!`, 'success')
  } catch (e) {
    clearInterval(progressInterval)
    progressText.textContent = 'Import failed'
    progressText.style.color = '#e74c3c'
    toast(`Error importing CSV: ${e.message}`, 'error')
    console.error('Import error:', e)
  } finally {
    clearInterval(progressInterval)
    btn.disabled = false
    btn.textContent = 'Import Transactions'
    setTimeout(() => {
      progressContainer.style.display = 'none'
      progressBar.style.width = '0%'
      progressText.textContent = 'Processing transactions...'
      progressText.style.color = ''
    }, 2000)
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
    allTransactions = result.data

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
        <button class="btn-secondary btn-sm" onclick="showEditTxModal('${t.id}')">Edit</button>
        <button class="btn-danger btn-sm" style="margin-left:4px" onclick="deleteTransaction('${t.id}')">Delete</button>
      </td>` : ''

    const doubleClickHandler = !showActions ? `ondblclick="showEditTxModal('${t.id}')" style="cursor:pointer;"` : ''

    return `
      <tr ${doubleClickHandler}>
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
    document.getElementById('tx-type').value = 'EXPENSE'
    document.getElementById('tx-currency').value = 'INR'
    document.getElementById('tx-date').value = new Date().toISOString().split('T')[0]
    document.getElementById('tx-category').value = ''
    if (fileInput) fileInput.value = ''
    onTxTypeChange()
    document.getElementById('tx-amount').focus()

    await loadTransactions(1)
    await loadSummary()
    toast('Transaction added! ✓', 'success')
  } catch (e) {
    toast('Error adding transaction', 'error')
  } finally {
    btn.disabled = false; btn.textContent = 'Add Transaction'
  }
}

function deleteTransaction(id) {
  showDeleteConfirmModal(
    async () => {
      try {
        const res = await fetch(`${API}/api/transactions/${id}`, {
          method: 'DELETE', headers: authHeaders()
        })
        if (!res.ok) { toast('Failed to delete', 'error'); return }
        await loadTransactions(1)
        await loadSummary()
        toast('Transaction deleted ✓', 'success')
      } catch (e) {
        toast('Error deleting transaction', 'error')
      }
    },
    'Delete this transaction? This action cannot be undone.'
  )
}

function showEditTxModal(id) {
  const modal = document.getElementById('modal-edit-tx')
  modal.dataset.txId = id

  // Find transaction from stored data
  const tx = allTransactions.find(t => t.id === id)

  if (tx) {
    // Populate modal with transaction data
    document.getElementById('edit-tx-amount').value = Number(tx.amount)
    document.getElementById('edit-tx-description').value = tx.description || ''
    const dateISO = new Date(tx.date).toISOString().split('T')[0]
    const dateEl = document.getElementById('edit-tx-date')
    dateEl.value = dateISO

    // Auto-open calendar on click
    dateEl.addEventListener('click', function() {
      if (this.showPicker) this.showPicker()
    })

    modal.style.display = 'flex'
    document.getElementById('edit-tx-amount').focus()
  } else {
    toast('Transaction not found', 'error')
  }
}

function closeEditTxModal() {
  document.getElementById('modal-edit-tx').style.display = 'none'
}

async function saveTransactionEdit() {
  const id = document.getElementById('modal-edit-tx').dataset.txId
  const amount = document.getElementById('edit-tx-amount').value
  const description = document.getElementById('edit-tx-description').value.trim()
  const date = document.getElementById('edit-tx-date').value

  if (!amount || !date) {
    toast('Amount and date are required', 'error')
    return
  }

  try {
    const res = await fetch(`${API}/api/transactions/${id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({
        amount: Number(amount),
        description: description || null,
        date
      })
    })

    const data = await res.json()
    if (!res.ok) {
      toast(data.message || 'Failed to update', 'error')
      return
    }

    closeEditTxModal()
    await loadTransactions()
    await loadSummary()
    toast('Transaction updated ✓', 'success')
  } catch (e) {
    toast('Error updating transaction', 'error')
  }
}

function deleteTxFromModal() {
  const id = document.getElementById('modal-edit-tx').dataset.txId
  closeEditTxModal()
  showDeleteConfirmModal(
    async () => {
      try {
        const res = await fetch(`${API}/api/transactions/${id}`, {
          method: 'DELETE',
          headers: authHeaders()
        })

        if (!res.ok) {
          toast('Failed to delete', 'error')
          return
        }

        await loadTransactions(1)
        await loadSummary()
        toast('Transaction deleted ✓', 'success')
      } catch (e) {
        toast('Error deleting transaction', 'error')
      }
    },
    'Delete this transaction? This action cannot be undone.'
  )
}

// ─── Budgets ──────────────────────────────────────────────────
async function loadOverallBudgetDisplay() {
  try {
    const now = new Date()
    const month = now.getMonth() + 1
    const year = now.getFullYear()

    const res = await fetch(`${API}/api/budgets/overall?month=${month}&year=${year}`, {
      headers: authHeaders()
    })
    const data = await res.json()

    if (data.message && data.limit === 0) {
      document.getElementById('overall-budget-display').style.display = 'none'
      return
    }

    const monthName = new Date(year, month - 1).toLocaleString('default', { month: 'long', year: 'numeric' })
    document.getElementById('current-month-label').textContent = monthName
    document.getElementById('current-overall-limit').textContent = `₹${Number(data.limit).toFixed(2)}`
    document.getElementById('overall-budget-display').style.display = 'block'
  } catch (e) {
    console.error('Failed to load overall budget display:', e)
  }
}

async function editOverallBudget() {
  const limitText = document.getElementById('current-overall-limit').textContent
  const limit = limitText.replace('₹', '').trim()
  const now = new Date()

  document.getElementById('overall-budget-month').value = now.getMonth() + 1
  document.getElementById('overall-budget-year').value = now.getFullYear()
  document.getElementById('overall-budget-limit').value = limit
  document.getElementById('overall-budget-limit').focus()
  toast('Update the budget limit and click "Set Overall Budget" to save', 'info')
}

async function saveOverallBudget() {
  const limit = document.getElementById('overall-budget-limit').value
  const month = document.getElementById('overall-budget-month').value
  const year = document.getElementById('overall-budget-year').value

  if (!limit) { toast('Please enter a budget limit', 'error'); return }
  if (Number(limit) < 0) { toast('Budget limit cannot be negative', 'error'); return }
  if (Number(limit) === 0) { toast('Budget limit must be greater than 0', 'error'); return }

  try {
    const res = await fetch(`${API}/api/budgets/overall`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ limit: Number(limit), month: Number(month), year: Number(year) })
    })
    const data = await res.json()
    if (!res.ok) { toast(data.message || 'Failed to save overall budget', 'error'); return }

    document.getElementById('overall-budget-limit').value = ''
    await loadBudgetProgress()
    await loadOverallBudgetDisplay()
    toast('Overall budget saved! ✓', 'success')
  } catch (e) {
    toast('Error saving overall budget', 'error')
  }
}

async function saveBudget() {
  const categoryId = document.getElementById('budget-category').value
  const limit = document.getElementById('budget-limit').value
  const month = document.getElementById('budget-month').value
  const year = document.getElementById('budget-year').value

  if (!categoryId) { toast('Please select a category', 'error'); return }
  if (!limit) { toast('Please enter a budget limit', 'error'); return }
  if (Number(limit) < 0) { toast('Budget limit cannot be negative', 'error'); return }
  if (Number(limit) === 0) { toast('Budget limit must be greater than 0', 'error'); return }

  // Get overall budget to validate category doesn't exceed it
  try {
    const overallRes = await fetch(`${API}/api/budgets/overall?month=${month}&year=${year}`, {
      headers: authHeaders()
    })
    const overallData = await overallRes.json()
    if (overallData && Number(limit) > Number(overallData.limit || 0)) {
      toast('Category budget cannot exceed monthly overall budget', 'error')
      return
    }
  } catch (e) {
    console.error('Failed to check overall budget:', e)
  }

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
    toast('Category budget saved! ✓', 'success')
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

    // Separate overall and category budgets
    const overallBudget = data.find(b => b.categoryId === null)
    const categoryBudgets = data.filter(b => b.categoryId !== null)

    // Render overall budget status
    if (overallBudget) {
      renderOverallBudgetStatus(overallBudget)
    }

    renderBudgetProgress(categoryBudgets)
  } catch (e) {
    console.error('Budget progress load failed', e)
  }
}

function renderOverallBudgetStatus(budget) {
  const container = document.getElementById('overall-budget-status')
  if (!container) return

  const pct = budget.percentage
  const statusEmoji = budget.isOverBudget ? '🔴' : (pct >= 80 ? '🟡' : '🟢')

  container.style.display = 'block'
  document.getElementById('overall-spent').textContent = `₹${budget.spent.toFixed(2)}`
  document.getElementById('overall-limit').textContent = `₹${budget.limit.toFixed(2)}`
  document.getElementById('overall-status-indicator').innerHTML = `
    <div style="font-size:12px;color:var(--text-muted);margin-bottom:4px">${pct.toFixed(1)}%</div>
    ${statusEmoji}
  `
}

function renderBudgetProgress(budgets) {
  const container = document.getElementById('budget-progress-list')
  if (!container) return

  if (!budgets.length) {
    container.innerHTML = '<div class="empty-state"><div class="empty-icon">Goals</div>No budgets for this month.</div>'
    return
  }

  // Check for exceeded budgets and show notification
  const exceededBudgets = budgets.filter(b => b.isOverBudget)
  if (exceededBudgets.length > 0) {
    const budgetName = exceededBudgets[0].category?.name || 'Overall'
    const exceeded = exceededBudgets[0]
    showBudgetExceededModal(budgetName, exceeded.spent, exceeded.limit)
  }

  container.innerHTML = budgets.map(b => {
    const pct = b.percentage
    const fillClass = pct >= 100 ? 'danger' : pct >= 80 ? 'warn' : ''
    const statusText = b.isOverBudget ? 'OVER BUDGET' : pct >= 80 ? 'Near limit' : 'On track'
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

function showBudgetExceededModal(budgetName, spent, limit) {
  const modal = document.createElement('div')
  modal.className = 'modal-overlay'
  modal.innerHTML = `
    <div class="modal-card" style="max-width:400px">
      <div style="margin-bottom:16px">
        <div style="font-size:48px;margin-bottom:12px">⚠️</div>
        <h3 style="margin:0;font-size:20px;color:var(--text)">Budget Exceeded</h3>
      </div>
      <p style="color:var(--text-muted);margin:16px 0">"${budgetName}" budget has been exceeded this month.</p>
      <div style="background:var(--surface2);padding:12px;border-radius:8px;margin:16px 0">
        <div style="display:flex;justify-content:space-between;margin-bottom:8px">
          <span style="color:var(--text-muted)">Limit:</span>
          <strong>₹${limit.toFixed(2)}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;color:#e74c3c">
          <span>Spent:</span>
          <strong>₹${spent.toFixed(2)}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;margin-top:8px;padding-top:8px;border-top:1px solid var(--border)">
          <span style="color:var(--text-muted)">Overspent by:</span>
          <strong style="color:#e74c3c">₹${(spent - limit).toFixed(2)}</strong>
        </div>
      </div>
      <button class="btn-primary btn-full" onclick="this.closest('.modal-overlay').remove()">Got it</button>
    </div>
  `
  document.body.appendChild(modal)
}

function showMailSentModal(recipients, subject) {
  const modal = document.createElement('div')
  modal.className = 'modal-overlay'
  modal.innerHTML = `
    <div class="modal-card" style="max-width:400px">
      <div style="margin-bottom:16px;text-align:center">
        <div style="font-size:48px;margin-bottom:12px">✉️</div>
        <h3 style="margin:0;font-size:20px;color:var(--text)">Email Sent Successfully</h3>
      </div>
      <div style="background:var(--surface2);padding:12px;border-radius:8px;margin:16px 0">
        <div style="margin-bottom:8px">
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:4px">To:</div>
          <div style="color:var(--text)">${recipients}</div>
        </div>
        <div style="margin-top:12px">
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:4px">Subject:</div>
          <div style="color:var(--text)">${subject}</div>
        </div>
      </div>
      <button class="btn-primary btn-full" onclick="this.closest('.modal-overlay').remove()">Got it</button>
    </div>
  `
  document.body.appendChild(modal)
  setTimeout(() => modal.remove(), 4000)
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

    // Show last month comparison if available
    const comparisonEl = document.getElementById('rep-comparison')
    if (data.lastMonth) {
      const lastMonthName = new Date(year, month - 2).toLocaleString('default', { month: 'long' })
      const incomeChangeColor = data.lastMonth.incomeChange >= 0 ? '#27ae60' : '#e74c3c'
      const expenseChangeColor = data.lastMonth.expenseChange >= 0 ? '#e74c3c' : '#27ae60'

      comparisonEl.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-top:16px">
          <div style="background:#f5f5f5;padding:12px;border-radius:8px">
            <div style="font-size:12px;color:#666;margin-bottom:8px">Income vs ${lastMonthName}</div>
            <div style="font-size:14px;color:${incomeChangeColor};font-weight:600">
              ${data.lastMonth.incomeChange >= 0 ? '↑' : '↓'} ${Math.abs(data.lastMonth.incomeChange).toFixed(1)}%
            </div>
            <div style="font-size:11px;color:#999;margin-top:4px">${sym}${Math.abs(data.totalIncome - data.lastMonth.income).toFixed(2)}</div>
          </div>
          <div style="background:#f5f5f5;padding:12px;border-radius:8px">
            <div style="font-size:12px;color:#666;margin-bottom:8px">Expense vs ${lastMonthName}</div>
            <div style="font-size:14px;color:${expenseChangeColor};font-weight:600">
              ${data.lastMonth.expenseChange >= 0 ? '↑' : '↓'} ${Math.abs(data.lastMonth.expenseChange).toFixed(1)}%
            </div>
            <div style="font-size:11px;color:#999;margin-top:4px">${sym}${Math.abs(data.totalExpense - data.lastMonth.expense).toFixed(2)}</div>
          </div>
          <div style="background:#f5f5f5;padding:12px;border-radius:8px">
            <div style="font-size:12px;color:#666;margin-bottom:8px">Last Month Savings</div>
            <div style="font-size:14px;color:#3498db;font-weight:600">${sym}${data.lastMonth.savings.toFixed(2)}</div>
            <div style="font-size:11px;color:#999;margin-top:4px">This month: ${sym}${data.savings.toFixed(2)}</div>
          </div>
        </div>
      `
      comparisonEl.style.display = 'block'
    } else {
      comparisonEl.style.display = 'none'
    }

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
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 30px; color: #000; background: #fff;">
      <h1 style="color: #2c3e50; border-bottom: 3px solid #3498db; padding-bottom: 15px; margin-bottom: 25px; font-size: 28px;">
        Finance Report — ${month} ${year}
      </h1>

      <div style="display: flex; gap: 20px; margin: 30px 0;">
        <div style="background: #ecf0f1; padding: 20px; border-radius: 8px; flex: 1; border-left: 4px solid #27ae60;">
          <div style="font-weight: 600; color: #2c3e50; font-size: 14px; text-transform: uppercase; letter-spacing: 0.5px;">Total Income</div>
          <div style="font-size: 26px; font-weight: 700; margin-top: 10px; color: #27ae60;">
            ${sym}${data.totalIncome.toFixed(2)}
          </div>
        </div>
        <div style="background: #ecf0f1; padding: 20px; border-radius: 8px; flex: 1; border-left: 4px solid #e74c3c;">
          <div style="font-weight: 600; color: #2c3e50; font-size: 14px; text-transform: uppercase; letter-spacing: 0.5px;">Total Expense</div>
          <div style="font-size: 26px; font-weight: 700; margin-top: 10px; color: #e74c3c;">
            ${sym}${data.totalExpense.toFixed(2)}
          </div>
        </div>
        <div style="background: #ecf0f1; padding: 20px; border-radius: 8px; flex: 1; border-left: 4px solid #3498db;">
          <div style="font-weight: 600; color: #2c3e50; font-size: 14px; text-transform: uppercase; letter-spacing: 0.5px;">Net Savings</div>
          <div style="font-size: 26px; font-weight: 700; margin-top: 10px; color: #3498db;">
            ${sym}${data.savings.toFixed(2)}
          </div>
        </div>
      </div>

      ${data.lastMonth ? `
      <div style="background: #e8f4f8; border-left: 4px solid #3498db; padding: 15px; margin: 20px 0; border-radius: 4px;">
        <h3 style="margin: 0 0 12px 0; color: #2c3e50; font-size: 16px;">📊 Comparison with Last Month</h3>
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 10px; border-bottom: 1px solid #bdc3c7;"><strong>Income Change</strong></td>
            <td style="padding: 10px; border-bottom: 1px solid #bdc3c7; text-align: right; color: ${data.lastMonth.incomeChange >= 0 ? '#27ae60' : '#e74c3c'}; font-weight: 600;">
              ${data.lastMonth.incomeChange >= 0 ? '↑' : '↓'} ${Math.abs(data.lastMonth.incomeChange).toFixed(1)}% (${sym}${Math.abs(data.totalIncome - data.lastMonth.income).toFixed(2)})
            </td>
          </tr>
          <tr>
            <td style="padding: 10px; border-bottom: 1px solid #bdc3c7;"><strong>Expense Change</strong></td>
            <td style="padding: 10px; border-bottom: 1px solid #bdc3c7; text-align: right; color: ${data.lastMonth.expenseChange >= 0 ? '#e74c3c' : '#27ae60'}; font-weight: 600;">
              ${data.lastMonth.expenseChange >= 0 ? '↑' : '↓'} ${Math.abs(data.lastMonth.expenseChange).toFixed(1)}% (${sym}${Math.abs(data.totalExpense - data.lastMonth.expense).toFixed(2)})
            </td>
          </tr>
          <tr>
            <td style="padding: 10px;"><strong>Last Month Savings</strong></td>
            <td style="padding: 10px; text-align: right; color: #3498db; font-weight: 600;">${sym}${data.lastMonth.savings.toFixed(2)}</td>
          </tr>
        </table>
      </div>
      ` : ''}

      <div style="font-size: 18px; font-weight: 700; color: #2c3e50; margin-top: 30px; margin-bottom: 15px; border-bottom: 2px solid #ecf0f1; padding-bottom: 10px;">
        💰 Income by Category
      </div>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 25px;">
        <tr style="background: #3498db; color: white;">
          <th style="padding: 12px; text-align: left; font-weight: 600; font-size: 13px;">Category</th>
          <th style="padding: 12px; text-align: right; font-weight: 600; font-size: 13px;">Amount</th>
        </tr>
        ${data.incomeByCategory.map((c, i) => `
          <tr style="background: ${i % 2 === 0 ? '#fff' : '#f8f9fa'}; border-bottom: 1px solid #ddd;">
            <td style="padding: 12px; color: #2c3e50; font-size: 12px;">${c.category}</td>
            <td style="padding: 12px; text-align: right; color: #27ae60; font-weight: 600; font-size: 12px;">${sym}${c.amount.toFixed(2)}</td>
          </tr>
        `).join('')}
      </table>

      <div style="font-size: 18px; font-weight: 700; color: #2c3e50; margin-top: 30px; margin-bottom: 15px; border-bottom: 2px solid #ecf0f1; padding-bottom: 10px;">
        💸 Expense by Category
      </div>
      <table style="width: 100%; border-collapse: collapse;">
        <tr style="background: #e74c3c; color: white;">
          <th style="padding: 12px; text-align: left; font-weight: 600; font-size: 13px;">Category</th>
          <th style="padding: 12px; text-align: right; font-weight: 600; font-size: 13px;">Amount</th>
        </tr>
        ${data.expenseByCategory.map((c, i) => `
          <tr style="background: ${i % 2 === 0 ? '#fff' : '#f8f9fa'}; border-bottom: 1px solid #ddd;">
            <td style="padding: 12px; color: #2c3e50; font-size: 12px;">${c.category}</td>
            <td style="padding: 12px; text-align: right; color: #e74c3c; font-weight: 600; font-size: 12px;">${sym}${c.amount.toFixed(2)}</td>
          </tr>
        `).join('')}
      </table>

      <p style="margin-top: 40px; color: #7f8c8d; font-size: 11px; text-align: center; border-top: 1px solid #ecf0f1; padding-top: 15px;">
        Generated on ${new Date().toLocaleString()} | Finance Tracker
      </p>
    </div>
  `

  const element = document.createElement('div')
  element.innerHTML = htmlContent

  const opt = {
    margin: [15, 15, 15, 15],
    filename: `Finance-Report-${month}-${year}.pdf`,
    image: { type: 'jpeg', quality: 1 },
    html2canvas: { scale: 3, useCORS: true, allowTaint: true },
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
async function loadRecurringTransactions() {
  try {
    const res = await fetch(`${API}/api/recurring-expenses`, { headers: authHeaders() })
    const data = await res.json()
    renderRecurringTransactionsList(data)
  } catch (e) {
    console.error('Failed to load recurring transactions', e)
  }
}

function renderRecurringTransactionsList(transactions) {
  const list = document.getElementById('rec-list')
  if (!transactions.length) {
    list.innerHTML = '<div class="empty-state"><div class="empty-icon">🔄</div>No recurring transactions yet.</div>'
    return
  }

  list.innerHTML = transactions.map(tx => {
    const next = new Date(tx.nextDueDate).toLocaleDateString('en-IN')
    const sym = currencySymbol(tx.currency)
    const typeIcon = tx.type === 'INCOME' ? '📥' : '📤'
    const typeLabel = tx.type === 'INCOME' ? 'Income' : 'Expense'
    return `
      <div class="budget-item">
        <div class="budget-header">
          <span class="budget-name">${typeIcon} ${tx.name} ${tx.category?.name ? `(${tx.category.name})` : ''}</span>
          <span style="font-size:12px;color:var(--text-muted)">${tx.frequency}</span>
        </div>
        <div class="budget-amounts mt-4">
          <span style="font-size:12px;color:var(--text-muted)">${typeLabel}</span> <strong>${sym}${Number(tx.amount).toFixed(2)}</strong>
          <span style="float:right">Due: ${next}</span>
        </div>
        <div style="margin-top:8px">
          <button class="btn-secondary btn-sm" onclick="showEditRecurringModal('${tx.id}')">Edit</button>
          <button class="btn-danger btn-sm" style="margin-left:4px" onclick="deleteRecurringTransaction('${tx.id}')">Delete</button>
        </div>
      </div>`
  }).join('')
}

function onRecTypeChange() {
  const type = document.getElementById('rec-type').value
  const categoryGroup = document.getElementById('rec-category-group')
  if (type === 'INCOME') {
    categoryGroup.style.display = 'none'
    document.getElementById('rec-category').value = ''
  } else {
    categoryGroup.style.display = 'block'
  }
}

async function addRecurringTransaction() {
  const name = document.getElementById('rec-name').value.trim()
  const amount = document.getElementById('rec-amount').value
  const currency = document.getElementById('rec-currency').value
  const frequency = document.getElementById('rec-frequency').value
  const type = document.getElementById('rec-type').value
  const categoryId = document.getElementById('rec-category').value || null
  const nextDueDate = document.getElementById('rec-duedate').value

  if (!name || !amount || !frequency || !nextDueDate || !type) {
    toast('Please fill all required fields', 'error')
    return
  }

  if (Number(amount) <= 0) {
    toast('Amount must be greater than 0', 'error')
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
        type,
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
    document.getElementById('rec-type').value = 'EXPENSE'
    onRecTypeChange()

    await loadRecurringTransactions()
    toast('Recurring transaction added!', 'success')
  } catch (e) {
    toast('Error adding recurring transaction', 'error')
  }
}

function showEditRecurringModal(id) {
  const modal = document.getElementById('modal-edit-recurring')
  modal.dataset.recId = id

  // Find recurring expense data
  try {
    fetch(`${API}/api/recurring-expenses`, { headers: authHeaders() })
      .then(r => r.json())
      .then(expenses => {
        const expense = expenses.find(e => e.id === id)
        if (expense) {
          document.getElementById('edit-rec-name').value = expense.name
          document.getElementById('edit-rec-amount').value = expense.amount
          document.getElementById('edit-rec-currency').value = expense.currency
          document.getElementById('edit-rec-frequency').value = expense.frequency
          const dateEl = document.getElementById('edit-rec-duedate')
          dateEl.value = expense.nextDueDate.split('T')[0]

          // Auto-open calendar on click
          dateEl.addEventListener('click', function() {
            if (this.showPicker) this.showPicker()
          })

          modal.style.display = 'flex'
        }
      })
  } catch (e) {
    toast('Error loading expense details', 'error')
  }
}

function closeEditRecurringModal() {
  document.getElementById('modal-edit-recurring').style.display = 'none'
}

async function saveRecurringExpenseEdit() {
  const id = document.getElementById('modal-edit-recurring').dataset.recId
  const name = document.getElementById('edit-rec-name').value.trim()
  const amount = document.getElementById('edit-rec-amount').value
  const currency = document.getElementById('edit-rec-currency').value
  const frequency = document.getElementById('edit-rec-frequency').value
  const nextDueDate = document.getElementById('edit-rec-duedate').value

  if (!name || !amount || !frequency || !nextDueDate) {
    toast('Please fill all required fields', 'error')
    return
  }

  if (Number(amount) <= 0) {
    toast('Amount must be greater than 0', 'error')
    return
  }

  try {
    const res = await fetch(`${API}/api/recurring-expenses/${id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({
        name,
        amount: Number(amount),
        currency,
        frequency,
        nextDueDate
      })
    })

    const data = await res.json()
    if (!res.ok) {
      toast(data.message || 'Failed to update', 'error')
      return
    }

    closeEditRecurringModal()
    await loadRecurringTransactions()
    toast('Recurring transaction updated ✓', 'success')
  } catch (e) {
    toast('Error updating recurring transaction', 'error')
  }
}

function deleteRecurringExpenseFromModal() {
  const id = document.getElementById('modal-edit-recurring').dataset.recId
  closeEditRecurringModal()
  showDeleteConfirmModal(
    async () => {
      try {
        const res = await fetch(`${API}/api/recurring-expenses/${id}`, {
          method: 'DELETE',
          headers: authHeaders()
        })

        if (!res.ok) {
          toast('Failed to delete', 'error')
          return
        }

        await loadRecurringTransactions()
        toast('Recurring transaction deleted ✓', 'success')
      } catch (e) {
        toast('Error deleting', 'error')
      }
    },
    'Delete this recurring transaction? This action cannot be undone.'
  )
}

function deleteRecurringTransaction(id) {
  showDeleteConfirmModal(
    async () => {
      try {
        const res = await fetch(`${API}/api/recurring-expenses/${id}`, {
          method: 'DELETE',
          headers: authHeaders()
        })
        if (!res.ok) { toast('Failed to delete', 'error'); return }
        await loadRecurringTransactions()
        toast('Recurring transaction deleted ✓', 'success')
      } catch (e) {
        toast('Error deleting', 'error')
      }
    },
    'Delete this recurring transaction? This action cannot be undone.'
  )
}

// ─── AI Budget Recommendations ───────────────────────────
async function loadBudgetRecommendations() {
  const btn = document.querySelector('button[onclick="loadBudgetRecommendations()"]')
  const loading = document.getElementById('budget-rec-loading')
  const list = document.getElementById('budget-rec-list')

  if (!btn || !loading || !list) return

  btn.style.display = 'none'
  loading.style.display = 'block'
  list.style.display = 'none'

  try {
    const res = await fetch(`${API}/api/ai/budget-recommendations`, {
      headers: authHeaders()
    })

    const data = await res.json()

    if (!res.ok) {
      toast(data.message || 'Failed to generate recommendations', 'error')
      return
    }

    // Display recommendations
    if (data.recommendations && data.recommendations.length > 0) {
      let html = '<div style="display:grid;gap:12px">'
      data.recommendations.forEach(rec => {
        html += `
          <div style="background:var(--surface2);padding:16px;border-radius:8px;border-left:4px solid var(--primary)">
            <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:8px">
              <strong>${rec.category}</strong>
              <span style="font-size:18px;font-weight:bold;color:var(--primary)">₹${Number(rec.suggestedBudget).toLocaleString('en-IN', {maximumFractionDigits: 0})}</span>
            </div>
            <p style="margin:0;font-size:13px;color:var(--text-muted)">${rec.reason}</p>
            <button class="btn-primary btn-sm" style="margin-top:8px;width:100%" onclick="applyAndSaveBudgetRecommendation('${rec.category}', ${rec.suggestedBudget})">✓ Apply & Save</button>
          </div>
        `
      })
      html += '</div>'
      if (data.insight) {
        html += `<div style="margin-top:16px;padding:12px;background:var(--surface2);border-radius:8px;font-size:13px"><strong>Insight:</strong> ${data.insight}</div>`
      }
      list.innerHTML = html
    } else {
      list.innerHTML = '<div class="empty-state">No recommendations available. Add more transactions for better insights.</div>'
    }

    list.style.display = 'block'
  } catch (e) {
    toast('Error loading recommendations', 'error')
    console.error(e)
  } finally {
    loading.style.display = 'none'
    btn.style.display = 'block'
  }
}

function applyBudgetRecommendation(categoryName, suggestedBudget) {
  const category = allCategories.find(c => c.name === categoryName)
  if (!category) {
    toast('Category not found', 'error')
    return
  }

  const now = new Date()
  document.getElementById('budget-category').value = category.id
  document.getElementById('budget-month').value = now.getMonth() + 1
  document.getElementById('budget-year').value = now.getFullYear()
  document.getElementById('budget-limit').value = suggestedBudget.toFixed(2)
  toast('Recommendation applied. Click "Set Category Budget" to save.', 'success')
  document.getElementById('budget-limit').focus()
}

async function applyAndSaveBudgetRecommendation(categoryName, suggestedBudget) {
  const category = allCategories.find(c => c.name === categoryName)
  if (!category) {
    toast('Category not found', 'error')
    return
  }

  const now = new Date()
  const month = now.getMonth() + 1
  const year = now.getFullYear()

  try {
    const res = await fetch(`${API}/api/budgets`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        categoryId: category.id,
        limit: suggestedBudget.toFixed(2),
        month: month,
        year: year
      })
    })

    const data = await res.json()

    if (!res.ok) {
      toast(data.message || 'Failed to save budget', 'error')
      return
    }

    toast(`✓ Budget of ₹${suggestedBudget.toLocaleString('en-IN', {maximumFractionDigits: 0})} applied for ${categoryName}!`, 'success')
    await loadBudgetProgress()
  } catch (e) {
    toast('Error saving budget', 'error')
    console.error(e)
  }
}

// ─── AI Financial Insights ──────────────────────────────
async function loadFinancialInsights() {
  const btn = document.querySelector('button[onclick="loadFinancialInsights()"]')
  const loading = document.getElementById('insights-loading')
  const content = document.getElementById('insights-content')

  if (!btn || !loading || !content) return

  btn.style.display = 'none'
  loading.style.display = 'block'
  content.style.display = 'none'

  try {
    const res = await fetch(`${API}/api/ai/financial-insights`, {
      headers: authHeaders()
    })

    const data = await res.json()

    if (!res.ok) {
      toast(data.message || 'Failed to generate insights', 'error')
      return
    }

    // Display financial data
    const insightsData = document.getElementById('insights-data')
    const insightsText = document.getElementById('insights-text')

    if (data.financialData) {
      const fd = data.financialData.currentMonth
      const lm = data.financialData.lastMonth
      const topExpenses = data.financialData.topExpenseCategories || []

      let dataHtml = `
        <div style="margin-bottom:20px">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin-bottom:20px">
            <div style="background:linear-gradient(135deg, #667eea 0%, #764ba2 100%);color:white;padding:16px;border-radius:8px">
              <div style="font-size:12px;opacity:0.9;margin-bottom:8px">💰 INCOME</div>
              <div style="font-size:24px;font-weight:700">₹${fd.income.toLocaleString('en-IN', {maximumFractionDigits: 0})}</div>
            </div>
            <div style="background:linear-gradient(135deg, #f093fb 0%, #f5576c 100%);color:white;padding:16px;border-radius:8px">
              <div style="font-size:12px;opacity:0.9;margin-bottom:8px">💸 EXPENSES</div>
              <div style="font-size:24px;font-weight:700">₹${fd.expenses.toLocaleString('en-IN', {maximumFractionDigits: 0})}</div>
            </div>
            <div style="background:linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);color:white;padding:16px;border-radius:8px">
              <div style="font-size:12px;opacity:0.9;margin-bottom:8px">🏦 SAVINGS</div>
              <div style="font-size:24px;font-weight:700">₹${fd.savings.toLocaleString('en-IN', {maximumFractionDigits: 0})}</div>
            </div>
            <div style="background:linear-gradient(135deg, #fa709a 0%, #fee140 100%);color:white;padding:16px;border-radius:8px">
              <div style="font-size:12px;opacity:0.9;margin-bottom:8px">📈 SAVINGS RATE</div>
              <div style="font-size:24px;font-weight:700">${fd.savingsRate}</div>
            </div>
          </div>

          ${lm ? `<div style="margin-top:16px;padding:12px;background:var(--surface2);border-radius:8px;border-left:4px solid var(--primary);font-size:13px">
            <strong>📊 Last Month Comparison:</strong> Income ₹${lm.income.toLocaleString('en-IN', {maximumFractionDigits: 0})} | Expenses ₹${lm.expenses.toLocaleString('en-IN', {maximumFractionDigits: 0})} | Rate ${lm.savingsRate}
          </div>` : ''}

          ${topExpenses.length > 0 ? `<div style="margin-top:16px">
            <strong style="display:block;margin-bottom:12px;font-size:14px">Top Expense Categories:</strong>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px">
              ${topExpenses.map(exp => `
                <div style="background:var(--surface2);padding:12px;border-radius:6px;text-align:center;border-left:3px solid var(--primary)">
                  <div style="font-size:12px;color:var(--text-muted);margin-bottom:4px">${exp.name}</div>
                  <div style="font-weight:600;color:var(--primary)">₹${exp.amount.toLocaleString('en-IN', {maximumFractionDigits: 0})}</div>
                </div>
              `).join('')}
            </div>
          </div>` : ''}
        </div>
      `
      insightsData.innerHTML = dataHtml
    }

    if (data.insights) {
      let formattedText = data.insights
        .replace(/^### (.*?)$/gm, '<h4 style="margin:16px 0 8px 0;font-size:15px;font-weight:600;color:var(--primary)">$1</h4>')
        .replace(/^## (.*?)$/gm, '<h3 style="margin:20px 0 12px 0;font-size:16px;font-weight:700">$1</h3>')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/^\- (.*?)$/gm, '<div style="margin:8px 0;padding-left:20px;position:relative"><span style="position:absolute;left:0">•</span>$1</div>')
        .replace(/\n\n/g, '</div><div style="margin-top:12px">')

      insightsText.innerHTML = `<div style="line-height:1.8;color:var(--text-primary)">` + formattedText + `</div>`
    }

    content.style.display = 'block'
  } catch (e) {
    toast('Error loading financial insights', 'error')
    console.error(e)
  } finally {
    loading.style.display = 'none'
    btn.style.display = 'block'
  }
}
