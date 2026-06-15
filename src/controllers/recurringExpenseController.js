const prisma = require('../prisma/client')

// Get all recurring expenses for a user
exports.list = async (req, res) => {
  try {
    const expenses = await prisma.recurringExpense.findMany({
      where: { userId: req.user.id },
      include: { category: true },
      orderBy: { nextDueDate: 'asc' }
    })
    res.json(expenses)
  } catch (err) {
    console.error('[RecurringExpense.list]', err)
    res.status(500).json({ message: err.message })
  }
}

// Create recurring expense/income
exports.create = async (req, res) => {
  try {
    const { name, amount, currency, frequency, categoryId, nextDueDate, type } = req.body

    if (!name || !amount || !frequency || !type) {
      return res.status(400).json({ message: 'name, amount, frequency, and type are required' })
    }

    if (type !== 'INCOME' && type !== 'EXPENSE') {
      return res.status(400).json({ message: 'type must be INCOME or EXPENSE' })
    }

    // Validate category if provided
    if (categoryId) {
      const category = await prisma.category.findUnique({ where: { id: categoryId } })
      if (!category) {
        return res.status(400).json({ message: 'Invalid category' })
      }
    }

    const expense = await prisma.recurringExpense.create({
      data: {
        name,
        amount: Number(amount).toFixed(2),
        currency: currency || 'INR',
        type,
        frequency,
        nextDueDate: nextDueDate ? new Date(nextDueDate) : new Date(),
        categoryId: categoryId || null,
        userId: req.user.id
      },
      include: { category: true }
    })

    res.status(201).json(expense)
  } catch (err) {
    console.error('[RecurringExpense.create]', err)
    res.status(500).json({ message: err.message })
  }
}

// Update recurring expense/income
exports.update = async (req, res) => {
  try {
    const { id } = req.params
    const { name, amount, currency, frequency, categoryId, isActive, nextDueDate, type } = req.body

    // Verify ownership
    const existing = await prisma.recurringExpense.findUnique({ where: { id } })
    if (!existing || existing.userId !== req.user.id) {
      return res.status(404).json({ message: 'Recurring expense not found' })
    }

    // Validate type if provided
    if (type && type !== 'INCOME' && type !== 'EXPENSE') {
      return res.status(400).json({ message: 'type must be INCOME or EXPENSE' })
    }

    // Validate category if provided
    if (categoryId && categoryId !== null) {
      const category = await prisma.category.findUnique({ where: { id: categoryId } })
      if (!category) {
        return res.status(400).json({ message: 'Invalid category' })
      }
    }

    const updated = await prisma.recurringExpense.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(amount !== undefined && { amount: Number(amount).toFixed(2) }),
        ...(currency && { currency }),
        ...(type && { type }),
        ...(frequency && { frequency }),
        ...(categoryId !== undefined && { categoryId: categoryId || null }),
        ...(isActive !== undefined && { isActive }),
        ...(nextDueDate && { nextDueDate: new Date(nextDueDate) })
      },
      include: { category: true }
    })

    res.json(updated)
  } catch (err) {
    console.error('[RecurringExpense.update]', err)
    res.status(500).json({ message: err.message })
  }
}

// Delete recurring expense
exports.delete = async (req, res) => {
  try {
    const { id } = req.params

    const existing = await prisma.recurringExpense.findUnique({ where: { id } })
    if (!existing || existing.userId !== req.user.id) {
      return res.status(404).json({ message: 'Recurring expense not found' })
    }

    await prisma.recurringExpense.delete({ where: { id } })
    res.json({ message: 'Deleted' })
  } catch (err) {
    console.error('[RecurringExpense.delete]', err)
    res.status(500).json({ message: err.message })
  }
}
