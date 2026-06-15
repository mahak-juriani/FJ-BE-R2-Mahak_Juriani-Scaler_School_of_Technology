const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcrypt')

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding demo data...')

  // Create demo user
  const demoEmail = 'demo@example.com'
  const demoPassword = await bcrypt.hash('Demo@123', 10)

  let user = await prisma.user.findUnique({ where: { email: demoEmail } })

  if (!user) {
    user = await prisma.user.create({
      data: {
        name: 'Demo User',
        email: demoEmail,
        password: demoPassword,
        provider: 'LOCAL',
        currency: 'INR'
      }
    })
    console.log(`Created demo user: ${demoEmail}`)
  } else {
    console.log(`Demo user already exists: ${demoEmail}`)
  }

  // Delete existing demo data (optional - for fresh seed)
  await prisma.recurringExpense.deleteMany({ where: { userId: user.id } })
  await prisma.budget.deleteMany({ where: { userId: user.id } })
  await prisma.transaction.deleteMany({ where: { userId: user.id } })
  await prisma.category.deleteMany({ where: { userId: user.id } })

  // Create categories
  const categories = [
    { name: 'Salary', type: 'INCOME' },
    { name: 'Freelance', type: 'INCOME' },
    { name: 'Dividend', type: 'INCOME' },
    { name: 'Rental Income', type: 'INCOME' },
    { name: 'Bonus', type: 'INCOME' },
    { name: 'Refund', type: 'INCOME' },
    { name: 'Interest', type: 'INCOME' },
    { name: 'Food & Dining', type: 'EXPENSE' },
    { name: 'Transportation', type: 'EXPENSE' },
    { name: 'Utilities', type: 'EXPENSE' },
    { name: 'Entertainment', type: 'EXPENSE' },
    { name: 'Healthcare', type: 'EXPENSE' },
    { name: 'Shopping', type: 'EXPENSE' },
    { name: 'Rent', type: 'EXPENSE' },
    { name: 'Subscriptions', type: 'EXPENSE' },
    { name: 'Insurance', type: 'EXPENSE' },
    { name: 'Education', type: 'EXPENSE' },
    { name: 'Clothing', type: 'EXPENSE' },
    { name: 'Groceries', type: 'EXPENSE' },
    { name: 'Phone Bill', type: 'EXPENSE' },
    { name: 'Internet', type: 'EXPENSE' },
    { name: 'Gym', type: 'EXPENSE' }
  ]

  const createdCategories = {}
  for (const cat of categories) {
    const created = await prisma.category.create({
      data: { ...cat, userId: user.id }
    })
    createdCategories[cat.name] = created.id
    console.log(`Created category: ${cat.name}`)
  }

  // Create sample transactions (last 30 days)
  const now = new Date()
  const transactions = [
    {
      amount: 50000,
      description: 'Monthly Salary',
      type: 'INCOME',
      categoryId: createdCategories['Salary'],
      date: new Date(now.getFullYear(), now.getMonth(), 1),
      currency: 'INR'
    },
    {
      amount: 500,
      description: 'Lunch at restaurant',
      type: 'EXPENSE',
      categoryId: createdCategories['Food & Dining'],
      date: new Date(now.getFullYear(), now.getMonth(), 5),
      currency: 'INR'
    },
    {
      amount: 2000,
      description: 'Monthly groceries',
      type: 'EXPENSE',
      categoryId: createdCategories['Food & Dining'],
      date: new Date(now.getFullYear(), now.getMonth(), 10),
      currency: 'INR'
    },
    {
      amount: 100,
      description: 'Uber ride',
      type: 'EXPENSE',
      categoryId: createdCategories['Transportation'],
      date: new Date(now.getFullYear(), now.getMonth(), 12),
      currency: 'INR'
    },
    {
      amount: 15000,
      description: 'Electricity & Water',
      type: 'EXPENSE',
      categoryId: createdCategories['Utilities'],
      date: new Date(now.getFullYear(), now.getMonth(), 15),
      currency: 'INR'
    },
    {
      amount: 500,
      description: 'Movie & Dinner',
      type: 'EXPENSE',
      categoryId: createdCategories['Entertainment'],
      date: new Date(now.getFullYear(), now.getMonth(), 18),
      currency: 'INR'
    },
    {
      amount: 1500,
      description: 'Medical consultation',
      type: 'EXPENSE',
      categoryId: createdCategories['Healthcare'],
      date: new Date(now.getFullYear(), now.getMonth(), 20),
      currency: 'INR'
    },
    {
      amount: 5000,
      description: 'Freelance project',
      type: 'INCOME',
      categoryId: createdCategories['Freelance'],
      date: new Date(now.getFullYear(), now.getMonth(), 22),
      currency: 'INR'
    }
  ]

  for (const tx of transactions) {
    await prisma.transaction.create({
      data: { ...tx, userId: user.id, amount: String(tx.amount) }
    })
  }
  console.log(`Created ${transactions.length} sample transactions`)

  // Create sample budgets
  const budgets = [
    { categoryId: createdCategories['Food & Dining'], month: now.getMonth() + 1, year: now.getFullYear(), limit: 5000 },
    { categoryId: createdCategories['Transportation'], month: now.getMonth() + 1, year: now.getFullYear(), limit: 2000 },
    { categoryId: createdCategories['Entertainment'], month: now.getMonth() + 1, year: now.getFullYear(), limit: 2000 }
  ]

  for (const budget of budgets) {
    await prisma.budget.create({
      data: { ...budget, userId: user.id, limit: String(budget.limit) }
    })
  }
  console.log(`Created ${budgets.length} sample budgets`)

  // Create sample recurring expenses
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1)
  const recurringExpenses = [
    {
      name: 'Netflix Subscription',
      amount: 199,
      currency: 'INR',
      frequency: 'MONTHLY',
      categoryId: createdCategories['Subscriptions'],
      nextDueDate: nextMonth
    },
    {
      name: 'Gym Membership',
      amount: 1000,
      currency: 'INR',
      frequency: 'MONTHLY',
      categoryId: createdCategories['Healthcare'],
      nextDueDate: new Date(nextMonth.getFullYear(), nextMonth.getMonth(), 5)
    },
    {
      name: 'Daily Milk Delivery',
      amount: 50,
      currency: 'INR',
      frequency: 'DAILY',
      categoryId: createdCategories['Food & Dining'],
      nextDueDate: new Date()
    }
  ]

  for (const exp of recurringExpenses) {
    await prisma.recurringExpense.create({
      data: { ...exp, userId: user.id, amount: String(exp.amount) }
    })
  }
  console.log(`Created ${recurringExpenses.length} sample recurring expenses`)

  console.log('\n✅ Seed completed!')
  console.log(`\n📋 Demo Profile Credentials:`)
  console.log(`   Email: ${demoEmail}`)
  console.log(`   Password: Demo@123`)
  console.log(`   User ID: ${user.id}`)
}

main()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
