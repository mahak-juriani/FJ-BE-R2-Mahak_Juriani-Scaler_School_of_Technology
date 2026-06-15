const prisma = require('../prisma/client')
const emailService = require('./emailService')

/**
 * Checks overall monthly budget
 * Sends email alerts at 80% and 100%
 */
exports.checkOverallBudget = async (userId) => {
  if (!userId) return

  try {
    const now = new Date()
    const month = now.getMonth() + 1
    const year = now.getFullYear()

    console.log(`[OverallBudgetCheck] Checking overall budget for user ${userId}, month ${month}/${year}`)

    // Find overall budget (categoryId = null)
    const budget = await prisma.budget.findFirst({
      where: { userId, categoryId: null, month, year }
    })

    if (!budget) {
      console.log(`[OverallBudgetCheck] No overall budget found for this month`)
      return
    }

    // Get all expenses for this month
    const startOfMonth = new Date(year, month - 1, 1)
    const endOfMonth = new Date(year, month, 1)

    const transactions = await prisma.transaction.findMany({
      where: {
        userId,
        type: 'EXPENSE',
        date: { gte: startOfMonth, lt: endOfMonth }
      }
    })

    const spent = transactions.reduce((sum, t) => sum + Number(t.amount), 0)
    const limit = Number(budget.limit)
    const percentage = (spent / limit) * 100

    console.log(`[OverallBudgetCheck] Overall: Spent: ${spent}, Limit: ${limit}, ${percentage.toFixed(1)}%`)

    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user?.email) return

    if (spent > limit) {
      // Critical: over overall budget
      const overage = spent - limit
      console.log(`[OverallBudgetCheck] CRITICAL — Overall budget exceeded — sending email to ${user.email}`)

      await emailService.send(
        user.email,
        `🚨 Critical: Your Overall Monthly Budget Has Been Exceeded (${percentage.toFixed(1)}%)`,
        `Your total spending of ₹${spent.toFixed(2)} exceeds your monthly limit of ₹${limit.toFixed(2)}.`,
        `
          <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
            <h2 style="color:#c0392b; border-bottom: 2px solid #c0392b; padding-bottom: 10px;">🚨 Critical Alert: Overall Budget Exceeded</h2>

            <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 15px 0; border-radius: 4px;">
              <p style="margin: 0; font-size: 14px;"><strong>Month:</strong> ${new Date(year, month - 1).toLocaleString('default', { month: 'long', year: 'numeric' })}</p>
            </div>

            <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
              <tr style="background: #f5f5f5;">
                <td style="padding: 12px; border: 1px solid #ddd;"><strong>Overall Monthly Limit</strong></td>
                <td style="padding: 12px; border: 1px solid #ddd; text-align: right; color: #27ae60;"><strong>₹${limit.toFixed(2)}</strong></td>
              </tr>
              <tr>
                <td style="padding: 12px; border: 1px solid #ddd;"><strong>Total Spending</strong></td>
                <td style="padding: 12px; border: 1px solid #ddd; text-align: right; color: #e74c3c;"><strong>₹${spent.toFixed(2)}</strong></td>
              </tr>
              <tr style="background: #ffe6e6;">
                <td style="padding: 12px; border: 1px solid #ddd;"><strong>Over Budget By</strong></td>
                <td style="padding: 12px; border: 1px solid #ddd; text-align: right; color: #c0392b;"><strong>₹${overage.toFixed(2)} (${percentage.toFixed(1)}%)</strong></td>
              </tr>
            </table>

            <div style="background: #ecf0f1; padding: 15px; border-radius: 4px; margin: 15px 0;">
              <p style="margin: 0; color: #2c3e50; font-size: 13px;"><strong>⚡ Immediate Action Required:</strong></p>
              <ul style="margin: 10px 0 0 20px; color: #555; font-size: 13px;">
                <li>Review all spending for this month</li>
                <li>Identify areas where you can reduce spending</li>
                <li>Plan carefully for remaining days of the month</li>
              </ul>
            </div>

            <p style="margin-top: 20px; color: #7f8c8d; font-size: 12px; border-top: 1px solid #ddd; padding-top: 15px;">
              This is an automated critical alert from your Finance Tracker. Log in to view detailed breakdown.
            </p>
          </div>
        `
      )
    } else if (percentage >= 80) {
      // Warning: approaching overall budget
      const remaining = limit - spent
      console.log(`[OverallBudgetCheck] WARNING — Overall budget approaching limit — sending email to ${user.email}`)

      await emailService.send(
        user.email,
        `⚠️ Warning: Your Overall Monthly Budget is ${percentage.toFixed(1)}% Spent`,
        `You have spent ₹${spent.toFixed(2)} out of ₹${limit.toFixed(2)}. Only ₹${remaining.toFixed(2)} remaining.`,
        `
          <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
            <h2 style="color:#f39c12; border-bottom: 2px solid #f39c12; padding-bottom: 10px;">⚠️ Overall Budget Warning</h2>

            <div style="background: #fff8e1; border-left: 4px solid #ffc107; padding: 15px; margin: 15px 0; border-radius: 4px;">
              <p style="margin: 0; font-size: 14px;"><strong>Month:</strong> ${new Date(year, month - 1).toLocaleString('default', { month: 'long', year: 'numeric' })}</p>
            </div>

            <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
              <tr style="background: #f5f5f5;">
                <td style="padding: 12px; border: 1px solid #ddd;"><strong>Overall Monthly Limit</strong></td>
                <td style="padding: 12px; border: 1px solid #ddd; text-align: right; color: #27ae60;"><strong>₹${limit.toFixed(2)}</strong></td>
              </tr>
              <tr>
                <td style="padding: 12px; border: 1px solid #ddd;"><strong>Total Spent</strong></td>
                <td style="padding: 12px; border: 1px solid #ddd; text-align: right; color: #f39c12;"><strong>₹${spent.toFixed(2)}</strong></td>
              </tr>
              <tr style="background: #fff8e1;">
                <td style="padding: 12px; border: 1px solid #ddd;"><strong>Remaining Budget</strong></td>
                <td style="padding: 12px; border: 1px solid #ddd; text-align: right; color: #e67e22;"><strong>₹${remaining.toFixed(2)} (${(100 - percentage).toFixed(1)}%)</strong></td>
              </tr>
            </table>

            <div style="background: #ecf0f1; padding: 15px; border-radius: 4px; margin: 15px 0;">
              <p style="margin: 0; color: #2c3e50; font-size: 13px;"><strong>💡 Suggestion:</strong></p>
              <p style="margin: 8px 0 0 0; color: #555; font-size: 13px;">You've spent ${percentage.toFixed(1)}% of your overall budget. Be mindful with remaining expenses.</p>
            </div>

            <p style="margin-top: 20px; color: #7f8c8d; font-size: 12px; border-top: 1px solid #ddd; padding-top: 15px;">
              This is an automated alert from your Finance Tracker.
            </p>
          </div>
        `
      )
    }
  } catch (err) {
    console.error('[OverallBudgetCheck] Error:', err.message)
  }
}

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

    console.log(`[BudgetCheck] Checking budget for user ${userId}, category ${categoryId}, month ${month}/${year}`)

    // Find budget for this category/month/year
    const budget = await prisma.budget.findFirst({
      where: { userId, categoryId, month, year },
      include: { category: true }
    })

    if (!budget) {
      console.log(`[BudgetCheck] No budget found for this category/month`)
      return
    }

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

    const percentage = ((spent / limit) * 100).toFixed(1)

    // Fetch user for email
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user?.email) return

    let shouldAlert = false
    let severity = ''
    let subject = ''

    if (spent > limit) {
      // Critical: over budget for category
      shouldAlert = true
      severity = 'CRITICAL'
      const overage = spent - limit
      subject = `🚨 Category Budget Exceeded: ${budget.category?.name || 'Category'} (${percentage}%)`

      await emailService.send(
        user.email,
        subject,
        `[CATEGORY BUDGET] You have spent ₹${spent.toFixed(2)} in ${budget.category?.name || 'Category'} which exceeds your limit of ₹${limit.toFixed(2)}.`,
        `
          <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
            <h2 style="color:#e74c3c; border-bottom: 2px solid #e74c3c; padding-bottom: 10px;">🚨 Category Budget Exceeded</h2>

            <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 15px 0; border-radius: 4px;">
              <p style="margin: 0; font-size: 14px;"><strong>Category:</strong> 🏷️ ${budget.category?.name || 'General'}</p>
              <p style="margin: 8px 0 0 0; font-size: 14px;"><strong>Month:</strong> ${new Date(year, month - 1).toLocaleString('default', { month: 'long', year: 'numeric' })}</p>
            </div>

            <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
              <tr style="background: #f5f5f5;">
                <td style="padding: 12px; border: 1px solid #ddd;"><strong>Category Limit</strong></td>
                <td style="padding: 12px; border: 1px solid #ddd; text-align: right; color: #27ae60;"><strong>₹${limit.toFixed(2)}</strong></td>
              </tr>
              <tr>
                <td style="padding: 12px; border: 1px solid #ddd;"><strong>Amount Spent</strong></td>
                <td style="padding: 12px; border: 1px solid #ddd; text-align: right; color: #e74c3c;"><strong>₹${spent.toFixed(2)}</strong></td>
              </tr>
              <tr style="background: #ffe6e6;">
                <td style="padding: 12px; border: 1px solid #ddd;"><strong>Over Budget By</strong></td>
                <td style="padding: 12px; border: 1px solid #ddd; text-align: right; color: #c0392b;"><strong>₹${overage.toFixed(2)} (${percentage}%)</strong></td>
              </tr>
            </table>

            <div style="background: #ecf0f1; padding: 15px; border-radius: 4px; margin: 15px 0;">
              <p style="margin: 0; color: #2c3e50; font-size: 13px;"><strong>⚡ Action Needed:</strong></p>
              <ul style="margin: 10px 0 0 20px; color: #555; font-size: 13px;">
                <li>Review recent transactions in <strong>${budget.category?.name || 'this category'}</strong></li>
                <li>Reduce spending in this category or increase the budget limit</li>
                <li>Plan carefully for rest of month</li>
              </ul>
            </div>

            <p style="margin-top: 20px; color: #7f8c8d; font-size: 12px; border-top: 1px solid #ddd; padding-top: 15px;">
              This is an automated category budget alert from your Finance Tracker.
            </p>
          </div>
        `
      )
    } else if (spent > limit * 0.8) {
      // Warning: near limit for category (80%+)
      shouldAlert = true
      severity = 'WARNING'
      subject = `⚠️ Category Budget Warning: ${budget.category?.name || 'Category'} is ${percentage}% spent`

      await emailService.send(
        user.email,
        subject,
        `[CATEGORY BUDGET WARNING] You have spent ₹${spent.toFixed(2)} out of ₹${limit.toFixed(2)} in ${budget.category?.name || 'this category'} (${percentage}%).`,
        `
          <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
            <h2 style="color:#f39c12; border-bottom: 2px solid #f39c12; padding-bottom: 10px;">⚠️ Category Budget Warning</h2>

            <div style="background: #fff8e1; border-left: 4px solid #ffc107; padding: 15px; margin: 15px 0; border-radius: 4px;">
              <p style="margin: 0; font-size: 14px;"><strong>Category:</strong> 🏷️ ${budget.category?.name || 'General'}</p>
              <p style="margin: 8px 0 0 0; font-size: 14px;"><strong>Month:</strong> ${new Date(year, month - 1).toLocaleString('default', { month: 'long', year: 'numeric' })}</p>
            </div>

            <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
              <tr style="background: #f5f5f5;">
                <td style="padding: 12px; border: 1px solid #ddd;"><strong>Category Limit</strong></td>
                <td style="padding: 12px; border: 1px solid #ddd; text-align: right; color: #27ae60;"><strong>₹${limit.toFixed(2)}</strong></td>
              </tr>
              <tr>
                <td style="padding: 12px; border: 1px solid #ddd;"><strong>Amount Spent</strong></td>
                <td style="padding: 12px; border: 1px solid #ddd; text-align: right; color: #f39c12;"><strong>₹${spent.toFixed(2)}</strong></td>
              </tr>
              <tr style="background: #fff8e1;">
                <td style="padding: 12px; border: 1px solid #ddd;"><strong>Remaining Budget</strong></td>
                <td style="padding: 12px; border: 1px solid #ddd; text-align: right; color: #e67e22;"><strong>₹${(limit - spent).toFixed(2)} (${(100 - percentage).toFixed(1)}%)</strong></td>
              </tr>
            </table>

            <div style="background: #ecf0f1; padding: 15px; border-radius: 4px; margin: 15px 0;">
              <p style="margin: 0; color: #2c3e50; font-size: 13px;"><strong>💡 Suggestion:</strong></p>
              <p style="margin: 8px 0 0 0; color: #555; font-size: 13px;">You've used ${percentage}% of your ${budget.category?.name || 'category'} budget. Be careful with remaining expenses.</p>
            </div>

            <p style="margin-top: 20px; color: #7f8c8d; font-size: 12px; border-top: 1px solid #ddd; padding-top: 15px;">
              This is an automated category budget warning from your Finance Tracker.
            </p>
          </div>
        `
      )
    }

    if (shouldAlert) {
      console.log(`[BudgetCheck] ${severity} — sending email to ${user.email}`)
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

    if (severity) {
      console.log(`[SavingsCheck] ${severity} — sending email to ${user.email}`)
      await emailService.send(user.email, subject, message, html)
    }
  } catch (err) {
    console.error('[SavingsCheck] Error:', err.message)
  }
}