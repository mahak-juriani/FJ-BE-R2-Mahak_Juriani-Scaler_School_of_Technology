const prisma = require('../prisma/client')
const groqService = require('./groqService')

function parseCSV(csvContent) {
  const lines = csvContent.trim().split('\n').filter(line => line.trim())
  if (lines.length < 2) {
    throw new Error('CSV must contain header and at least one data row')
  }

  const headers = lines[0].split(',').map(h => h.trim().toLowerCase())
  const rows = []

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',')
    const row = {}
    headers.forEach((header, idx) => {
      row[header] = values[idx] ? values[idx].trim() : ''
    })
    if (Object.values(row).some(v => v)) { 
      rows.push(row)
    }
  }

  return rows
}

async function detectCategoryAndTypeAI(userId, description, categoryCache = null) {
  try {
    if (!description || description.trim().length === 0) {
      return { type: 'EXPENSE', category: null }
    }

    let expenseCategories, incomeCategories

    // Use cache if provided
    if (categoryCache) {
      expenseCategories = categoryCache.expenses
      incomeCategories = categoryCache.incomes
    } else {
      // Fetch user's categories
      expenseCategories = await prisma.category.findMany({
        where: { userId, type: 'EXPENSE' }
      })
      incomeCategories = await prisma.category.findMany({
        where: { userId, type: 'INCOME' }
      })
    }

    if (expenseCategories.length === 0 && incomeCategories.length === 0) {
      return { type: 'EXPENSE', category: null }
    }

    // Add timeout to AI call (10 seconds for larger imports)
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('AI detection timeout')), 10000)
    )

    // Use AI to detect category and type
    const result = await Promise.race([
      groqService.detectCategoryAndType(description, expenseCategories, incomeCategories),
      timeoutPromise
    ])

    if (result) {
      return {
        type: result.type,
        category: result.category
      }
    }

    // Fallback if AI doesn't return a result
    return { type: 'EXPENSE', category: null }
  } catch (err) {
    console.error('[detectCategoryAndTypeAI] Error:', err.message)
    // If AI fails, return default EXPENSE with no category
    return { type: 'EXPENSE', category: null }
  }
}
async function isDuplicate(userId, amount, date, description) {
  try {
    const amountStr = String(amount || 0)
    const dateOnly = new Date(date)
    dateOnly.setHours(0, 0, 0, 0)

    const existing = await prisma.transaction.findFirst({
      where: {
        userId,
        amount: amountStr,
        date: dateOnly,
        description: description || null
      }
    })

    return !!existing
  } catch (err) {
    console.error('[isDuplicate] Error:', err.message)
    return false
  }
}

async function getOrCreateCategory(userId, categoryName, type = 'EXPENSE') {
  try {
    let category = await prisma.category.findFirst({
      where: {
        userId,
        name: categoryName,
        type
      }
    })

    if (!category) {
      category = await prisma.category.create({
        data: {
          userId,
          name: categoryName,
          type
        }
      })
    }

    return category
  } catch (err) {
    console.error('[getOrCreateCategory] Error:', err.message)
    return null
  }
}

async function importTransactions(userId, csvRows) {
  const results = {
    imported: 0,
    duplicates: 0,
    errors: [],
    transactions: []
  }

  // Cache categories to avoid repeated fetches
  const categoryCache = {
    expenses: await prisma.category.findMany({
      where: { userId, type: 'EXPENSE' }
    }),
    incomes: await prisma.category.findMany({
      where: { userId, type: 'INCOME' }
    })
  }

  for (let i = 0; i < csvRows.length; i++) {
    try {
      const row = csvRows[i]

      // Find date field (flexible naming)
      let dateStr = row.date || row.transactiondate || row.posting_date || row['transaction date'] || ''

      // Find amount field (flexible naming)
      let amountStr = row.amount || row.debit || row.credit || row.value || row['transaction amount'] || ''

      // Find description field
      let description = row.description || row.memo || row.narration || row.note || row.details || ''

      if (!dateStr || !amountStr) {
        results.errors.push({
          row: i + 2,
          message: 'Missing required fields (date and/or amount)',
          data: row
        })
        continue
      }

      // Parse date and amount
      const date = new Date(dateStr)
      let amount = parseFloat(amountStr)

      if (isNaN(date.getTime())) {
        results.errors.push({
          row: i + 2,
          message: `Invalid date format: "${dateStr}". Use YYYY-MM-DD format.`,
          data: row
        })
        continue
      }

      if (isNaN(amount) || amount === 0) {
        results.errors.push({
          row: i + 2,
          message: `Invalid amount: "${amountStr}". Must be a number.`,
          data: row
        })
        continue
      }

      const absAmount = Math.abs(amount)

      // Check for duplicates
      const duplicate = await isDuplicate(userId, absAmount, date, description)
      if (duplicate) {
        results.duplicates++
        continue
      }

      // AI-based detection of transaction type and category
      const aiResult = await detectCategoryAndTypeAI(userId, description, categoryCache)
      const transactionType = aiResult.type || 'EXPENSE'
      let categoryId = null

      if (aiResult.category) {
        categoryId = aiResult.category.id
      }

      // Create transaction
      const transaction = await prisma.transaction.create({
        data: {
          userId,
          amount: String(absAmount.toFixed(2)),
          description: description || null,
          date: new Date(date),
          type: transactionType,
          currency: 'INR',
          categoryId: categoryId || null
        },
        include: { category: true }
      })

      results.imported++
      results.transactions.push(transaction)
    } catch (error) {
      console.error(`[importTransactions] Row ${i + 2} error:`, error.message)
      results.errors.push({
        row: i + 2,
        message: error.message,
        data: csvRows[i]
      })
    }
  }

  return results
}

module.exports = {
  parseCSV,
  detectCategoryAndTypeAI,
  isDuplicate,
  getOrCreateCategory,
  importTransactions
}
