const express = require('express')
const path = require('path')
require('dotenv').config()

// Import passport config (must be before routes that use it)
const passport = require('./config/passport')

const authRoutes = require('./routes/authRoutes')
const categoryRoutes = require('./routes/categoryRoutes')
const transactionRoutes = require('./routes/transactionRoutes')
const dashboardRoutes = require('./routes/dashboardRoutes')
const budgetRoutes = require('./routes/budgetRoutes')
const profileRoutes = require('./routes/profileRoutes')
const investmentRoutes = require('./routes/investmentRoutes')
const reportRoutes = require('./routes/reportRoutes')
const recurringExpenseRoutes = require('./routes/recurringExpenseRoutes')
const aiRoutes = require('./routes/aiRoutes')

const app = express()

// Body parsers
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Initialize passport (must be before any route that uses passport.authenticate)
app.use(passport.initialize())

// Serve uploaded receipts as static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

// Serve frontend static files
app.use(express.static(path.join(__dirname, 'public')))

// API routes
app.use('/api/auth', authRoutes)
app.use('/api/categories', categoryRoutes)
app.use('/api/transactions', transactionRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/budgets', budgetRoutes)
app.use('/api/profile', profileRoutes)
app.use('/api/investments', investmentRoutes)
app.use('/api/reports', reportRoutes)
app.use('/api/recurring-expenses', recurringExpenseRoutes)
app.use('/api/ai', aiRoutes)

// Fallback: serve index.html for any non-API route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'))
})

module.exports = app