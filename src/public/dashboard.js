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
  loadTransactions()
  loadBudgetProgress()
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
    type: 'line',
    data: {
      labels: months,
      datasets: [
        {
          label: 'Income',
          data: income,
          borderColor: '#27ae60',
          backgroundColor: 'rgba(39, 174, 96, 0.1)',
          tension: 0.4
        },
        {
          label: 'Expenses',
          data: expense,
          borderColor: '#e74c3c',
          backgroundColor: 'rgba(231, 76, 60, 0.1)',
          tension: 0.4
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
  const allCats = allCategories

  // Transaction category (changes with type)
  const txCat = document.getElementById(prefix ? `${prefix}-category` : 'tx-category')
  if (txCat) {
    const typeEl = document.getElementById(prefix ? `${prefix}-type` : 'tx-type')
    const type = typeEl?.value || 'EXPENSE'
    const cats = type === 'EXPENSE' ? expenseCats : allCategories.filter(c => c.type === 'INCOME')
    txCat.innerHTML = '<option value="">— No category —</option>' +
      cats.map(c => `<option value="${c.id}">${c.name}</option>`).join('')
  }

  // Budget category (expense only)
  const budgetCat = document.getElementById('budget-category')
  if (budgetCat && !prefix) {
    budgetCat.innerHTML = '<option value="">— Select category —</option>' +
      expenseCats.map(c => `<option value="${c.id}">${c.name}</option>`).join('')
  }
}

function onTxTypeChange() {
  populateCategoryDropdowns()
  const catGroup = document.getElementById('tx-category-group')
  if (catGroup) {
    catGroup.style.display = document.getElementById('tx-type').value === 'EXPENSE' ? 'block' : 'none'
  }
}

function onReceiptTypeChange() {
  populateCategoryDropdowns('receipt')
  const catGroup = document.getElementById('receipt-category-group')
  if (catGroup) {
    catGroup.style.display = document.getElementById('receipt-type').value === 'EXPENSE' ? 'block' : 'none'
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

// ─── Transactions ────────────────────────────────────────────
async function loadTransactions() {
  try {
    const typeFilter = document.getElementById('filter-type')?.value || ''
    const url = `${API}/api/transactions${typeFilter ? `?type=${typeFilter}` : ''}`
    const res = await fetch(url, { headers: authHeaders() })
    const data = await res.json()
    renderTransactionTable(data, 'tx-body', true)
    renderTransactionTable(data.slice(0, 5), 'overview-tx-body', false)
  } catch (e) {
    console.error('Transactions load failed', e)
  }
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

  if (!amount || !date) { toast('Amount and date are required', 'error'); return }

  const btn = document.getElementById('btn-add-tx')
  btn.disabled = true; btn.textContent = 'Adding…'

  try {
    const res = await fetch(`${API}/api/transactions`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ amount: Number(amount), description, type, currency, categoryId, date })
    })
    const data = await res.json()
    if (!res.ok) { toast(data.message || 'Failed to add transaction', 'error'); return }

    // Reset form
    document.getElementById('tx-amount').value = ''
    document.getElementById('tx-description').value = ''
    document.getElementById('tx-date').value = new Date().toISOString().split('T')[0]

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

// ─── Receipt Upload ───────────────────────────────────────────
async function createTransactionWithReceipt() {
  const amount = document.getElementById('receipt-amount').value.trim()
  const description = document.getElementById('receipt-description').value.trim()
  const type = document.getElementById('receipt-type').value
  const currency = document.getElementById('receipt-currency').value
  const categoryId = document.getElementById('receipt-category').value
  const date = document.getElementById('receipt-date').value
  const fileInput = document.getElementById('receipt-file')
  const file = fileInput.files[0]

  if (!amount || !date) { toast('Amount and date are required', 'error'); return }
  if (!file) { toast('Please select a receipt file', 'error'); return }

  const btn = document.getElementById('btn-upload-receipt')
  btn.disabled = true; btn.textContent = 'Creating…'

  try {
    const formData = new FormData()
    formData.append('amount', amount)
    formData.append('description', description)
    formData.append('type', type)
    formData.append('currency', currency)
    formData.append('categoryId', categoryId || '')
    formData.append('date', date)
    formData.append('receipt', file)

    const res = await fetch(`${API}/api/transactions/with-receipt`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData
    })
    const data = await res.json()
    if (!res.ok) { toast(data.message || 'Failed', 'error'); return }

    // Clear form
    document.getElementById('receipt-amount').value = ''
    document.getElementById('receipt-description').value = ''
    document.getElementById('receipt-date').value = new Date().toISOString().split('T')[0]
    document.getElementById('receipt-category').value = ''
    fileInput.value = ''

    const resultEl = document.getElementById('receipt-result')
    resultEl.style.display = 'block'
    resultEl.innerHTML = `✅ Transaction created with receipt!`

    await loadTransactions()
    toast('Transaction created!', 'success')
  } catch (e) {
    toast('Error creating transaction', 'error')
  } finally {
    btn.disabled = false; btn.textContent = 'Create Transaction'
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
  } catch (e) {
    toast('Error generating report', 'error')
  }
}
