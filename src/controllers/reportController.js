const prisma = require('../prisma/client')
const { convert } = require('../services/currencyService')

/**
 * GET /api/reports/monthly?month=6&year=2026&currency=USD
 * Returns income vs expense breakdown for a given month, with category grouping.
 * All amounts converted to the requested currency.
 */
exports.monthly = async (req, res) => {
  try {
    const month = Number(req.query.month) || new Date().getMonth() + 1
    const year = Number(req.query.year) || new Date().getFullYear()
    const targetCurrency = req.query.currency || 'INR'

    // Current month data
    const startOfMonth = new Date(year, month - 1, 1)
    const endOfMonth = new Date(year, month, 1)

    const transactions = await prisma.transaction.findMany({
      where: {
        userId: req.user.id,
        date: { gte: startOfMonth, lt: endOfMonth }
      },
      include: { category: true },
      orderBy: { date: 'asc' }
    })

    // Last month data for comparison
    const lastMonthStart = new Date(year, month - 2, 1)
    const lastMonthEnd = new Date(year, month - 1, 1)

    const lastMonthTransactions = await prisma.transaction.findMany({
      where: {
        userId: req.user.id,
        date: { gte: lastMonthStart, lt: lastMonthEnd }
      },
      include: { category: true }
    })

    // Process current month
    let totalIncome = 0
    let totalExpense = 0
    const incomeByCategory = {}
    const expenseByCategory = {}

    for (const tx of transactions) {
      const convertedAmount = await convert(Number(tx.amount), tx.currency || 'INR', targetCurrency)
      const categoryName = tx.category?.name || 'Uncategorized'

      if (tx.type === 'INCOME') {
        totalIncome += convertedAmount
        incomeByCategory[categoryName] = (incomeByCategory[categoryName] || 0) + convertedAmount
      } else {
        totalExpense += convertedAmount
        expenseByCategory[categoryName] = (expenseByCategory[categoryName] || 0) + convertedAmount
      }
    }

    // Process last month for comparison
    let lastMonthIncome = 0
    let lastMonthExpense = 0

    for (const tx of lastMonthTransactions) {
      const convertedAmount = await convert(Number(tx.amount), tx.currency || 'INR', targetCurrency)

      if (tx.type === 'INCOME') {
        lastMonthIncome += convertedAmount
      } else {
        lastMonthExpense += convertedAmount
      }
    }

    // Calculate percentage changes
    const incomeChange = lastMonthIncome > 0 ? ((totalIncome - lastMonthIncome) / lastMonthIncome) * 100 : 0
    const expenseChange = lastMonthExpense > 0 ? ((totalExpense - lastMonthExpense) / lastMonthExpense) * 100 : 0

    res.json({
      month,
      year,
      currency: targetCurrency,
      totalIncome: parseFloat(totalIncome.toFixed(2)),
      totalExpense: parseFloat(totalExpense.toFixed(2)),
      savings: parseFloat((totalIncome - totalExpense).toFixed(2)),
      incomeByCategory: Object.entries(incomeByCategory).map(([name, amount]) => ({
        category: name,
        amount: parseFloat(amount.toFixed(2))
      })),
      expenseByCategory: Object.entries(expenseByCategory).map(([name, amount]) => ({
        category: name,
        amount: parseFloat(amount.toFixed(2))
      })),
      // Last month comparison
      lastMonth: lastMonthTransactions.length > 0 ? {
        income: parseFloat(lastMonthIncome.toFixed(2)),
        expense: parseFloat(lastMonthExpense.toFixed(2)),
        savings: parseFloat((lastMonthIncome - lastMonthExpense).toFixed(2)),
        incomeChange: parseFloat(incomeChange.toFixed(2)),
        expenseChange: parseFloat(expenseChange.toFixed(2))
      } : null,
      transactions: transactions.map(tx => ({
        ...tx,
        amount: Number(tx.amount)
      }))
    })
  } catch (err) {
    console.error('[Report.monthly]', err)
    res.status(500).json({ message: err.message })
  }
}

/**
 * GET /api/reports/summary?currency=INR
 * All-time summary with category breakdowns.
 */
exports.summary = async (req, res) => {
  try {
    const targetCurrency = req.query.currency || 'INR'

    const transactions = await prisma.transaction.findMany({
      where: { userId: req.user.id },
      include: { category: true },
      orderBy: { date: 'desc' }
    })

    let totalIncome = 0
    let totalExpense = 0
    const expenseByCategory = {}

    // Group by month for trend data
    const monthlyData = {}

    for (const tx of transactions) {
      const convertedAmount = await convert(Number(tx.amount), tx.currency || 'INR', targetCurrency)
      const monthKey = `${tx.date.getFullYear()}-${String(tx.date.getMonth() + 1).padStart(2, '0')}`
      const categoryName = tx.category?.name || 'Uncategorized'

      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { income: 0, expense: 0 }
      }

      if (tx.type === 'INCOME') {
        totalIncome += convertedAmount
        monthlyData[monthKey].income += convertedAmount
      } else {
        totalExpense += convertedAmount
        expenseByCategory[categoryName] = (expenseByCategory[categoryName] || 0) + convertedAmount
        monthlyData[monthKey].expense += convertedAmount
      }
    }

    // Sort monthly data chronologically
    const monthlyTrend = Object.entries(monthlyData)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, data]) => ({
        month,
        income: parseFloat(data.income.toFixed(2)),
        expense: parseFloat(data.expense.toFixed(2)),
        savings: parseFloat((data.income - data.expense).toFixed(2))
      }))

    res.json({
      currency: targetCurrency,
      totalIncome: parseFloat(totalIncome.toFixed(2)),
      totalExpense: parseFloat(totalExpense.toFixed(2)),
      totalSavings: parseFloat((totalIncome - totalExpense).toFixed(2)),
      expenseByCategory: Object.entries(expenseByCategory)
        .sort(([, a], [, b]) => b - a)
        .map(([name, amount]) => ({
          category: name,
          amount: parseFloat(amount.toFixed(2))
        })),
      monthlyTrend
    })
  } catch (err) {
    console.error('[Report.summary]', err)
    res.status(500).json({ message: err.message })
  }
}
