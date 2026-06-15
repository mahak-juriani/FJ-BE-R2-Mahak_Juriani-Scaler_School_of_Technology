const prisma = require('../prisma/client')
const groqService = require('../services/groqService')

// POST /api/ai/categorize-expense
// Suggest category for a transaction description
exports.categorizeExpense = async (req, res) => {
  try {
    const { description } = req.body

    if (!description) {
      return res.status(400).json({ message: 'description is required' })
    }

    // Fetch user's categories
    const categories = await prisma.category.findMany({
      where: { userId: req.user.id, type: 'EXPENSE' }
    })

    if (categories.length === 0) {
      return res.json({ category: null, message: 'No expense categories found' })
    }

    const suggestion = await groqService.categorizeExpense(description, categories)

    res.json({ category: suggestion })
  } catch (err) {
    console.error('[AI.categorizeExpense]', err)
    if (err.message?.includes('401') || err.message?.includes('API key')) {
      return res.status(503).json({ message: 'AI service not configured. Please add GROQ_API_KEY to .env' })
    }
    res.status(500).json({ message: err.message })
  }
}

// POST /api/ai/detect-category-and-type
// Detect both category and type (INCOME/EXPENSE) for a transaction description
exports.detectCategoryAndType = async (req, res) => {
  try {
    const { description } = req.body

    if (!description) {
      return res.status(400).json({ message: 'description is required' })
    }

    // Fetch user's categories
    const expenseCategories = await prisma.category.findMany({
      where: { userId: req.user.id, type: 'EXPENSE' }
    })
    const incomeCategories = await prisma.category.findMany({
      where: { userId: req.user.id, type: 'INCOME' }
    })

    if (expenseCategories.length === 0 && incomeCategories.length === 0) {
      return res.json({ type: null, category: null, message: 'No categories found' })
    }

    const result = await groqService.detectCategoryAndType(description, expenseCategories, incomeCategories)

    res.json({ type: result?.type || null, category: result?.category || null })
  } catch (err) {
    console.error('[AI.detectCategoryAndType]', err)
    if (err.message?.includes('401') || err.message?.includes('API key')) {
      return res.status(503).json({ message: 'AI service not configured. Please add GROQ_API_KEY to .env' })
    }
    res.status(500).json({ message: err.message })
  }
}

// GET /api/ai/budget-recommendations
// Analyze spending and suggest budgets
exports.budgetRecommendations = async (req, res) => {
  try {
    const now = new Date()
    const monthsBack = 3

    // Get transactions from last 3 months
    const transactions = await prisma.transaction.findMany({
      where: {
        userId: req.user.id,
        date: {
          gte: new Date(now.getFullYear(), now.getMonth() - monthsBack + 1, 1)
        }
      },
      include: { category: true }
    })

    // Group by month and category
    const monthlyData = []
    for (let i = monthsBack - 1; i >= 0; i--) {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const month = monthDate.toLocaleString('default', { month: 'short', year: '2-digit' })

      const monthTransactions = transactions.filter(t => {
        const txMonth = new Date(t.date).getMonth()
        const txYear = new Date(t.date).getFullYear()
        return txMonth === monthDate.getMonth() && txYear === monthDate.getFullYear()
      })

      const income = monthTransactions
        .filter(t => t.type === 'INCOME')
        .reduce((sum, t) => sum + Number(t.amount), 0)

      const totalExpense = monthTransactions
        .filter(t => t.type === 'EXPENSE')
        .reduce((sum, t) => sum + Number(t.amount), 0)

      const byCategory = {}
      monthTransactions
        .filter(t => t.type === 'EXPENSE' && t.category)
        .forEach(t => {
          const catName = t.category.name
          byCategory[catName] = (byCategory[catName] || 0) + Number(t.amount)
        })

      monthlyData.push({ month, income, totalExpense, byCategory })
    }

    // Get all expense categories
    const categories = await prisma.category.findMany({
      where: { userId: req.user.id, type: 'EXPENSE' }
    })

    // Get AI recommendations
    const recommendations = await groqService.generateBudgetRecommendations(
      req.user.id,
      monthlyData,
      categories
    )

    res.json(recommendations || { recommendations: [], insight: 'Insufficient data for recommendations' })
  } catch (err) {
    console.error('[AI.budgetRecommendations]', err)
    if (err.message?.includes('401') || err.message?.includes('API key')) {
      return res.status(503).json({ message: 'AI service not configured. Please add GROQ_API_KEY to .env' })
    }
    res.status(500).json({ message: err.message })
  }
}

