const prisma = require('../prisma/client')

// POST /api/budgets/overall - Overall monthly budget (categoryId = null)
exports.createOverall = async (req, res) => {
  try {
    const { limit, month, year } = req.body

    if (!limit || !month || !year) {
      return res.status(400).json({ message: 'limit, month, and year are required' })
    }

    // Upsert: update if overall budget already exists for this month/year
    const existing = await prisma.budget.findFirst({
      where: {
        userId: req.user.id,
        month: Number(month),
        year: Number(year),
        categoryId: {
          equals: null
        }
      }
    })

    let budget
    if (existing) {
      budget = await prisma.budget.update({
        where: { id: existing.id },
        data: { limit: Number(limit).toFixed(2) }
      })
    } else {
      budget = await prisma.budget.create({
        data: {
          limit: Number(limit).toFixed(2),
          month: Number(month),
          year: Number(year),
          categoryId: null,
          userId: req.user.id
        }
      })
    }

    res.status(201).json(budget)
  } catch (err) {
    console.error('[Budget.createOverall]', err)
    res.status(500).json({ message: err.message })
  }
}

// POST /api/budgets
exports.create = async (req, res) => {
  try {
    const { categoryId, limit, month, year } = req.body

    if (!categoryId || !limit || !month || !year) {
      return res.status(400).json({ message: 'categoryId, limit, month, and year are required' })
    }

    // Verify the category belongs to this user
    const category = await prisma.category.findFirst({
      where: { id: categoryId, userId: req.user.id }
    })

    if (!category) {
      return res.status(400).json({ message: 'Invalid category' })
    }

    // Upsert: update if budget already exists for this category/month/year
    const existing = await prisma.budget.findFirst({
      where: { userId: req.user.id, categoryId, month: Number(month), year: Number(year) }
    })

    let budget
    if (existing) {
      budget = await prisma.budget.update({
        where: { id: existing.id },
        data: { limit: Number(limit).toFixed(2) },
        include: { category: true }
      })
    } else {
      budget = await prisma.budget.create({
        data: {
          limit: Number(limit).toFixed(2),
          month: Number(month),
          year: Number(year),
          categoryId,
          userId: req.user.id
        },
        include: { category: true }
      })
    }

    res.status(201).json(budget)
  } catch (err) {
    console.error('[Budget.create]', err)
    res.status(500).json({ message: err.message })
  }
}

// GET /api/budgets/progress
exports.progress = async (req, res) => {
  try {
    const now = new Date()
    const month = Number(req.query.month) || now.getMonth() + 1
    const year = Number(req.query.year) || now.getFullYear()

    const budgets = await prisma.budget.findMany({
      where: { userId: req.user.id, month, year },
      include: { category: true }
    })

    // For each budget, calculate how much has been spent this month
    const startOfMonth = new Date(year, month - 1, 1)
    const endOfMonth = new Date(year, month, 1)

    const result = await Promise.all(
      budgets.map(async (b) => {
        const whereClause = {
          userId: req.user.id,
          type: 'EXPENSE',
          date: { gte: startOfMonth, lt: endOfMonth }
        }

        // If categoryId is null, get all expenses (overall budget)
        // Otherwise, get only expenses for that category
        if (b.categoryId !== null) {
          whereClause.categoryId = b.categoryId
        }

        const transactions = await prisma.transaction.findMany({
          where: whereClause
        })

        const spent = transactions.reduce((sum, t) => sum + Number(t.amount), 0)
        const limit = Number(b.limit)
        const percentage = limit > 0 ? Math.min((spent / limit) * 100, 200) : 0

        return {
          ...b,
          spent: parseFloat(spent.toFixed(2)),
          limit,
          percentage: parseFloat(percentage.toFixed(1)),
          isOverBudget: spent > limit
        }
      })
    )

    res.json(result)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

// GET /api/budgets/overall
exports.getOverall = async (req, res) => {
  try {
    const month = Number(req.query.month) || new Date().getMonth() + 1
    const year = Number(req.query.year) || new Date().getFullYear()

    const overall = await prisma.budget.findFirst({
      where: {
        userId: req.user.id,
        month,
        year,
        categoryId: {
          equals: null
        }
      }
    })

    if (!overall) {
      return res.json({ message: 'No overall budget set', limit: 0, month, year })
    }

    res.json(overall)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

// DELETE /api/budgets/:id
exports.delete = async (req, res) => {
  try {
    const existing = await prisma.budget.findUnique({ where: { id: req.params.id } })
    if (!existing || existing.userId !== req.user.id) {
      return res.status(404).json({ message: 'Budget not found' })
    }
    await prisma.budget.delete({ where: { id: req.params.id } })
    res.json({ message: 'Budget deleted' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

// Helper function to check and send budget exceeded emails
exports.checkAndSendBudgetAlerts = async function checkAndSendBudgetAlerts(userId, month, year) {
  try {
    const emailService = require('../services/emailService')
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) return

    const budgets = await prisma.budget.findMany({
      where: { userId, month, year },
      include: { category: true }
    })

    const startOfMonth = new Date(year, month - 1, 1)
    const endOfMonth = new Date(year, month, 1)
    const now = new Date()
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

    // Check each budget
    for (const b of budgets) {
      const whereClause = {
        userId,
        type: 'EXPENSE',
        date: { gte: startOfMonth, lt: endOfMonth }
      }

      if (b.categoryId !== null) {
        whereClause.categoryId = b.categoryId
      }

      const transactions = await prisma.transaction.findMany({
        where: whereClause
      })

      const spent = transactions.reduce((sum, t) => sum + Number(t.amount), 0)
      const limit = Number(b.limit)
      const isOverBudget = spent > limit

      // Send email if: budget is over AND (never sent OR 30 days have passed since last alert)
      const lastAlertTime = b.lastAlertAcknowledgedAt
      const shouldSendEmail = isOverBudget && (!lastAlertTime || new Date(lastAlertTime) < thirtyDaysAgo)

      if (shouldSendEmail) {
        const budgetName = b.categoryId ? b.category?.name : 'Overall Budget'
        const overBy = spent - limit

        // Send email
        await emailService.sendBudgetExceededEmail({
          userEmail: user.email,
          userName: user.name,
          budgetName,
          spent: parseFloat(spent.toFixed(2)),
          limit,
          overBy: parseFloat(overBy.toFixed(2)),
          percentage: parseFloat(((spent / limit) * 100).toFixed(1))
        })

        // Update the lastAlertAcknowledgedAt timestamp to mark that we've sent the email
        await prisma.budget.update({
          where: { id: b.id },
          data: { lastAlertAcknowledgedAt: new Date() }
        })
      }
    }
  } catch (err) {
    console.error('[Budget.checkAndSendBudgetAlerts]', err)
  }
}