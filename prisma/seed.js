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

  // Create sample transactions for 12 months with realistic patterns
  const now = new Date()
  const transactions = []

  const descriptions = {
    'Food & Dining': ['Lunch at restaurant', 'Coffee & snacks', 'Dinner with friends', 'Ice cream', 'Café', 'Fast food', 'Pizza night', 'Breakfast at diner'],
    'Transportation': ['Uber ride', 'Auto fare', 'Cab', 'Bus pass', 'Petrol', 'Parking fee', 'Train fare', 'Bike maintenance'],
    'Utilities': ['Electricity bill', 'Water bill', 'Gas bill', 'Electricity & Water', 'Monthly utilities', 'Broadband bill'],
    'Entertainment': ['Movie ticket', 'Movie & Dinner', 'Concert', 'Gaming', 'Streaming subscription', 'Party', 'Sports event', 'Board game night'],
    'Healthcare': ['Medical consultation', 'Pharmacy', 'Doctor visit', 'Medicines', 'Health checkup', 'Dental cleaning', 'Hospital visit'],
    'Shopping': ['Clothes shopping', 'Shoes', 'Accessories', 'Home decor', 'Books', 'Electronics', 'Mobile case'],
    'Subscriptions': ['Netflix Subscription', 'Spotify Premium', 'Amazon Prime', 'Apple Music', 'Cloud storage', 'Magazine subscription'],
    'Insurance': ['Health insurance', 'Car insurance', 'Home insurance', 'Travel insurance'],
    'Education': ['Online course', 'Books & materials', 'Tuition', 'Certification exam', 'Workshop fee'],
    'Clothing': ['T-shirt', 'Jeans', 'Jacket', 'Shoes', 'Winter wear', 'Formal wear'],
    'Rent': ['Monthly rent', 'Apartment rent'],
    'Groceries': ['Weekly groceries', 'Vegetables & fruits', 'Dairy products', 'Pantry staples', 'Spices'],
    'Phone Bill': ['Mobile bill', 'Phone recharge'],
    'Internet': ['Internet plan', 'WiFi setup'],
    'Gym': ['Gym membership', 'Fitness class', 'Yoga session'],
    'Salary': ['Monthly Salary', 'Salary deposit'],
    'Freelance': ['Freelance project', 'Client payment', 'Side gig income'],
    'Bonus': ['Performance bonus', 'Year-end bonus'],
    'Refund': ['Order refund', 'Return refund']
  }

  const amounts = {
    'Food & Dining': [150, 300, 500, 250, 400, 200, 350],
    'Transportation': [50, 100, 200, 75, 150],
    'Utilities': [15000, 12000, 18000],
    'Entertainment': [300, 500, 1000, 200],
    'Healthcare': [500, 1500, 2000, 300],
    'Shopping': [1000, 2000, 5000, 3000],
    'Subscriptions': [199, 299, 99],
    'Insurance': [5000, 8000, 10000],
    'Education': [2000, 5000, 1000],
    'Clothing': [1000, 1500, 2000],
    'Rent': [25000, 30000],
    'Groceries': [2000, 3000, 2500],
    'Phone Bill': [500, 800, 1000],
    'Internet': [800, 1200, 999],
    'Gym': [500, 1000, 800],
    'Salary': [50000, 60000, 55000],
    'Freelance': [5000, 10000, 8000],
    'Bonus': [25000, 35000],
    'Refund': [500, 1000, 2000]
  }

  // Generate transactions for last 12 months
  for (let monthOffset = 11; monthOffset >= 0; monthOffset--) {
    const month = new Date(now.getFullYear(), now.getMonth() - monthOffset, 1)
    const monthYear = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`

    // Monthly salary (1st)
    transactions.push({
      amount: 55000,
      description: 'Monthly Salary',
      type: 'INCOME',
      categoryId: createdCategories['Salary'],
      date: new Date(month.getFullYear(), month.getMonth(), 1),
      currency: 'INR'
    })

    // Rent (5th)
    transactions.push({
      amount: 25000,
      description: 'Monthly rent',
      type: 'EXPENSE',
      categoryId: createdCategories['Rent'],
      date: new Date(month.getFullYear(), month.getMonth(), 5),
      currency: 'INR'
    })

    // Utilities (10th)
    transactions.push({
      amount: [12000, 15000, 18000][Math.floor(Math.random() * 3)],
      description: 'Electricity & Water',
      type: 'EXPENSE',
      categoryId: createdCategories['Utilities'],
      date: new Date(month.getFullYear(), month.getMonth(), 10),
      currency: 'INR'
    })

    // Phone & Internet
    transactions.push({
      amount: 1000,
      description: 'Mobile bill & Internet',
      type: 'EXPENSE',
      categoryId: createdCategories['Phone Bill'],
      date: new Date(month.getFullYear(), month.getMonth(), 8),
      currency: 'INR'
    })

    // Random daily expenses (food, transport, etc)
    const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
    for (let day = 2; day < daysInMonth; day += Math.random() > 0.4 ? 1 : 2) {
      const dayNum = Math.floor(day)
      if (dayNum > 10 && dayNum < daysInMonth - 5) {
        const expenseCategories = ['Food & Dining', 'Transportation', 'Entertainment', 'Shopping', 'Healthcare', 'Gym', 'Groceries']
        const category = expenseCategories[Math.floor(Math.random() * expenseCategories.length)]
        const categoryDescriptions = descriptions[category]
        const categoryAmounts = amounts[category]

        transactions.push({
          amount: categoryAmounts[Math.floor(Math.random() * categoryAmounts.length)],
          description: categoryDescriptions[Math.floor(Math.random() * categoryDescriptions.length)],
          type: 'EXPENSE',
          categoryId: createdCategories[category],
          date: new Date(month.getFullYear(), month.getMonth(), dayNum),
          currency: 'INR'
        })
      }
    }

    // Occasional freelance income (2-3 times per month)
    if (Math.random() > 0.5) {
      transactions.push({
        amount: [5000, 8000, 10000][Math.floor(Math.random() * 3)],
        description: 'Freelance project',
        type: 'INCOME',
        categoryId: createdCategories['Freelance'],
        date: new Date(month.getFullYear(), month.getMonth(), 15 + Math.floor(Math.random() * 10)),
        currency: 'INR'
      })
    }

    // Quarterly bonus (every 3 months)
    if (monthOffset % 3 === 0 && monthOffset > 0) {
      transactions.push({
        amount: 30000,
        description: 'Performance bonus',
        type: 'INCOME',
        categoryId: createdCategories['Bonus'],
        date: new Date(month.getFullYear(), month.getMonth(), 20),
        currency: 'INR'
      })
    }
  }

  for (const tx of transactions) {
    await prisma.transaction.create({
      data: { ...tx, userId: user.id, amount: String(tx.amount) }
    })
  }
  console.log(`Created ${transactions.length} sample transactions across 12 months`)

  // Create sample budgets for last 6 months
  let budgetCount = 0
  for (let monthOffset = 5; monthOffset >= 0; monthOffset--) {
    const month = new Date(now.getFullYear(), now.getMonth() - monthOffset, 1)
    const budgets = [
      { categoryId: createdCategories['Food & Dining'], month: month.getMonth() + 1, year: month.getFullYear(), limit: 6000 },
      { categoryId: createdCategories['Transportation'], month: month.getMonth() + 1, year: month.getFullYear(), limit: 3000 },
      { categoryId: createdCategories['Entertainment'], month: month.getMonth() + 1, year: month.getFullYear(), limit: 3000 },
      { categoryId: createdCategories['Shopping'], month: month.getMonth() + 1, year: month.getFullYear(), limit: 8000 },
      { categoryId: null, month: month.getMonth() + 1, year: month.getFullYear(), limit: 100000 } // Overall budget
    ]

    for (const budget of budgets) {
      await prisma.budget.create({
        data: { ...budget, userId: user.id, limit: String(budget.limit) }
      })
      budgetCount++
    }
  }
  console.log(`Created ${budgetCount} sample budgets across 6 months`)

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