// GET /api/ai/financial-insights
// Generate overall financial health insights
exports.financialInsights = async (req, res) => {
  try {
    const now = new Date()
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1)

    // Current month data
    const thisMonthTransactions = await prisma.transaction.findMany({
      where: {
        userId: req.user.id,
        date: { gte: monthStart, lt: monthEnd }
      },
      include: { category: true }
    })

    const income = thisMonthTransactions
      .filter(t => t.type === 'INCOME')
      .reduce((sum, t) => sum + Number(t.amount), 0)

    const expenses = thisMonthTransactions
      .filter(t => t.type === 'EXPENSE')
      .reduce((sum, t) => sum + Number(t.amount), 0)

    const savings = income - expenses
    const savingsRate = income > 0 ? ((savings / income) * 100).toFixed(1) : 0

    // Category breakdown
    const categoryBreakdown = {}
    thisMonthTransactions
      .filter(t => t.type === 'EXPENSE' && t.category)
      .forEach(t => {
        const catName = t.category.name
        categoryBreakdown[catName] = (categoryBreakdown[catName] || 0) + Number(t.amount)
      })

    // Recurring expenses
    const recurringExpenses = await prisma.recurringExpense.findMany({
      where: { userId: req.user.id, type: 'EXPENSE' },
      include: { category: true }
    })

    const recurringTotal = recurringExpenses.reduce((sum, r) => sum + Number(r.amount), 0)

    // Last month comparison
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const lastMonthEnd = monthStart
    const lastMonthTransactions = await prisma.transaction.findMany({
      where: {
        userId: req.user.id,
        date: { gte: lastMonthStart, lt: lastMonthEnd }
      }
    })

    const lastMonthIncome = lastMonthTransactions
      .filter(t => t.type === 'INCOME')
      .reduce((sum, t) => sum + Number(t.amount), 0)

    const lastMonthExpenses = lastMonthTransactions
      .filter(t => t.type === 'EXPENSE')
      .reduce((sum, t) => sum + Number(t.amount), 0)

    // Compose financial data for AI
    const financialData = {
      currentMonth: {
        income: parseFloat(income.toFixed(2)),
        expenses: parseFloat(expenses.toFixed(2)),
        savings: parseFloat(savings.toFixed(2)),
        savingsRate: `${savingsRate}%`,
        categoryBreakdown,
        recurringSubscriptions: {
          count: recurringExpenses.length,
          monthlyTotal: parseFloat(recurringTotal.toFixed(2))
        },
        transactionCount: thisMonthTransactions.length
      },
      lastMonth: {
        income: parseFloat(lastMonthIncome.toFixed(2)),
        expenses: parseFloat(lastMonthExpenses.toFixed(2)),
        savingsRate: lastMonthIncome > 0 ? `${(((lastMonthIncome - lastMonthExpenses) / lastMonthIncome) * 100).toFixed(1)}%` : '0%'
      },
      topExpenseCategories: Object.entries(categoryBreakdown)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
        .map(([name, amount]) => ({ name, amount: parseFloat(amount.toFixed(2)) }))
    }

    // Get AI insights
    const insights = await groqService.generateFinancialInsights(req.user.id, financialData)

    res.json({
      financialData,
      insights
    })
  } catch (err) {
    console.error('[AI.financialInsights]', err)
    if (err.message?.includes('401') || err.message?.includes('API key')) {
      return res.status(503).json({ message: 'AI service not configured. Please add GROQ_API_KEY to .env' })
    }
    res.status(500).json({ message: err.message })
  }
}
