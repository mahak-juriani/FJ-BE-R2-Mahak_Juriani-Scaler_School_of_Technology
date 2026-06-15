const prisma = require('../prisma/client')
const { checkBudget, checkOverallBudget, checkSavings } = require('../services/budgetService')
const { checkAndSendBudgetAlerts } = require('./budgetController')
const CSVImportService = require('../services/csvImportService')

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

    // Check budgets after creating expense — non-blocking
    if (type === 'EXPENSE') {
      // Check category budget if category is set
      if (categoryId) {
        checkBudget(req.user.id, categoryId).catch(err =>
          console.error('[create] category budget check failed:', err.message)
        )
      }

      // Check overall budget
      checkOverallBudget(req.user.id).catch(err =>
        console.error('[create] overall budget check failed:', err.message)
      )

      // Send budget exceeded emails if applicable
      const today = new Date()
      const month = today.getMonth() + 1
      const year = today.getFullYear()
      checkAndSendBudgetAlerts(req.user.id, month, year).catch(err =>
        console.error('[create] budget alert email failed:', err.message)
      )
    }

    // Check monthly savings — non-blocking
    checkSavings(req.user.id).catch(err =>
      console.error('[create] savings check failed:', err.message)
    )

    res.status(201).json(tx)
  } catch (err) {
    console.error('[Transaction.create]', err)
    res.status(500).json({ message: err.message })
  }
}

// GET /api/transactions
exports.list = async (req, res) => {
  try {
    const { type, currency, from, to, categoryId, page = 1, limit = 25 } = req.query

    const where = { userId: req.user.id }
    if (type) where.type = type
    if (currency) where.currency = currency
    if (categoryId) where.categoryId = categoryId
    if (from || to) {
      where.date = {}
      if (from) where.date.gte = new Date(from)
      if (to) where.date.lte = new Date(to)
    }

    const pageNum = Math.max(1, parseInt(page) || 1)
    const pageSize = Math.max(1, Math.min(100, parseInt(limit) || 25))
    const skip = (pageNum - 1) * pageSize

    const [data, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        include: { category: true },
        orderBy: { date: 'desc' },
        skip,
        take: pageSize
      }),
      prisma.transaction.count({ where })
    ])

    res.json({
      data,
      pagination: {
        page: pageNum,
        limit: pageSize,
        total,
        pages: Math.ceil(total / pageSize)
      }
    })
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

// POST /api/transactions/with-receipt (multipart/form-data)
// Creates transaction + uploads receipt in one step
exports.createWithReceipt = async (req, res) => {
  try {
    const file = req.file
    const { amount, description, date, type, currency, categoryId } = req.body

    // Validate required fields
    if (amount === undefined || amount === null || !type || !date) {
      return res.status(400).json({ message: 'amount, type, and date are required' })
    }

    if (!file) {
      return res.status(400).json({ message: 'receipt file is required' })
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

    // Create transaction with receipt
    const tx = await prisma.transaction.create({
      data: {
        amount: parsedAmount.toFixed(2),
        description: description || null,
        date: new Date(date),
        type,
        currency: currency || 'INR',
        categoryId: categoryId || null,
        receiptUrl: `/uploads/${file.filename}`,
        userId: req.user.id
      },
      include: { category: true }
    })

    // Check budget after creating expense — non-blocking
    if (type === 'EXPENSE' && categoryId) {
      checkBudget(req.user.id, categoryId).catch(err =>
        console.error('[createWithReceipt] budget check failed:', err.message)
      )
    }

    // Check monthly savings — non-blocking
    checkSavings(req.user.id).catch(err =>
      console.error('[createWithReceipt] savings check failed:', err.message)
    )

    res.status(201).json({ message: 'Transaction created with receipt', transaction: tx })
  } catch (err) {
    console.error('[Transaction.createWithReceipt]', err)
    res.status(500).json({ message: err.message })
  }
}

// POST /api/transactions/receipt  (multipart/form-data, field: receipt)
// Legacy: attach receipt to existing transaction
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

// POST /api/transactions/import-csv (multipart/form-data, field: csvFile)
// Import transactions from bank statement CSV
exports.importCSV = async (req, res) => {
  try {
    const file = req.file
    if (!file) {
      return res.status(400).json({ message: 'CSV file is required' })
    }

    // Read file content
    const csvContent = file.buffer.toString('utf-8')

    // Parse CSV
    const csvRows = CSVImportService.parseCSV(csvContent)
    if (csvRows.length === 0) {
      return res.status(400).json({ message: 'CSV file contains no data rows' })
    }

    // Import transactions
    const results = await CSVImportService.importTransactions(req.user.id, csvRows)

    // Trigger budget check for imported transactions
    if (results.imported > 0) {
      checkSavings(req.user.id).catch(err =>
        console.error('[importCSV] savings check failed:', err.message)
      )
    }

    res.status(201).json({
      message: 'Import completed successfully',
      summary: {
        imported: results.imported,
        duplicates: results.duplicates,
        errors: results.errors.length,
        totalRows: csvRows.length
      },
      errors: results.errors.slice(0, 10),
      transactions: results.transactions.slice(0, 5)
    })
  } catch (err) {
    console.error('[importCSV] Error:', err)
    res.status(400).json({ message: err.message })
  }
}