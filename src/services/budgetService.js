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