const Groq = require('groq-sdk')

const apiKey = process.env.GROQ_API_KEY

if (!apiKey || apiKey === 'your_groq_api_key_here') {
  console.warn('⚠️  GROQ_API_KEY not configured. AI features will be unavailable.')
}

const groq = apiKey && apiKey !== 'your_groq_api_key_here'
  ? new Groq({ apiKey })
  : null

// AI Expense Categorization
async function categorizeExpense(description, availableCategories) {
  if (!groq) {
    throw new Error('GROQ_API_KEY not configured')
  }

  if (!description || description.trim().length === 0) {
    return null
  }

  const categoryList = availableCategories.map(c => c.name).join(', ')

  const message = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    max_tokens: 256,
    messages: [
      {
        role: 'user',
        content: `You are a finance expert. Given a transaction description, predict the most appropriate category from the list provided.

Available categories: ${categoryList}

Transaction description: "${description}"

Respond with ONLY the category name from the list. If uncertain, choose the most likely one. Do not include any other text.`
      }
    ]
  })

  const response = message.choices[0]?.message?.content?.trim() || null

  if (!response) return null

  // Find matching category
  const matched = availableCategories.find(c =>
    c.name.toLowerCase() === response.toLowerCase() ||
    response.toLowerCase().includes(c.name.toLowerCase())
  )

  return matched || null
}

// AI Category and Type Detection for CSV Import
async function detectCategoryAndType(description, expenseCategories, incomeCategories) {
  if (!groq) {
    throw new Error('GROQ_API_KEY not configured')
  }

  if (!description || description.trim().length === 0) {
    return null
  }

  const expenseList = expenseCategories.map(c => c.name).join(', ')
  const incomeList = incomeCategories.map(c => c.name).join(', ')

  const message = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    max_tokens: 256,
    messages: [
      {
        role: 'user',
        content: `You are a finance expert. Given a transaction description, determine:
1. Whether it's an INCOME or EXPENSE
2. The most appropriate category

Expense categories: ${expenseList}
Income categories: ${incomeList}

Transaction description: "${description}"

Respond in JSON format only:
{
  "type": "INCOME" or "EXPENSE",
  "category": "category name from the appropriate list"
}

Do not include any other text, only valid JSON.`
      }
    ]
  })

  try {
    const text = message.choices[0]?.message?.content?.trim() || ''
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) return null

    const result = JSON.parse(jsonMatch[0])

    // Validate the response
    if (!result.type || !result.category) return null

    // Find matching category based on type
    const categories = result.type === 'INCOME' ? incomeCategories : expenseCategories

    // Try exact match first
    let matched = categories.find(c =>
      c.name.toLowerCase() === result.category.toLowerCase()
    )

    // Then try partial match
    if (!matched) {
      matched = categories.find(c =>
        c.name.toLowerCase().includes(result.category.toLowerCase()) ||
        result.category.toLowerCase().includes(c.name.toLowerCase())
      )
    }

    // If still no match, try fuzzy matching (first 3 letters)
    if (!matched && result.category.length >= 3) {
      const aiCatStart = result.category.toLowerCase().substring(0, 3)
      matched = categories.find(c =>
        c.name.toLowerCase().substring(0, 3) === aiCatStart
      )
    }

    if (!matched) return null

    return {
      type: result.type,
      category: matched
    }
  } catch (e) {
    console.error('Category and type detection parsing error:', e)
    return null
  }
}

// AI Budget Recommendation
async function generateBudgetRecommendations(userId, monthlyData, categories) {
  if (!groq) {
    throw new Error('GROQ_API_KEY not configured')
  }

  if (!monthlyData || monthlyData.length === 0) {
    return null
  }

  const summary = monthlyData.map(m => ({
    month: m.month,
    income: m.income,
    totalExpense: m.totalExpense,
    byCategory: m.byCategory
  }))

  const categoryNames = categories.map(c => c.name).join(', ')

  const message = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    max_tokens: 1024,
    messages: [
      {
        role: 'user',
        content: `You are a financial advisor. Analyze the following spending patterns and recommend monthly budget limits for each category.

Categories: ${categoryNames}

Last 3 months spending data:
${JSON.stringify(summary, null, 2)}

Provide budget recommendations in JSON format:
{
  "recommendations": [
    { "category": "Category Name", "suggestedBudget": 5000, "reason": "short reason" }
  ],
  "insight": "overall observation about spending"
}

Be realistic based on historical spending. Return only valid JSON.`
      }
    ]
  })

  try {
    const text = message.choices[0]?.message?.content || '{}'
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    return jsonMatch ? JSON.parse(jsonMatch[0]) : null
  } catch (e) {
    console.error('Budget recommendation parsing error:', e)
    return null
  }
}

// AI Financial Insights
async function generateFinancialInsights(userId, financialData) {
  if (!groq) {
    throw new Error('GROQ_API_KEY not configured')
  }

  const message = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    max_tokens: 1024,
    messages: [
      {
        role: 'user',
        content: `You are a personal finance advisor. Analyze the following financial data and provide insights.

Financial Data:
${JSON.stringify(financialData, null, 2)}

Generate a natural-language financial report with:
1. Overall financial health assessment
2. Key spending patterns and observations
3. Savings rate analysis
4. Actionable recommendations (3-5 bullet points)
5. Areas of concern or opportunities

Format as markdown. Be concise and actionable.`
      }
    ]
  })

  return message.choices[0]?.message?.content || null
}

module.exports = {
  categorizeExpense,
  detectCategoryAndType,
  generateBudgetRecommendations,
  generateFinancialInsights
}
