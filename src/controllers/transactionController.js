const prisma = require('../prisma/client')
const { checkBudget } = require('../services/budgetService')

// POST /api/transactions
exports.create = async (req, res) => {
  try {
    const { amount, description, date, type, currency, categoryId } = req.body

    // Validate required fields
    if (amount === undefined || amount === null || !type || !date) {
      return res.status(400).json({ message: 'amount, type, and date are required' })
    }

    const parsedAmount = Number(amount)

    // Allow negative amounts for EXPENSE (refunds), reject negative for INCOME
    if (type === 'INCOME' && parsedAmount < 0) {
      return res.status(400).json({ message: 'Income amount cannot be negative' })
    }

    // Validate category if provided
    if (categoryId) {
      const category = await prisma.category.findUnique({ where: { id: categoryId } })
      if (!category) {
        return res.status(400).json({ message: 'Invalid category' })
      }
    }

    // Use Prisma Decimal-safe value — pass as string to preserve precision
    const tx = await prisma.transaction.create({
      data: {
        amount: parsedAmount.toFixed(2),
        description: description || null,
        date: new Date(date),
        type,
        currency: currency || 'INR',
        categoryId: categoryId || null,
        userId: req.user.id
      },
      include: { category: true }
    })

    // Check budget after creating expense — non-blocking
    if (type === 'EXPENSE' && categoryId) {
      checkBudget(req.user.id, categoryId).catch(err =>
        console.error('[create] budget check failed:', err.message)
      )
    }

    res.status(201).json(tx)
  } catch (err) {
    console.error('[Transaction.create]', err)
    res.status(500).json({ message: err.message })
  }
}

// GET /api/transactions
exports.list = async (req, res) => {
  try {
    const { type, currency, from, to, categoryId } = req.query

    const where = { userId: req.user.id }
    if (type) where.type = type
    if (currency) where.currency = currency
    if (categoryId) where.categoryId = categoryId
    if (from || to) {
      where.date = {}
      if (from) where.date.gte = new Date(from)
      if (to) where.date.lte = new Date(to)
    }

    const data = await prisma.transaction.findMany({
      where,
      include: { category: true },
      orderBy: { date: 'desc' }
    })

    res.json(data)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

// PATCH /api/transactions/:id
exports.update = async (req, res) => {
  try {
    const { amount, description, date, type, currency, categoryId } = req.body

    // Validate ownership
    const existing = await prisma.transaction.findUnique({ where: { id: req.params.id } })
    if (!existing || existing.userId !== req.user.id) {
      return res.status(404).json({ message: 'Transaction not found' })
    }

    const parsedAmount = amount !== undefined ? Number(amount) : undefined

    const tx = await prisma.transaction.update({
      where: { id: req.params.id },
      data: {
        ...(parsedAmount !== undefined && { amount: parsedAmount.toFixed(2) }),
        ...(description !== undefined && { description }),
        ...(date && { date: new Date(date) }),
        ...(type && { type }),
        ...(currency && { currency }),
        ...(categoryId !== undefined && { categoryId: categoryId || null })
      },
      include: { category: true }
    })

    res.json(tx)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

// DELETE /api/transactions/:id
exports.delete = async (req, res) => {
  try {
    const existing = await prisma.transaction.findUnique({ where: { id: req.params.id } })
    if (!existing || existing.userId !== req.user.id) {
      return res.status(404).json({ message: 'Transaction not found' })
    }

    await prisma.transaction.delete({ where: { id: req.params.id } })
    res.json({ message: 'Deleted' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

// POST /api/transactions/receipt  (multipart/form-data, field: receipt)
exports.uploadReceipt = async (req, res) => {
  try {
    const file = req.file
    if (!file) {
      return res.status(400).json({ message: 'No receipt file uploaded' })
    }

    const { transactionId } = req.body
    if (!transactionId) {
      return res.status(400).json({ message: 'transactionId is required' })
    }

    // Validate ownership
    const existing = await prisma.transaction.findUnique({ where: { id: transactionId } })
    if (!existing || existing.userId !== req.user.id) {
      return res.status(404).json({ message: 'Transaction not found' })
    }

    const tx = await prisma.transaction.update({
      where: { id: transactionId },
      data: { receiptUrl: `/uploads/${file.filename}` }
    })

    res.json({ message: 'Receipt uploaded', receiptUrl: tx.receiptUrl })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}