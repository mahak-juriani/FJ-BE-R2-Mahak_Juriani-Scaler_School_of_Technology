const prisma = require('../prisma/client')
const emailService = require('./emailService')

/**
 * Checks if the user has exceeded their budget for a given category this month.
 * Sends an email notification if the budget is exceeded.
 */
exports.checkBudget = async (userId, categoryId) => {
  if (!categoryId) return

  try {
    const now = new Date()
    const month = now.getMonth() + 1
    const year = now.getFullYear()

    // Find budget for this category/month/year
    const budget = await prisma.budget.findFirst({
      where: { userId, categoryId, month, year },
      include: { category: true }
    })

    if (!budget) return

    // Sum all expense transactions for this category this month
    const startOfMonth = new Date(year, month - 1, 1)
    const endOfMonth = new Date(year, month, 1)

    const transactions = await prisma.transaction.findMany({
      where: {
        userId,
        categoryId,
        type: 'EXPENSE',
        date: { gte: startOfMonth, lt: endOfMonth }
      }
    })

    const spent = transactions.reduce((sum, t) => sum + Number(t.amount), 0)
    const limit = Number(budget.limit)

    console.log(`[BudgetCheck] Category: ${budget.category?.name}, Spent: ${spent}, Limit: ${limit}`)

    if (spent > limit) {
      // Fetch user for email
      const user = await prisma.user.findUnique({ where: { id: userId } })
      if (!user?.email) return

      console.log(`[BudgetCheck] OVER LIMIT — sending email to ${user.email}`)

      await emailService.send(
        user.email,
        `⚠️ Budget Alert: ${budget.category?.name || 'Category'} limit exceeded`,
        `You have spent ${spent} which exceeds your monthly limit of ${limit}.`,
        `
          <h2 style="color:#e74c3c">⚠️ Budget Limit Exceeded</h2>
          <p><strong>Category:</strong> ${budget.category?.name || 'General'}</p>
          <p><strong>Monthly Limit:</strong> ₹${limit.toFixed(2)}</p>
          <p><strong>Total Spent This Month:</strong> ₹${spent.toFixed(2)}</p>
          <p><strong>Over by:</strong> ₹${(spent - limit).toFixed(2)}</p>
          <hr/>
          <p style="color:#888">This is an automated alert from your Finance Tracker.</p>
        `
      )
    }
  } catch (err) {
    // Non-fatal — log but don't crash the transaction flow
    console.error('[BudgetCheck] Error:', err.message)
  }
}

/**
 * Checks monthly savings and sends alert if low or negative.
 * Warning: savings < 5% of income
 * Critical: savings < 0
 */
exports.checkSavings = async (userId) => {
  try {
    const now = new Date()
    const month = now.getMonth() + 1
    const year = now.getFullYear()

    const startOfMonth = new Date(year, month - 1, 1)
    const endOfMonth = new Date(year, month, 1)

    const transactions = await prisma.transaction.findMany({
      where: {
        userId,
        date: { gte: startOfMonth, lt: endOfMonth }
      }
    })

    let income = 0
    let expense = 0

    for (const tx of transactions) {
      const amount = Number(tx.amount)
      if (tx.type === 'INCOME') {
        income += amount
      } else {
        expense += Math.abs(amount)
      }
    }

    const savings = income - expense
    const savingsRate = income > 0 ? (savings / income) * 100 : 0

    console.log(`[SavingsCheck] Income: ${income}, Expense: ${expense}, Savings: ${savings} (${savingsRate.toFixed(1)}%)`)

    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user?.email) return

    let severity = null
    let subject = ''
    let message = ''
    let html = ''

    if (savings < 0) {
      // Critical: overspending
      severity = 'CRITICAL'
      subject = '🚨 Critical: You are overspending this month!'
      message = `Your expenses (${expense}) exceed your income (${income}). Deficit: ${Math.abs(savings)}`
      html = `
        <h2 style="color:#c0392b">🚨 Critical Alert: Overspending Detected</h2>
        <p style="font-size:16px"><strong>Monthly Income:</strong> ₹${income.toFixed(2)}</p>
        <p style="font-size:16px"><strong>Monthly Expenses:</strong> ₹${expense.toFixed(2)}</p>
        <p style="font-size:16px;color:#e74c3c"><strong>Deficit (Negative Savings):</strong> ₹${Math.abs(savings).toFixed(2)}</p>
        <hr/>
        <p>You are spending more than you earn this month. Consider reducing expenses or increasing income.</p>
        <p style="color:#888;font-size:12px">This is an automated alert from your Finance Tracker.</p>
      `
    } else if (savingsRate < 5) {
      // Warning: low savings rate
      severity = 'WARNING'
      subject = '⚠️ Low Savings Rate Warning'
      message = `Your savings rate is only ${savingsRate.toFixed(1)}% this month. Target: 10%+`
      html = `
        <h2 style="color:#e67e22">⚠️ Low Savings Warning</h2>
        <p style="font-size:16px"><strong>Monthly Income:</strong> ₹${income.toFixed(2)}</p>
        <p style="font-size:16px"><strong>Monthly Expenses:</strong> ₹${expense.toFixed(2)}</p>
        <p style="font-size:16px;color:#f39c12"><strong>Monthly Savings:</strong> ₹${savings.toFixed(2)} (${savingsRate.toFixed(1)}%)</p>
        <hr/>
        <p>Your savings rate is below 5%. Try to save at least 10-20% of your income for financial security.</p>
        <p style="color:#888;font-size:12px">This is an automated alert from your Finance Tracker.</p>
      `
    }

    if (severity && severity !== 'WARNING') {
      // Only send critical alerts automatically
      // Users can opt-in to warning emails in future
      console.log(`[SavingsCheck] ${severity} — sending email to ${user.email}`)
      await emailService.send(user.email, subject, message, html)
    }
  } catch (err) {
    console.error('[SavingsCheck] Error:', err.message)
  }
}