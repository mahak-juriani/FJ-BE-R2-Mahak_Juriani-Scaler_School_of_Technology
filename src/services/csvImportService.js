const prisma = require('../prisma/client')

const CATEGORIZATION_RULES = {
  'Food & Dining': ['food', 'restaurant', 'cafe', 'pizza', 'burger', 'lunch', 'dinner', 'breakfast', 'grocery', 'supermarket', 'walmart', 'carrefour', 'swiggy', 'zomato', 'ubereats', 'blinkit'],
  'Transportation': ['taxi', 'uber', 'ola', 'cab', 'auto', 'bus', 'train', 'flight', 'railway', 'airways', 'meru', 'commute', 'transport'],
  'Shopping': ['mall', 'shop', 'store', 'amazon', 'flipkart', 'myntra', 'cloth', 'shoe', 'apparel', 'retail', 'purchase', 'buy'],
  'Entertainment': ['movie', 'cinema', 'theatre', 'ticket', 'concert', 'gaming', 'spotify', 'netflix', 'game', 'play'],
  'Utilities': ['electric', 'water', 'gas', 'bill', 'internet', 'phone', 'broadband', 'utility', 'power'],
  'Healthcare': ['hospital', 'doctor', 'medicine', 'pharmacy', 'health', 'medical', 'clinic', 'dental'],
  'Insurance': ['insurance', 'premium', 'policy'],
  'Rent': ['rent', 'landlord', 'apartment', 'flat', 'house', 'lease']
}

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

function autoCategorize(description) {

  if (!description)
    return null

  const words =

    description
      .toLowerCase()
      .replace(/[^\w\s]/g, '')

      .split(/\s+/)

  for (

    const [
      category,
      keywords

    ]

    of Object.entries(
      CATEGORIZATION_RULES
    )

  ) {

    for (

      const keyword

      of keywords

    ) {

      if (

        words.includes(

          keyword.toLowerCase()

        )

      ) {

        return category

      }

    }

  }

  return null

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

      // Determine transaction type based on amount sign
      const transactionType = amount > 0 ? 'INCOME' : 'EXPENSE'
      const absAmount = Math.abs(amount)

      // Check for duplicates
      const duplicate = await isDuplicate(userId, absAmount, date, description)
      if (duplicate) {
        results.duplicates++
        continue
      }

      // Auto-categorize (only for expenses)
      const categoryName = transactionType === 'EXPENSE' ? autoCategorize(description) : null
      let categoryId = null

      if (categoryName) {
        const category = await getOrCreateCategory(userId, categoryName, 'EXPENSE')
        if (category) {
          categoryId = category.id
        }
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
  autoCategorize,
  isDuplicate,
  getOrCreateCategory,
  importTransactions
}
