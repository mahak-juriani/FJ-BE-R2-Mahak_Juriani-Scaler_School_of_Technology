# 🚀 Complete Finance Tracker Architecture Guide
## A Beginner's Deep Dive into the Entire System

This guide will walk you through **EVERYTHING** — how each piece works, how they connect, and what each technology does.

---

## Table of Contents
1. [What is This App?](#what-is-this-app)
2. [Technology Stack Explained](#technology-stack-explained)
3. [Database Architecture](#database-architecture)
4. [Backend Architecture](#backend-architecture)
5. [Frontend Architecture](#frontend-architecture)
6. [Authentication Flow](#authentication-flow)
7. [Data Flow Examples](#data-flow-examples)
8. [API Endpoints with Code](#api-endpoints-with-code)
9. [Services & Business Logic](#services--business-logic)
10. [How Everything Connects](#how-everything-connects)

---

# 1. What is This App?

**Finance Tracker** is a full-stack web application that helps users manage their personal finances. Think of it like an intelligent spreadsheet that:

- 📊 Tracks your income and expenses
- 🤖 Uses AI to automatically categorize transactions
- 💡 Gives smart budget recommendations
- 📈 Shows detailed financial analytics
- 📧 Sends email alerts when you overspend

**User Journey:**
```
User Registers/Logins
    ↓
Adds Transactions (income/expenses)
    ↓
AI automatically categorizes them
    ↓
System tracks budget limits
    ↓
Shows dashboard with analytics
    ↓
Sends email alerts if over budget
```

---

# 2. Technology Stack Explained

### What is Node.js?
**Node.js** = JavaScript runtime that runs on the SERVER (not in browser)

Normally, JavaScript only runs in browsers. Node.js lets you run JavaScript on servers. Think of it like installing Windows on a new computer.

```javascript
// This code runs on SERVER (Node.js), not in browser
const fs = require('fs')  // Access files
const http = require('http')  // Create web server
console.log('This runs on server!')
```

### What is Express.js?
**Express.js** = A framework that makes building web servers easy

Without Express, building a web server is painful. Express gives you tools to:
- Define routes (URLs like `/api/transactions`)
- Handle requests and responses
- Add middleware (plugins that process requests)

```javascript
// Without Express (painful):
const http = require('http')
const server = http.createServer((req, res) => {
  if (req.url === '/api/transactions') {
    res.write('List transactions')
  }
  res.end()
})

// With Express (easy):
const express = require('express')
const app = express()
app.get('/api/transactions', (req, res) => {
  res.json({ transactions: [...] })
})
```

### What is PostgreSQL?
**PostgreSQL** = A database (like a super-powerful Excel spreadsheet)

- Stores all data (users, transactions, budgets, etc.)
- Allows complex queries
- Ensures data integrity (no corrupted data)
- Used for financial data (critical reliability)

**Why PostgreSQL for finance?**
- Uses `DECIMAL` type for exact money calculations (no rounding errors)
- JavaScript alone: `0.1 + 0.2 = 0.30000000000000004` ❌ (dangerous!)
- PostgreSQL: `0.1 + 0.2 = 0.30` ✅ (exact!)

### What is Prisma?
**Prisma** = ORM (Object-Relational Mapper) — bridges JavaScript and database

Instead of writing SQL queries, you write JavaScript:

```javascript
// WITHOUT Prisma (raw SQL):
const query = `
  SELECT * FROM users 
  WHERE id = $1 AND email = $2
`
const result = await db.query(query, [userId, email])

// WITH Prisma (much easier):
const user = await prisma.user.findUnique({
  where: { id: userId, email: email }
})
```

**Prisma also:**
- Automatically generates types
- Handles database migrations
- Prevents SQL injection attacks
- Manages connections to database

### What is JWT (JSON Web Tokens)?
**JWT** = A secure way to authenticate users (like a special ID card)

**Flow:**
1. User logs in with email/password
2. Server creates a JWT token
3. Browser stores this token
4. Every request includes this token
5. Server verifies token = secure!

```javascript
// Server creates JWT after login:
const token = jwt.sign(
  { id: user.id },  // What info to encode
  process.env.JWT_SECRET,  // Secret key (only server knows)
  { expiresIn: '7d' }  // Token dies after 7 days
)
// Result: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

// Browser stores this:
localStorage.setItem('token', token)

// Browser sends this with every request:
fetch('/api/transactions', {
  headers: { 'Authorization': `Bearer ${token}` }
})

// Server verifies token:
const decoded = jwt.verify(token, process.env.JWT_SECRET)
// If valid: decoded.id = user id
// If invalid: throw error
```

### What is bcrypt?
**bcrypt** = A password encryption library

Never store passwords as plain text! Use bcrypt:

```javascript
// Registering a user:
const plainPassword = 'user@123'
const hashed = await bcrypt.hash(plainPassword, 10)
// Result: $2b$10$N9qo8uLOickgx2ZMRZoMye... (random gibberish!)
// Store this in database

// User tries to login:
const enteredPassword = 'user@123'
const match = await bcrypt.compare(enteredPassword, hashed)
// bcrypt figures out if it matches!
// Even if database is hacked, passwords are unreadable
```

### What is Groq?
**Groq** = AI API that provides a language model

- Allows you to use AI (like ChatGPT)
- Much faster and cheaper than OpenAI
- Uses LLaMA 3.3 70B model
- Powers automatic categorization, budget recommendations, insights

```javascript
// Using Groq to categorize an expense:
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })
const response = await groq.chat.completions.create({
  model: 'llama-3.3-70b-versatile',
  messages: [
    {
      role: 'user',
      content: 'I bought coffee at Starbucks. Which category? Options: Food & Dining, Entertainment, Shopping'
    }
  ]
})
// Result: "Food & Dining"
```

### What is SendGrid?
**SendGrid** = Email service

Sends transactional emails (budget alerts, confirmations, etc.)

```javascript
// Sending budget alert email:
await sgMail.send({
  to: user.email,
  from: 'noreply@finance-tracker.com',
  subject: '⚠️ You exceeded your budget!',
  html: '<h1>Budget Alert</h1>...'
})
```

### What is Multer?
**Multer** = File upload handler

Lets users upload receipt images for transactions

```javascript
const upload = multer({ dest: 'uploads/' })

app.post('/api/transactions/with-receipt',
  upload.single('receipt'),  // Expects file named 'receipt'
  (req, res) => {
    // req.file = { filename, path, mimetype, ... }
    // Save file path to database
  }
)
```

### What is Passport.js?
**Passport.js** = Authentication middleware

Handles OAuth (Google login) automatically:

```javascript
const GoogleStrategy = require('passport-google-oauth20').Strategy

passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: '/api/auth/google/callback'
}, (accessToken, refreshToken, profile, done) => {
  // User authenticated via Google!
  // Find or create user in database
  done(null, user)
}))
```

---

# 3. Database Architecture

## The Prisma Schema

The **schema.prisma** file defines your database structure. Think of it as a blueprint:

```prisma
model User {
  id           String   @id @default(uuid())
  name         String
  email        String   @unique
  password     String?  // Optional (null for Google OAuth)
  googleId     String?  @unique
  provider     String   @default("LOCAL")
  currency     String   @default("INR")
  createdAt    DateTime @default(now())
  
  // Relations (connections to other tables)
  transactions      Transaction[]
  categories        Category[]
  budgets           Budget[]
  investments       Investment[]
  recurringExpenses RecurringExpense[]
}
```

### How Relations Work

When you define:
```prisma
model User {
  id    String @id
  transactions Transaction[]  // One User → Many Transactions
}

model Transaction {
  id     String @id
  userId String
  user   User @relation(fields: [userId], references: [id])
}
```

**What this means:**
- One user can have many transactions
- Each transaction belongs to exactly one user
- `fields: [userId]` = which field stores the user reference
- `references: [id]` = points to User.id

**In Prisma code:**
```javascript
// Get user with all their transactions:
const user = await prisma.user.findUnique({
  where: { id: userId },
  include: { transactions: true }
})
// Result:
// {
//   id: '123',
//   name: 'Mahak',
//   transactions: [
//     { id: 'tx1', amount: 500, ... },
//     { id: 'tx2', amount: 200, ... }
//   ]
// }
```

## Database Models Explained

### User Model
```prisma
model User {
  id           String   @id @default(uuid())
  name         String
  email        String   @unique              // No two users same email
  password     String?                        // NULL if Google login
  googleId     String?                        // Google account ID
  provider     String   @default("LOCAL")     // "LOCAL" or "GOOGLE"
  currency     String   @default("INR")       // User's currency
  createdAt    DateTime @default(now())
  
  transactions      Transaction[]
  categories        Category[]
  budgets           Budget[]
  investments       Investment[]
  recurringExpenses RecurringExpense[]
}
```

**Why these fields?**
- `@id @default(uuid())` = Auto-generated unique ID (like a license plate)
- `@unique` = No duplicate emails
- `password?` = Optional (users logging via Google don't need password)
- `provider` = Track login method for analytics

### Transaction Model
```prisma
model Transaction {
  id          String          @id @default(uuid())
  amount      Decimal         @db.Decimal(12, 2)   // 12 digits, 2 decimals
  description String?                               // "Bought groceries"
  date        DateTime                              // When transaction happened
  currency    String          @default("INR")
  type        TransactionType                       // INCOME or EXPENSE
  receiptUrl  String?                               // File path to receipt
  createdAt   DateTime        @default(now())
  
  userId     String
  categoryId String?
  
  user     User      @relation(fields: [userId], references: [id])
  category Category? @relation(fields: [categoryId], references: [id])
}
```

**Why `Decimal(12, 2)`?**
- First number (12) = total digits
- Second number (2) = decimals
- Range: ₹0.00 to ₹9,999,999.99
- Why not JavaScript number? `0.1 + 0.2 ≠ 0.3` in JavaScript!

**Why `categoryId?` (optional)?**
- Some transactions might not have a category
- Flexibility for different use cases

### Category Model
```prisma
model Category {
  id        String          @id @default(uuid())
  name      String                              // "Food & Dining"
  type      TransactionType                     // INCOME or EXPENSE
  userId    String                              // Which user owns this
  createdAt DateTime        @default(now())
  
  user              User                 @relation(fields: [userId], references: [id])
  transactions      Transaction[]
  budgets           Budget[]
  recurringExpenses RecurringExpense[]
}
```

**Purpose:**
- Users can create custom categories
- Default categories provided at registration
- Each category is private to one user

**Default Categories Created:**
```javascript
// INCOME categories:
'Salary', 'Freelance', 'Dividend', 'Rental Income', 'Bonus', 'Refund', 'Interest'

// EXPENSE categories:
'Food & Dining', 'Transportation', 'Utilities', 'Entertainment', 'Healthcare',
'Shopping', 'Rent', 'Subscriptions', 'Insurance', 'Education',
'Clothing', 'Groceries', 'Phone Bill', 'Internet', 'Gym'
```

### Budget Model
```prisma
model Budget {
  id        String   @id @default(uuid())
  limit     Decimal  @db.Decimal(12, 2)       // Budget limit in rupees
  month     Int                                 // 1-12
  year      Int                                 // 2024
  createdAt DateTime @default(now())
  lastAlertAcknowledgedAt DateTime?            // For monthly re-alerts
  
  userId     String
  categoryId String?                            // NULL = overall budget
  
  user     User      @relation(fields: [userId], references: [id])
  category Category? @relation(fields: [categoryId], references: [id])
  
  @@unique([userId, categoryId, month, year])  // One budget per user/category/month
}
```

**How it works:**
```javascript
// Budget with categoryId = limit for that category
// Budget with categoryId = NULL = overall limit for all spending

// Example:
// Budget 1: userId: '123', categoryId: 'cat-food', month: 1, year: 2025, limit: 5000
// → "Can spend max ₹5000 on Food in January 2025"

// Budget 2: userId: '123', categoryId: null, month: 1, year: 2025, limit: 30000
// → "Can spend max ₹30000 total in January 2025"
```

### RecurringExpense Model
```prisma
model RecurringExpense {
  id        String                @id @default(uuid())
  name      String                                  // "Netflix subscription"
  amount    Decimal               @db.Decimal(12, 2)
  currency  String                @default("INR")
  type      TransactionType       @default(EXPENSE)
  frequency RecurrenceFrequency                   // DAILY/WEEKLY/MONTHLY/YEARLY
  isActive  Boolean               @default(true)
  createdAt DateTime              @default(now())
  nextDueDate DateTime                            // Next payment date
  
  userId     String
  categoryId String?
  
  user     User      @relation(fields: [userId], references: [id])
  category Category? @relation(fields: [categoryId], references: [id])
}

enum RecurrenceFrequency {
  DAILY
  WEEKLY
  MONTHLY
  YEARLY
}
```

**Examples:**
```javascript
// Monthly subscription:
{
  name: 'Netflix',
  amount: 499,
  frequency: 'MONTHLY',
  nextDueDate: '2025-02-15'
}

// Yearly insurance:
{
  name: 'Car Insurance',
  amount: 50000,
  frequency: 'YEARLY',
  nextDueDate: '2026-01-15'
}
```

### Investment Model
```prisma
model Investment {
  id        String   @id @default(uuid())
  name      String                          // "Apple Stock"
  amount    Decimal  @db.Decimal(12, 2)
  date      DateTime                        // Purchase date
  createdAt DateTime @default(now())
  
  userId String
  user   User   @relation(fields: [userId], references: [id])
}
```

---

# 4. Backend Architecture

## How the Backend is Organized

```
src/
├── server.js              ← Starts the application
├── app.js                 ← Configures Express
├── config/
│   ├── passport.js        ← Google OAuth setup
│   └── database.js        ← Database config
├── middleware/
│   └── authMiddleware.js  ← JWT verification
├── routes/                ← URL endpoints
│   ├── authRoutes.js
│   ├── transactionRoutes.js
│   └── ... (other routes)
├── controllers/           ← Business logic
│   ├── authController.js
│   ├── transactionController.js
│   └── ... (other controllers)
├── services/              ← Reusable utilities
│   ├── groqService.js     ← AI operations
│   ├── budgetService.js   ← Budget calculations
│   └── emailService.js    ← Email operations
├── prisma/
│   └── client.js          ← Database connection
└── public/                ← Frontend files
    ├── index.html
    ├── dashboard.html
    └── app.js
```

## MVC Pattern Explained

This app follows **MVC (Model-View-Controller)** architecture:

```
REQUEST from browser
    ↓
ROUTER matches URL and calls appropriate CONTROLLER
    ↓
CONTROLLER processes request, calls SERVICES
    ↓
SERVICES do actual work (query database, call Groq AI, send emails)
    ↓
CONTROLLER returns response to browser
    ↓
RESPONSE displayed in browser
```

### Example: Creating a Transaction

**1. ROUTE (transactionRoutes.js)** - Defines the URL endpoint:
```javascript
const router = require('express').Router()
const auth = require('../middleware/authMiddleware')
const controller = require('../controllers/transactionController')

router.post('/', auth, controller.create)
// When browser POST /api/transactions with auth token
// → Call transactionController.create()
```

**2. MIDDLEWARE (authMiddleware.js)** - Verifies user is logged in:
```javascript
module.exports = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1]
    // Extract token from: "Bearer eyJhbGciOi..."
    
    if (!token) {
      return res.status(401).json({ message: "Unauthorized" })
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    // Verify token is valid
    
    req.user = decoded  // Now controller knows who user is!
    next()  // Continue to controller
  } catch {
    return res.status(401).json({ message: "Invalid token" })
  }
}
```

**3. CONTROLLER (transactionController.js)** - Handles the business logic:
```javascript
exports.create = async (req, res) => {
  try {
    const { amount, description, date, type, currency, categoryId } = req.body
    // Extract data from request
    
    // Validate input
    if (!amount || !type || !date) {
      return res.status(400).json({ message: 'Missing fields' })
    }
    
    // Create transaction using Prisma
    const tx = await prisma.transaction.create({
      data: {
        amount: parseFloat(amount).toFixed(2),
        description: description || null,
        date: new Date(date),
        type,
        currency: currency || 'INR',
        categoryId: categoryId || null,
        userId: req.user.id  // From middleware!
      },
      include: { category: true }
    })
    
    // Check budgets (non-blocking)
    if (type === 'EXPENSE') {
      checkBudget(req.user.id, categoryId).catch(err => 
        console.error('Budget check failed:', err)
      )
    }
    
    // Return response
    res.status(201).json(tx)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}
```

**4. SERVICE (budgetService.js)** - Does the actual calculations:
```javascript
exports.checkBudget = async (userId, categoryId) => {
  if (!categoryId) return
  
  try {
    const now = new Date()
    const month = now.getMonth() + 1
    const year = now.getFullYear()
    
    // Find user's budget for this category
    const budget = await prisma.budget.findFirst({
      where: { userId, categoryId, month, year },
      include: { category: true }
    })
    
    if (!budget) return  // No budget set
    
    // Calculate total spending this month
    const startOfMonth = new Date(year, month - 1, 1)
    const endOfMonth = new Date(year, month, 1)
    
    const transactions = await prisma.transaction.findMany({
      where: {
        userId,
        categoryId,
        type: 'EXPENSE',
        date: { gte: startOfMonth, lt: endOfMonth }
      }
    })
    
    const spent = transactions.reduce((sum, t) => sum + Number(t.amount), 0)
    const limit = Number(budget.limit)
    
    // If over budget, send email
    if (spent > limit) {
      await emailService.send(
        user.email,
        `🚨 Budget Exceeded: ${budget.category.name}`,
        'You have exceeded your budget...'
      )
    }
  } catch (err) {
    console.error('Budget check error:', err)
  }
}
```

---

# 5. Frontend Architecture

## How the Frontend Works

The frontend is **simple vanilla JavaScript** (no React, Vue, etc.):

```
User opens index.html in browser
    ↓
JavaScript (app.js) runs
    ↓
User submits login form
    ↓
JavaScript makes fetch() request to /api/auth/login
    ↓
Gets JWT token back
    ↓
Stores token in localStorage
    ↓
Redirects to dashboard.html
    ↓
Dashboard JavaScript fetches /api/dashboard with token
    ↓
Displays data on page
```

## Frontend Authentication Flow

### index.html (Login Page)
```html
<form id="form-login" onsubmit="handleLogin(event)">
  <input id="login-email" type="email" placeholder="you@example.com" />
  <input id="login-password" type="password" placeholder="••••••••" />
  <button type="submit">Login</button>
</form>

<script src="app.js"></script>
```

### app.js (Login Logic)
```javascript
// Check if already logged in
if (localStorage.getItem('token')) {
  window.location.href = '/dashboard.html'  // Skip login
}

async function handleLogin(e) {
  e.preventDefault()
  
  const email = document.getElementById('login-email').value.trim()
  const password = document.getElementById('login-password').value
  
  // Send login request to backend
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  })
  
  const data = await res.json()
  
  if (data.token) {
    // Store token in browser
    localStorage.setItem('token', data.token)
    
    // Go to dashboard
    window.location.href = '/dashboard.html'
  } else {
    // Show error
    showError(data.message || 'Login failed')
  }
}
```

### Sending Token with Every Request
```javascript
// When dashboard.html loads, get token from localStorage
const token = localStorage.getItem('token')

// Use token in all API calls
async function fetchTransactions() {
  const res = await fetch('/api/transactions', {
    headers: {
      'Authorization': `Bearer ${token}`  // ← Token goes here!
    }
  })
  
  const transactions = await res.json()
  // Display on page
  renderTransactions(transactions)
}
```

---

# 6. Authentication Flow

## Complete Authentication Journey

### 1. User Registers

**Frontend (index.html):**
```html
<form id="form-register" onsubmit="handleRegister(event)">
  <input id="reg-name" type="text" placeholder="Mahak Juriani" />
  <input id="reg-email" type="email" placeholder="you@example.com" />
  <input id="reg-password" type="password" placeholder="Min. 6 characters" />
  <button type="submit">Create Account</button>
</form>
```

**Frontend (app.js):**
```javascript
async function handleRegister(e) {
  e.preventDefault()
  
  const name = document.getElementById('reg-name').value.trim()
  const email = document.getElementById('reg-email').value.trim()
  const password = document.getElementById('reg-password').value
  
  // Send registration request
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password })
  })
  
  const data = await res.json()
  
  if (res.ok) {
    showSuccess('Account created! You can now log in.')
    // Clear form
    document.getElementById('form-register').reset()
    // Switch to login tab
    setTimeout(() => showTab('login'), 1500)
  } else {
    showError(data.message || 'Registration failed')
  }
}
```

**Backend (authController.js):**
```javascript
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body
    
    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Missing fields" })
    }
    
    // Check if user already exists
    const existing = await prisma.user.findUnique({
      where: { email }
    })
    
    if (existing) {
      return res.status(400).json({ message: "Email already registered" })
    }
    
    // Hash password with bcrypt (CRITICAL!)
    const hashed = await bcrypt.hash(password, 10)
    // 10 = salt rounds (higher = more secure but slower)
    // Result: $2b$10$N9qo8uLOickgx2ZMRZoMye...
    
    // Create user in database
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashed  // Store hashed password, NOT plain text!
      }
    })
    
    // Create default categories for this user
    const defaultCategories = [
      { name: 'Salary', type: 'INCOME' },
      { name: 'Food & Dining', type: 'EXPENSE' },
      // ... 20+ more categories
    ]
    
    await Promise.all(
      defaultCategories.map(cat =>
        prisma.category.create({
          data: { ...cat, userId: user.id }
        })
      )
    )
    
    // Return success
    res.status(201).json({
      message: "Registered",
      id: user.id
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}
```

### 2. User Logs In

**Flow:**
```
Browser sends email + password
    ↓
Server finds user by email
    ↓
Server compares password with stored hash
    ↓
If match: create JWT token
    ↓
Send token to browser
    ↓
Browser stores in localStorage
    ↓
Browser can now access protected routes
```

**Backend (authController.js):**
```javascript
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body
    
    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email }
    })
    
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" })
    }
    
    // Compare entered password with stored hash
    const match = await bcrypt.compare(password, user.password)
    // bcrypt figures out if plaintext password matches the hash!
    
    if (!match) {
      return res.status(401).json({ message: "Invalid credentials" })
    }
    
    // Password matches! Create JWT token
    const token = jwt.sign(
      { id: user.id },  // Data to encode in token
      process.env.JWT_SECRET,  // Secret key (only server knows)
      { expiresIn: "7d" }  // Token expires in 7 days
    )
    
    // Send token to client
    res.json({ token })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}
```

**Frontend stores token:**
```javascript
// After successful login
localStorage.setItem('token', token)
// Token is now persistent in browser even after closing

// Check if logged in
if (localStorage.getItem('token')) {
  // User is logged in
}

// Logout
localStorage.removeItem('token')
// Token is deleted, user must login again
```

### 3. Accessing Protected Routes

**Every API request includes token:**
```javascript
const token = localStorage.getItem('token')

fetch('/api/transactions', {
  headers: {
    'Authorization': `Bearer ${token}`
    // Format: "Bearer " + token
    // Server extracts token from this header
  }
})
```

**Server verifies token (authMiddleware.js):**
```javascript
module.exports = (req, res, next) => {
  try {
    // Extract token from: "Bearer eyJhbGciOi..."
    const token = req.headers.authorization?.split(' ')[1]
    
    if (!token) {
      return res.status(401).json({ message: "Unauthorized" })
    }
    
    // Verify token is valid
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    // If token is valid, decoded = { id: '123', iat: ..., exp: ... }
    // If token is invalid or expired: throws error
    
    // Store user info in request object
    req.user = decoded
    // Now controller can access: req.user.id
    
    next()  // Continue to next middleware/controller
  } catch (err) {
    return res.status(401).json({ message: "Invalid token" })
  }
}
```

### 4. Google OAuth Flow

**Step 1: User clicks "Login with Google"**
```html
<a href="/api/auth/google" class="btn-google">
  Continue with Google
</a>
```

**Step 2: Server redirects to Google login**
```javascript
// authRoutes.js
router.get('/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
)
// Passport handles redirecting to Google OAuth consent screen
```

**Step 3: Google redirects back to app**
```javascript
// authRoutes.js
router.get('/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: '/?error=oauth' }),
  (req, res) => {
    // req.user is set by passport with Google profile info
    
    const token = jwt.sign(
      { id: req.user.id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    )
    
    // Redirect to dashboard with token in URL
    res.redirect(`/dashboard.html?token=${token}`)
  }
)
```

**Step 4: Dashboard extracts token from URL**
```javascript
// dashboard.js
const params = new URLSearchParams(window.location.search)
const token = params.get('token')

if (token) {
  localStorage.setItem('token', token)
  // Now user is logged in!
}
```

**Google Strategy (passport.js):**
```javascript
passport.use(
  new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: '/api/auth/google/callback'
  }, async (accessToken, refreshToken, profile, done) => {
    try {
      const email = profile.emails[0].value
      const googleId = profile.id
      
      // Try to find user by Google ID or email
      let user = await prisma.user.findFirst({
        where: {
          OR: [{ googleId }, { email }]
        }
      })
      
      if (!user) {
        // New user — create them
        user = await prisma.user.create({
          data: {
            name: profile.displayName,
            email,
            googleId,
            provider: 'GOOGLE'
            // No password for Google users!
          }
        })
        
        // Create default categories
        // ... (same as registration)
      } else if (!user.googleId) {
        // Existing user linking Google account
        user = await prisma.user.update({
          where: { id: user.id },
          data: { googleId, provider: 'GOOGLE' }
        })
      }
      
      done(null, user)
    } catch (err) {
      done(err)
    }
  })
)
```

---

# 7. Data Flow Examples

## Example 1: User Creates a Transaction

### Step 1: Frontend Sends Request
```javascript
// dashboard.js
const newTransaction = {
  amount: 500,
  description: 'Bought coffee at Starbucks',
  date: new Date().toISOString(),
  type: 'EXPENSE',
  categoryId: null  // Will be auto-filled by AI
}

const token = localStorage.getItem('token')

fetch('/api/transactions', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify(newTransaction)
})
.then(res => res.json())
.then(data => {
  console.log('Transaction created:', data)
  // Refresh transactions list on dashboard
  loadTransactions()
})
```

### Step 2: Backend Receives Request
```javascript
// transactionRoutes.js
router.post('/', auth, controller.create)

// auth = authMiddleware
// controller = transactionController

// So request goes: Route → Middleware (validate token) → Controller
```

### Step 3: Middleware Validates Token
```javascript
// authMiddleware.js
module.exports = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1]
  // Extracts token from: "Bearer eyJhbGciOi..."
  
  const decoded = jwt.verify(token, process.env.JWT_SECRET)
  // Validates token with server's secret
  
  req.user = { id: '123' }  // Now controller knows user ID!
  next()
}
```

### Step 4: Controller Creates Transaction
```javascript
// transactionController.js
exports.create = async (req, res) => {
  const { amount, description, date, type, categoryId } = req.body
  
  // Validate input
  if (!amount || !type || !date) {
    return res.status(400).json({ message: 'Missing required fields' })
  }
  
  // Create transaction in database
  const tx = await prisma.transaction.create({
    data: {
      amount: parseFloat(amount).toFixed(2),  // Convert to string for Prisma
      description,
      date: new Date(date),
      type,  // 'EXPENSE'
      currency: 'INR',
      categoryId,
      userId: req.user.id  // From middleware!
    },
    include: { category: true }
  })
  
  // Check budgets (non-blocking background operation)
  if (type === 'EXPENSE') {
    checkBudget(req.user.id, categoryId)  // Fire and forget
      .catch(err => console.error('Budget check failed:', err))
  }
  
  res.status(201).json(tx)
}
```

### Step 5: Service Checks Budgets
```javascript
// budgetService.js (runs in background)
async function checkBudget(userId, categoryId) {
  // Get current month/year
  const now = new Date()
  const month = now.getMonth() + 1  // 1-12
  const year = now.getFullYear()    // 2025
  
  // Find budget for this category
  const budget = await prisma.budget.findFirst({
    where: { userId, categoryId, month, year }
  })
  
  if (!budget) return  // No budget set, nothing to check
  
  // Calculate total spending this month
  const startOfMonth = new Date(year, month - 1, 1)
  const endOfMonth = new Date(year, month, 1)
  
  const transactions = await prisma.transaction.findMany({
    where: {
      userId,
      categoryId,
      type: 'EXPENSE',
      date: { gte: startOfMonth, lt: endOfMonth }
    }
  })
  
  const spent = transactions.reduce((sum, t) => sum + Number(t.amount), 0)
  const limit = Number(budget.limit)
  const percentage = (spent / limit) * 100
  
  // Send alert email if over budget
  if (spent > limit) {
    await emailService.send(
      user.email,
      `🚨 Budget Exceeded: ${categoryName}`,
      `You spent ₹${spent}, limit was ₹${limit}`
    )
  }
}
```

### Step 6: Frontend Updates Display
```javascript
// dashboard.js
async function loadTransactions() {
  const token = localStorage.getItem('token')
  
  const res = await fetch('/api/transactions', {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  
  const transactions = await res.json()
  
  // Clear old list
  const list = document.getElementById('transactions-list')
  list.innerHTML = ''
  
  // Display new transactions
  transactions.forEach(tx => {
    const html = `
      <div class="transaction">
        <span>${tx.description}</span>
        <span>₹${tx.amount}</span>
        <span>${tx.type}</span>
      </div>
    `
    list.innerHTML += html
  })
}
```

---

## Example 2: AI Categorizes Transaction

### The Problem
User enters: "Bought groceries at BigBasket"

We need to auto-fill `categoryId` with "Groceries"

### Solution: Use Groq AI

### Frontend Request
```javascript
async function getAICategory(description) {
  const token = localStorage.getItem('token')
  
  const res = await fetch('/api/ai/categorize-expense', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ description })
  })
  
  const data = await res.json()
  console.log('AI suggested category:', data.category.name)
  // Returns: { category: { id: 'cat-123', name: 'Groceries' } }
}
```

### Backend Controller
```javascript
// aiController.js
exports.categorizeExpense = async (req, res) => {
  try {
    const { description } = req.body
    
    if (!description) {
      return res.status(400).json({ message: 'Description required' })
    }
    
    // Get user's categories
    const categories = await prisma.category.findMany({
      where: { userId: req.user.id, type: 'EXPENSE' }
    })
    
    // Call Groq service to categorize
    const category = await groqService.categorizeExpense(
      description,
      categories
    )
    
    res.json({ category })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}
```

### Service: Call Groq API
```javascript
// groqService.js
async function categorizeExpense(description, availableCategories) {
  if (!groq) {
    throw new Error('GROQ_API_KEY not configured')
  }
  
  // Create list of category names
  const categoryList = availableCategories.map(c => c.name).join(', ')
  // "Salary, Food & Dining, Transportation, ..."
  
  // Call Groq's AI model
  const message = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    max_tokens: 256,
    messages: [
      {
        role: 'user',
        content: `You are a finance expert. Given a transaction description, 
predict the most appropriate category.

Available categories: ${categoryList}

Transaction description: "${description}"

Respond with ONLY the category name. No other text.`
      }
    ]
  })
  
  const response = message.choices[0]?.message?.content?.trim()
  // Response: "Groceries"
  
  // Find matching category in database
  const matched = availableCategories.find(c =>
    c.name.toLowerCase() === response.toLowerCase()
  )
  
  return matched || null
}
```

### How Groq Works

**Request to Groq API:**
```
Model: llama-3.3-70b-versatile (70 billion parameters)
Input: "Bought groceries at BigBasket" + list of categories
Output: "Groceries"
Time: 50-200ms
Cost: ₹0.0002
```

---

## Example 3: Get Budget Recommendations

### Request
```javascript
// dashboard.js
async function getBudgetRecommendations() {
  const token = localStorage.getItem('token')
  
  const res = await fetch('/api/ai/budget-recommendations', {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  
  const data = await res.json()
  console.log(data)
  // {
  //   recommendations: [
  //     { category: 'Food & Dining', suggestedBudget: 5200, reason: '...' },
  //     { category: 'Transportation', suggestedBudget: 3000, reason: '...' }
  //   ],
  //   insight: 'Your spending is stable...'
  // }
}
```

### Controller Gets Last 3 Months Data
```javascript
// aiController.js
exports.budgetRecommendations = async (req, res) => {
  try {
    // Get last 3 months of data
    const now = new Date()
    const months = []
    
    for (let i = 2; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      months.push({
        month: d.getMonth() + 1,
        year: d.getFullYear()
      })
    }
    
    // For each month, calculate spending by category
    const monthlyData = []
    
    for (const m of months) {
      const startOfMonth = new Date(m.year, m.month - 1, 1)
      const endOfMonth = new Date(m.year, m.month, 1)
      
      // Get all transactions for this month
      const transactions = await prisma.transaction.findMany({
        where: {
          userId: req.user.id,
          date: { gte: startOfMonth, lt: endOfMonth }
        },
        include: { category: true }
      })
      
      // Split income and expenses
      let income = 0
      let totalExpense = 0
      const byCategory = {}
      
      for (const tx of transactions) {
        const amount = Number(tx.amount)
        
        if (tx.type === 'INCOME') {
          income += amount
        } else {
          totalExpense += amount
          const cat = tx.category?.name || 'Uncategorized'
          byCategory[cat] = (byCategory[cat] || 0) + amount
        }
      }
      
      monthlyData.push({
        month: m.month,
        income,
        totalExpense,
        byCategory
      })
    }
    
    // Get all expense categories
    const categories = await prisma.category.findMany({
      where: { userId: req.user.id, type: 'EXPENSE' }
    })
    
    // Call Groq to analyze and recommend
    const result = await groqService.generateBudgetRecommendations(
      req.user.id,
      monthlyData,
      categories
    )
    
    res.json(result)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}
```

### Service: Analyze with Groq
```javascript
// groqService.js
async function generateBudgetRecommendations(userId, monthlyData, categories) {
  const categoryNames = categories.map(c => c.name).join(', ')
  
  const message = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    max_tokens: 1024,
    messages: [
      {
        role: 'user',
        content: `You are a financial advisor. Analyze spending patterns and recommend budgets.

Categories: ${categoryNames}

Last 3 months data:
${JSON.stringify(monthlyData, null, 2)}

Provide recommendations in JSON:
{
  "recommendations": [
    { "category": "Name", "suggestedBudget": 5000, "reason": "reason" }
  ],
  "insight": "overall observation"
}`
      }
    ]
  })
  
  const text = message.choices[0]?.message?.content || '{}'
  const jsonMatch = text.match(/\{[\s\S]*\}/)
  
  return JSON.parse(jsonMatch[0])
}
```

---

# 8. API Endpoints with Code

## Complete API Reference

### Authentication Endpoints

#### POST /api/auth/register
```javascript
// REQUEST
POST /api/auth/register
Content-Type: application/json

{
  "name": "Mahak Juriani",
  "email": "mahak@example.com",
  "password": "securepassword123"
}

// RESPONSE (201 Created)
{
  "message": "Registered",
  "id": "550e8400-e29b-41d4-a716-446655440000"
}

// Frontend example:
async function register() {
  const response = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Mahak Juriani',
      email: 'mahak@example.com',
      password: 'securepassword123'
    })
  })
  const data = await response.json()
  console.log(data.id)  // User created!
}
```

#### POST /api/auth/login
```javascript
// REQUEST
POST /api/auth/login
Content-Type: application/json

{
  "email": "mahak@example.com",
  "password": "securepassword123"
}

// RESPONSE (200 OK)
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjU1MGU4NDAwLWUyOWItNDFkNC1hNzE2LTQ0NjY1NTQ0MDAwMCIsImlhdCI6MTczODk4NzAwMCwiZXhwIjoxNzM5NTkxODAwfQ.signed..."
}

// Frontend example:
async function login() {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'mahak@example.com',
      password: 'securepassword123'
    })
  })
  const data = await response.json()
  localStorage.setItem('token', data.token)  // Store token!
  window.location.href = '/dashboard.html'   // Redirect
}
```

#### GET /api/auth/google
```javascript
// User clicks this link in frontend
<a href="/api/auth/google">Login with Google</a>

// Backend redirects to Google OAuth screen
// User logs in with Google
// Google redirects back to /api/auth/google/callback
// Backend creates/finds user, generates JWT
// Frontend stores token and redirects to dashboard
```

---

### Transaction Endpoints

#### GET /api/transactions
```javascript
// REQUEST
GET /api/transactions?page=1&limit=20&category=food-123&type=EXPENSE&startDate=2025-01-01&endDate=2025-01-31
Authorization: Bearer <token>

// RESPONSE (200 OK)
[
  {
    "id": "tx-123",
    "amount": "500.00",
    "description": "Bought groceries",
    "date": "2025-01-15T10:30:00Z",
    "type": "EXPENSE",
    "currency": "INR",
    "categoryId": "cat-groceries",
    "userId": "user-123",
    "createdAt": "2025-01-15T10:35:00Z",
    "category": {
      "id": "cat-groceries",
      "name": "Groceries",
      "type": "EXPENSE",
      "userId": "user-123"
    }
  },
  // ... more transactions
]

// Frontend example:
async function getTransactions() {
  const token = localStorage.getItem('token')
  const response = await fetch('/api/transactions?page=1&limit=20', {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  const transactions = await response.json()
  
  // Display on page
  transactions.forEach(tx => {
    console.log(`${tx.description}: ₹${tx.amount} (${tx.type})`)
  })
}
```

#### POST /api/transactions
```javascript
// REQUEST
POST /api/transactions
Content-Type: application/json
Authorization: Bearer <token>

{
  "amount": 500.50,
  "description": "Bought groceries at BigBasket",
  "date": "2025-01-15T14:30:00Z",
  "type": "EXPENSE",
  "currency": "INR",
  "categoryId": "cat-groceries"
}

// RESPONSE (201 Created)
{
  "id": "tx-new-123",
  "amount": "500.50",
  "description": "Bought groceries at BigBasket",
  "date": "2025-01-15T14:30:00Z",
  "type": "EXPENSE",
  "currency": "INR",
  "categoryId": "cat-groceries",
  "userId": "user-123",
  "createdAt": "2025-01-15T14:35:00Z"
}

// Frontend example:
async function createTransaction() {
  const token = localStorage.getItem('token')
  const response = await fetch('/api/transactions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      amount: 500.50,
      description: 'Bought groceries',
      date: new Date().toISOString(),
      type: 'EXPENSE',
      categoryId: 'cat-groceries'
    })
  })
  const tx = await response.json()
  console.log('Created:', tx.id)
}
```

#### PATCH /api/transactions/:id
```javascript
// REQUEST
PATCH /api/transactions/tx-123
Content-Type: application/json
Authorization: Bearer <token>

{
  "amount": 600,
  "description": "Updated amount"
}

// RESPONSE (200 OK)
{
  "id": "tx-123",
  "amount": "600.00",
  "description": "Updated amount",
  // ... rest of transaction
}

// Frontend example:
async function updateTransaction(txId, updates) {
  const token = localStorage.getItem('token')
  const response = await fetch(`/api/transactions/${txId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(updates)
  })
  const updated = await response.json()
  console.log('Updated:', updated)
}
```

#### DELETE /api/transactions/:id
```javascript
// REQUEST
DELETE /api/transactions/tx-123
Authorization: Bearer <token>

// RESPONSE (200 OK)
{ "message": "Transaction deleted" }

// Frontend example:
async function deleteTransaction(txId) {
  const token = localStorage.getItem('token')
  const response = await fetch(`/api/transactions/${txId}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` }
  })
  const result = await response.json()
  console.log(result.message)
}
```

---

### Budget Endpoints

#### GET /api/budgets
```javascript
// REQUEST
GET /api/budgets?month=1&year=2025
Authorization: Bearer <token>

// RESPONSE (200 OK)
[
  {
    "id": "budget-1",
    "userId": "user-123",
    "categoryId": "cat-food",
    "limit": "5000.00",
    "month": 1,
    "year": 2025,
    "createdAt": "2025-01-01T10:00:00Z",
    "spent": "4200.50"  // Calculated total for month
  },
  {
    "id": "budget-2",
    "userId": "user-123",
    "categoryId": null,  // Overall budget
    "limit": "30000.00",
    "month": 1,
    "year": 2025,
    "spent": "25000.00"
  }
]

// Frontend example:
async function getBudgets(month, year) {
  const token = localStorage.getItem('token')
  const response = await fetch(`/api/budgets?month=${month}&year=${year}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  const budgets = await response.json()
  
  budgets.forEach(budget => {
    const percentage = (budget.spent / budget.limit) * 100
    console.log(`${budget.categoryId ? 'Category' : 'Overall'}: ${percentage.toFixed(1)}% spent`)
  })
}
```

#### POST /api/budgets
```javascript
// REQUEST (Category Budget)
POST /api/budgets
Content-Type: application/json
Authorization: Bearer <token>

{
  "categoryId": "cat-food",
  "limit": 5000,
  "month": 1,
  "year": 2025
}

// RESPONSE (201 Created)
{
  "id": "budget-123",
  "userId": "user-123",
  "categoryId": "cat-food",
  "limit": "5000.00",
  "month": 1,
  "year": 2025
}

// Frontend example:
async function createCategoryBudget(categoryId, limit, month, year) {
  const token = localStorage.getItem('token')
  const response = await fetch('/api/budgets', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ categoryId, limit, month, year })
  })
  const budget = await response.json()
  console.log(`Budget created: ₹${limit} for category`)
}
```

#### POST /api/budgets/overall
```javascript
// REQUEST (Overall Budget)
POST /api/budgets/overall
Content-Type: application/json
Authorization: Bearer <token>

{
  "limit": 30000,
  "month": 1,
  "year": 2025
}

// RESPONSE (201 Created)
{
  "id": "budget-overall",
  "userId": "user-123",
  "categoryId": null,  // Overall!
  "limit": "30000.00",
  "month": 1,
  "year": 2025
}

// Frontend example:
async function createOverallBudget(limit, month, year) {
  const token = localStorage.getItem('token')
  const response = await fetch('/api/budgets/overall', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ limit, month, year })
  })
  const budget = await response.json()
  console.log(`Overall budget set: ₹${limit}`)
}
```

---

### AI Endpoints

#### POST /api/ai/categorize-expense
```javascript
// REQUEST
POST /api/ai/categorize-expense
Content-Type: application/json
Authorization: Bearer <token>

{
  "description": "Bought coffee at Starbucks"
}

// RESPONSE (200 OK)
{
  "category": {
    "id": "cat-food",
    "name": "Food & Dining",
    "type": "EXPENSE",
    "userId": "user-123"
  }
}

// Frontend example:
async function suggestCategory(description) {
  const token = localStorage.getItem('token')
  const response = await fetch('/api/ai/categorize-expense', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ description })
  })
  const data = await response.json()
  console.log(`AI suggests: ${data.category.name}`)
  return data.category.id
}
```

#### GET /api/ai/budget-recommendations
```javascript
// REQUEST
GET /api/ai/budget-recommendations
Authorization: Bearer <token>

// RESPONSE (200 OK)
{
  "recommendations": [
    {
      "category": "Food & Dining",
      "suggestedBudget": 5200,
      "reason": "Averaged ₹4,800 over last 3 months"
    },
    {
      "category": "Transportation",
      "suggestedBudget": 3000,
      "reason": "Consistent ₹2,500-3,500 spending"
    }
  ],
  "insight": "Your spending is relatively stable. Food and dining is your largest expense category."
}

// Frontend example:
async function getRecommendations() {
  const token = localStorage.getItem('token')
  const response = await fetch('/api/ai/budget-recommendations', {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  const data = await response.json()
  
  data.recommendations.forEach(rec => {
    console.log(`Recommend ₹${rec.suggestedBudget} for ${rec.category}`)
    console.log(`Reason: ${rec.reason}`)
  })
}
```

#### GET /api/ai/financial-insights
```javascript
// REQUEST
GET /api/ai/financial-insights
Authorization: Bearer <token>

// RESPONSE (200 OK)
{
  "financialData": {
    "totalIncome": 50000,
    "totalExpense": 40000,
    "savings": 10000,
    "savingsRate": 20,
    "categoryBreakdown": {
      "Food & Dining": 8000,
      "Transportation": 5000,
      "Rent": 20000
    }
  },
  "insights": "## Financial Health Report\n\n### Overall Assessment\nYour savings rate of 20% is healthy...\n\n### Strengths\n- Consistent savings habits\n- Good expense tracking\n\n### Recommendations\n- Consider reducing dining expenses\n- Allocate more to investments"
}

// Frontend example:
async function getFinancialInsights() {
  const token = localStorage.getItem('token')
  const response = await fetch('/api/ai/financial-insights', {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  const data = await response.json()
  
  console.log(`Income: ₹${data.financialData.totalIncome}`)
  console.log(`Expenses: ₹${data.financialData.totalExpense}`)
  console.log(`Savings: ₹${data.financialData.savings}`)
  console.log(`\n${data.insights}`)
}
```

---

### Dashboard Endpoints

#### GET /api/dashboard/summary
```javascript
// REQUEST
GET /api/dashboard/summary
Authorization: Bearer <token>

// RESPONSE
{
  "income": 50000,
  "expenses": 40000,
  "savings": 10000,
  "savingsRate": 20
}

// Frontend example:
async function loadDashboard() {
  const token = localStorage.getItem('token')
  const response = await fetch('/api/dashboard/summary', {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  const summary = await response.json()
  
  document.getElementById('income').textContent = `₹${summary.income}`
  document.getElementById('expenses').textContent = `₹${summary.expenses}`
  document.getElementById('savings').textContent = `₹${summary.savings}`
}
```

#### GET /api/dashboard/category-breakdown
```javascript
// REQUEST
GET /api/dashboard/category-breakdown
Authorization: Bearer <token>

// RESPONSE
{
  "categories": [
    {
      "name": "Food & Dining",
      "spent": 8000,
      "percentage": 20
    },
    {
      "name": "Rent",
      "spent": 20000,
      "percentage": 50
    }
  ]
}

// Frontend: Use to create pie chart
```

---

# 9. Services & Business Logic

## Budget Service

Handles complex budget calculations and alerts:

```javascript
// budgetService.js

/**
 * Checks if monthly category budget exceeded
 * Sends email at 80% and 100% spent
 */
exports.checkBudget = async (userId, categoryId) => {
  // Only run for real categories
  if (!categoryId) return
  
  try {
    // Get current month
    const now = new Date()
    const month = now.getMonth() + 1  // 1-12
    const year = now.getFullYear()
    
    // Find user's budget for this category/month/year
    const budget = await prisma.budget.findFirst({
      where: { userId, categoryId, month, year },
      include: { category: true }
    })
    
    // No budget set? Nothing to check
    if (!budget) return
    
    // Calculate spending
    const startOfMonth = new Date(year, month - 1, 1)
    const endOfMonth = new Date(year, month, 1)
    
    const transactions = await prisma.transaction.findMany({
      where: {
        userId,
        categoryId,
        type: 'EXPENSE',
        date: { gte: startOfMonth, lt: endOfMonth }
      }
    })
    
    // Sum up total spent
    const spent = transactions.reduce((sum, t) => sum + Number(t.amount), 0)
    const limit = Number(budget.limit)
    const percentage = (spent / limit) * 100
    
    // Get user email
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user?.email) return
    
    // CASE 1: Over budget (100%+)
    if (spent > limit) {
      const overage = spent - limit
      await emailService.send(
        user.email,
        `🚨 Category Budget Exceeded: ${budget.category.name}`,
        `You spent ₹${spent}, limit was ₹${limit}`
      )
    }
    // CASE 2: Warning (80-100%)
    else if (spent > limit * 0.8) {
      const remaining = limit - spent
      await emailService.send(
        user.email,
        `⚠️ Category Budget Warning: ${budget.category.name}`,
        `You've spent ₹${spent} of ₹${limit}`
      )
    }
  } catch (err) {
    console.error('Budget check error:', err)
  }
}

/**
 * Checks if overall monthly budget exceeded
 */
exports.checkOverallBudget = async (userId) => {
  // Similar logic but categoryId = null
  // Sums ALL expenses, not just one category
}

/**
 * Checks monthly savings rate
 * Sends alert if savings < 5% or negative
 */
exports.checkSavings = async (userId) => {
  const now = new Date()
  const month = now.getMonth() + 1
  const year = now.getFullYear()
  
  const startOfMonth = new Date(year, month - 1, 1)
  const endOfMonth = new Date(year, month, 1)
  
  // Get all transactions
  const transactions = await prisma.transaction.findMany({
    where: {
      userId,
      date: { gte: startOfMonth, lt: endOfMonth }
    }
  })
  
  // Calculate
  let income = 0
  let expense = 0
  
  for (const tx of transactions) {
    const amount = Number(tx.amount)
    if (tx.type === 'INCOME') {
      income += amount
    } else {
      expense += amount
    }
  }
  
  const savings = income - expense
  const savingsRate = income > 0 ? (savings / income) * 100 : 0
  
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user?.email) return
  
  // CRITICAL: Overspending
  if (savings < 0) {
    await emailService.send(
      user.email,
      '🚨 Critical: You are overspending!',
      `Expenses (₹${expense}) exceed income (₹${income})`
    )
  }
  // WARNING: Low savings
  else if (savingsRate < 5) {
    await emailService.send(
      user.email,
      '⚠️ Low Savings Rate Warning',
      `Your savings rate is only ${savingsRate.toFixed(1)}%`
    )
  }
}
```

---

## Groq Service (AI Integration)

```javascript
// groqService.js

const Groq = require('groq-sdk')

// Initialize Groq SDK
const groq = process.env.GROQ_API_KEY
  ? new Groq({ apiKey: process.env.GROQ_API_KEY })
  : null

/**
 * Use AI to suggest category for expense
 */
async function categorizeExpense(description, availableCategories) {
  if (!groq) throw new Error('GROQ_API_KEY not configured')
  if (!description?.trim()) return null
  
  // Create list of category names
  const categoryList = availableCategories.map(c => c.name).join(', ')
  
  // Call Groq API
  const message = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    max_tokens: 256,
    messages: [
      {
        role: 'user',
        content: `You are a finance expert. Given a transaction description, 
predict the most appropriate category.

Available categories: ${categoryList}

Transaction description: "${description}"

Respond with ONLY the category name from the list.`
      }
    ]
  })
  
  const response = message.choices[0]?.message?.content?.trim()
  
  // Find matching category
  const matched = availableCategories.find(c =>
    c.name.toLowerCase() === response.toLowerCase()
  )
  
  return matched || null
}

/**
 * Detect both type (INCOME/EXPENSE) and category from description
 * Used for CSV import
 */
async function detectCategoryAndType(description, expenseCategories, incomeCategories) {
  if (!groq) throw new Error('GROQ_API_KEY not configured')
  if (!description?.trim()) return null
  
  const expenseList = expenseCategories.map(c => c.name).join(', ')
  const incomeList = incomeCategories.map(c => c.name).join(', ')
  
  const message = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    max_tokens: 256,
    messages: [
      {
        role: 'user',
        content: `You are a finance expert. Given a description, determine:
1. If it's INCOME or EXPENSE
2. The appropriate category

Expense categories: ${expenseList}
Income categories: ${incomeList}

Description: "${description}"

Respond with ONLY valid JSON:
{
  "type": "INCOME" or "EXPENSE",
  "category": "category name"
}`
      }
    ]
  })
  
  try {
    const text = message.choices[0]?.message?.content?.trim()
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) return null
    
    const result = JSON.parse(jsonMatch[0])
    if (!result.type || !result.category) return null
    
    // Match to database category
    const categories = result.type === 'INCOME' ? incomeCategories : expenseCategories
    
    let matched = categories.find(c =>
      c.name.toLowerCase() === result.category.toLowerCase()
    )
    
    // Fallback: partial match
    if (!matched) {
      matched = categories.find(c =>
        c.name.toLowerCase().includes(result.category.toLowerCase())
      )
    }
    
    if (!matched) return null
    
    return {
      type: result.type,
      category: matched
    }
  } catch (e) {
    console.error('Parsing error:', e)
    return null
  }
}

/**
 * Generate smart budget recommendations based on 3-month history
 */
async function generateBudgetRecommendations(userId, monthlyData, categories) {
  if (!groq) throw new Error('GROQ_API_KEY not configured')
  if (!monthlyData?.length) return null
  
  const categoryNames = categories.map(c => c.name).join(', ')
  
  const message = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    max_tokens: 1024,
    messages: [
      {
        role: 'user',
        content: `You are a financial advisor. Analyze spending and recommend budgets.

Categories: ${categoryNames}

Last 3 months:
${JSON.stringify(monthlyData, null, 2)}

Recommend budgets in JSON:
{
  "recommendations": [
    { "category": "Name", "suggestedBudget": 5000, "reason": "reason" }
  ],
  "insight": "overall observation"
}

Return ONLY valid JSON.`
      }
    ]
  })
  
  try {
    const text = message.choices[0]?.message?.content || '{}'
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    return jsonMatch ? JSON.parse(jsonMatch[0]) : null
  } catch (e) {
    console.error('Parsing error:', e)
    return null
  }
}

/**
 * Generate personalized financial insights
 */
async function generateFinancialInsights(userId, financialData) {
  if (!groq) throw new Error('GROQ_API_KEY not configured')
  
  const message = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    max_tokens: 1024,
    messages: [
      {
        role: 'user',
        content: `You are a personal finance advisor. Analyze this data:

${JSON.stringify(financialData, null, 2)}

Provide:
1. Financial health assessment
2. Spending patterns
3. Savings rate analysis
4. 3-5 actionable recommendations
5. Areas of concern

Format as markdown. Be concise.`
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
```

---

# 10. How Everything Connects

## Complete System Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                     USER's BROWSER                              │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ index.html (Login Page)                                  │  │
│  │ - Email/password login form                              │  │
│  │ - Register form                                          │  │
│  │ - Google OAuth button                                    │  │
│  └──────────────────────────────────────────────────────────┘  │
│                        ↓ (user submits form)                    │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ app.js (Frontend Logic)                                  │  │
│  │ - handleLogin() - sends credentials to backend           │  │
│  │ - handleRegister() - sends user data to backend          │  │
│  │ - Stores JWT token in localStorage                       │  │
│  │ - Checks if already logged in                            │  │
│  └──────────────────────────────────────────────────────────┘  │
│                        ↓ (fetch request)                        │
└─────────────────────────────────────────────────────────────────┘
                     HTTPS REQUEST/RESPONSE
┌─────────────────────────────────────────────────────────────────┐
│                    NODE.JS / EXPRESS SERVER                     │
│                    (Running on localhost:5000)                  │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ server.js (Entry Point)                                  │  │
│  │ - Loads environment variables (.env)                     │  │
│  │ - Starts Express app on PORT                             │  │
│  └──────────────────────────────────────────────────────────┘  │
│                        ↓                                         │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ app.js (Express Configuration)                           │  │
│  │ - Initializes middleware (json, static files)            │  │
│  │ - Registers all routes (/api/auth, /api/transactions)    │  │
│  │ - Initializes Passport for Google OAuth                  │  │
│  │ - Serves static files (public/)                          │  │
│  └──────────────────────────────────────────────────────────┘  │
│                        ↓ (request matches route)                │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ authRoutes.js (URL Mapping)                              │  │
│  │ POST /api/auth/login → authController.login()            │  │
│  │ POST /api/auth/register → authController.register()      │  │
│  │ GET /api/auth/google → Passport Google OAuth             │  │
│  └──────────────────────────────────────────────────────────┘  │
│                        ↓ (calls controller)                     │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ authController.js (Business Logic Layer)                 │  │
│  │ login():                                                 │  │
│  │  1. Find user by email in database                       │  │
│  │  2. Compare password using bcrypt                        │  │
│  │  3. Generate JWT token                                   │  │
│  │  4. Return token to client                               │  │
│  │                                                          │  │
│  │ register():                                              │  │
│  │  1. Validate input (email unique?)                       │  │
│  │  2. Hash password using bcrypt                           │  │
│  │  3. Create user in database                              │  │
│  │  4. Create default categories for user                   │  │
│  │  5. Return success message                               │  │
│  └──────────────────────────────────────────────────────────┘  │
│                        ↓ (queries database)                     │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ prisma/client.js (Database Connection)                   │  │
│  │ - Initializes PrismaClient                               │  │
│  │ - Connects to PostgreSQL                                 │  │
│  │ - Provides type-safe query builder                       │  │
│  └──────────────────────────────────────────────────────────┘  │
│                        ↓ (SQL query)                            │
└─────────────────────────────────────────────────────────────────┘
                   DATABASE CONNECTION
┌─────────────────────────────────────────────────────────────────┐
│            POSTGRESQL DATABASE (Neon Cloud)                     │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ User Table                                               │  │
│  │ ┌────────┬──────────┬──────────┬──────────────────────┐  │  │
│  │ │ id     │ email    │ password │ provider             │  │  │
│  │ ├────────┼──────────┼──────────┼──────────────────────┤  │  │
│  │ │ 123    │ m@e.com  │ $2b$10$. │ LOCAL                │  │  │
│  │ └────────┴──────────┴──────────┴──────────────────────┘  │  │
│  └──────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ Category Table                                           │  │
│  │ ┌────────┬──────────────┬──────────┬──────────┐         │  │
│  │ │ id     │ name         │ type     │ userId   │         │  │
│  │ ├────────┼──────────────┼──────────┼──────────┤         │  │
│  │ │ cat-1  │ Food & Din   │ EXPENSE  │ 123      │         │  │
│  │ │ cat-2  │ Salary       │ INCOME   │ 123      │         │  │
│  │ └────────┴──────────────┴──────────┴──────────┘         │  │
│  └──────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ Transaction Table                                        │  │
│  │ ┌──────┬────────┬────────────┬──────────┬──────────┐     │  │
│  │ │ id   │ amount │ description│ type     │ userId   │     │  │
│  │ ├──────┼────────┼────────────┼──────────┼──────────┤     │  │
│  │ │ tx1  │ 500.00 │ groceries  │ EXPENSE  │ 123      │     │  │
│  │ │ tx2  │ 50000  │ salary     │ INCOME   │ 123      │     │  │
│  │ └──────┴────────┴────────────┴──────────┴──────────┘     │  │
│  └──────────────────────────────────────────────────────────┘  │
│  ... (other tables: Budget, Investment, etc.)                  │
└─────────────────────────────────────────────────────────────────┘
                   DATABASE RESPONSE
┌─────────────────────────────────────────────────────────────────┐
│                    NODE.JS / EXPRESS SERVER                     │
│                                                                  │
│  Prisma returns data to controller                              │
│  Controller processes and formats response                      │
│  Response sent back to browser (JSON format)                    │
└─────────────────────────────────────────────────────────────────┘
                   HTTP RESPONSE
┌─────────────────────────────────────────────────────────────────┐
│                     USER's BROWSER                              │
│                                                                  │
│  Frontend receives JSON response                                │
│  app.js processes response                                      │
│  Stores JWT token in localStorage                               │
│  Redirects to dashboard.html                                    │
│                                                                  │
│  Dashboard loads:                                               │
│  - Fetches transactions with token                              │
│  - Fetches budget summary                                       │
│  - Fetches dashboard analytics                                  │
│  - Displays data on page                                        │
└─────────────────────────────────────────────────────────────────┘
```

## Complete Transaction Creation Flow

```
1. USER IN BROWSER
   ┌─────────────────────────────────────┐
   │ Dashboard - "Add Transaction" Form   │
   │ - Amount: 500                        │
   │ - Description: "Bought groceries"   │
   │ - Date: 2025-01-15                  │
   │ - Category: (auto-fill)             │
   └─────────────────────────────────────┘
            ↓ (User clicks "Add")

2. FRONTEND JAVASCRIPT
   ┌─────────────────────────────────────┐
   │ dashboard.js                         │
   │                                      │
   │ // First: Get AI suggestion          │
   │ const categoryId = await fetch(     │
   │   '/api/ai/categorize-expense',     │
   │   { description: "groceries" }      │
   │ )                                    │
   │ // Result: category.id = "cat-groc" │
   │                                      │
   │ // Then: Create transaction          │
   │ fetch('/api/transactions', {         │
   │   body: {                            │
   │     amount: 500,                     │
   │     description: "...",              │
   │     categoryId: "cat-groc",          │
   │     token in Authorization header    │
   │   }                                  │
   │ })                                   │
   └─────────────────────────────────────┘
            ↓ (HTTPS Request)

3. EXPRESS ROUTE
   ┌─────────────────────────────────────┐
   │ transactionRoutes.js                 │
   │ router.post('/', auth, create)      │
   │                                      │
   │ Matches: POST /api/transactions      │
   │ Calls: auth middleware (next →)      │
   └─────────────────────────────────────┘
            ↓

4. AUTH MIDDLEWARE
   ┌─────────────────────────────────────┐
   │ authMiddleware.js                    │
   │                                      │
   │ Extract token from header            │
   │ Verify JWT: jwt.verify(token, secret)│
   │ If valid: req.user = { id: '123' }  │
   │ Call next() → go to controller       │
   │ If invalid: send 401 Unauthorized    │
   └─────────────────────────────────────┘
            ↓

5. TRANSACTION CONTROLLER
   ┌──────────────────────────────────────┐
   │ transactionController.js             │
   │ exports.create = async (req, res)    │
   │                                      │
   │ 1. Extract data from req.body        │
   │    { amount, description, date, ... }│
   │                                      │
   │ 2. Validate input                    │
   │    - Check required fields           │
   │    - Validate category exists        │
   │                                      │
   │ 3. Create transaction via Prisma     │
   │    prisma.transaction.create({       │
   │      data: {                         │
   │        amount: "500.00" (string!)    │
   │        description: "groceries"      │
   │        date: Date object             │
   │        type: "EXPENSE"               │
   │        categoryId: "cat-groc"        │
   │        userId: req.user.id ("123")   │
   │      }                               │
   │    })                                │
   │                                      │
   │ 4. Non-blocking: Check budgets       │
   │    checkBudget(req.user.id, catId)   │
   │    .catch(err => log error)          │
   │                                      │
   │ 5. Return 201 + transaction JSON     │
   └──────────────────────────────────────┘
            ↓ (Prisma query)

6. PRISMA ORM
   ┌──────────────────────────────────────┐
   │ Converts JavaScript to SQL           │
   │                                      │
   │ JavaScript:                          │
   │ prisma.transaction.create({ ... })   │
   │                                      │
   │ Becomes SQL:                         │
   │ INSERT INTO "Transaction" (          │
   │   "amount", "description", "date",   │
   │   "type", "categoryId", "userId"     │
   │ ) VALUES (                           │
   │   '500.00', 'groceries', '2025-01',  │
   │   'EXPENSE', 'cat-groc', '123'       │
   │ )                                    │
   │                                      │
   │ (Prisma Client handles              │
   │  connection pooling, retries, etc.)  │
   └──────────────────────────────────────┘
            ↓ (PostgreSQL network request)

7. POSTGRESQL DATABASE
   ┌──────────────────────────────────────┐
   │ INSERT transaction record            │
   │ Auto-generate ID: "tx-999"           │
   │ Auto-add createdAt timestamp         │
   │                                      │
   │ Return created record with ID        │
   └──────────────────────────────────────┘
            ↓ (Response via Prisma)

8. BUDGET SERVICE (Background)
   ┌──────────────────────────────────────┐
   │ budgetService.checkBudget()          │
   │                                      │
   │ 1. Find budget: userId, catId,       │
   │    month, year                       │
   │                                      │
   │ 2. Query all EXPENSE transactions    │
   │    for this category this month      │
   │                                      │
   │ 3. Sum total spent                   │
   │                                      │
   │ 4. Calculate percentage              │
   │    (500 / 5000) * 100 = 10%          │
   │                                      │
   │ 5. If 80%+: send email alert         │
   │    (Non-blocking, won't delay       │
   │     response to user)                │
   └──────────────────────────────────────┘
            ↓ (Email service)

9. EMAIL SERVICE
   ┌──────────────────────────────────────┐
   │ emailService.send()                  │
   │                                      │
   │ Connect to SendGrid API              │
   │ Send HTML email to user with:        │
   │ - Budget exceeded warning            │
   │ - Amount spent vs limit              │
   │ - Recommendation to reduce spending  │
   └──────────────────────────────────────┘
            ↓

10. CONTROLLER RESPONDS
    ┌──────────────────────────────────────┐
    │ res.status(201).json({               │
    │   id: "tx-999",                      │
    │   amount: "500.00",                  │
    │   description: "groceries",          │
    │   date: "2025-01-15T00:00:00Z",      │
    │   type: "EXPENSE",                   │
    │   categoryId: "cat-groc",            │
    │   userId: "123",                     │
    │   createdAt: "2025-01-15T10:35:00Z", │
    │   category: {                        │
    │     id: "cat-groc",                  │
    │     name: "Groceries",               │
    │     type: "EXPENSE"                  │
    │   }                                  │
    │ })                                   │
    └──────────────────────────────────────┘
            ↓ (HTTPS Response)

11. FRONTEND RECEIVES
    ┌──────────────────────────────────────┐
    │ dashboard.js gets JSON response      │
    │                                      │
    │ .then(res => res.json())             │
    │ .then(data => {                      │
    │   // data = transaction object       │
    │                                      │
    │   // Refresh list                    │
    │   loadTransactions()                 │
    │                                      │
    │   // Clear form                      │
    │   form.reset()                       │
    │                                      │
    │   // Show success message            │
    │   showSuccess("Transaction added!")  │
    │ })                                   │
    └──────────────────────────────────────┘
            ↓

12. UPDATE UI
    ┌──────────────────────────────────────┐
    │ Dashboard display updates:           │
    │                                      │
    │ Transactions List:                   │
    │ ┌────────────────────────────────┐   │
    │ │ Groceries - ₹500.00 - EXPENSE  │   │
    │ │ Salary - ₹50000 - INCOME       │   │
    │ └────────────────────────────────┘   │
    │                                      │
    │ Budget Progress:                     │
    │ ┌────────────────────────────────┐   │
    │ │ Groceries: ████░░░░ 40%        │   │
    │ │ Limit: ₹5000                   │   │
    │ └────────────────────────────────┘   │
    │                                      │
    │ Summary:                             │
    │ Income: ₹50000                       │
    │ Expenses: ₹500                       │
    │ Savings: ₹49500                      │
    └──────────────────────────────────────┘
            ✅ User sees their transaction!
```

---

## Technology Connection Map

```
┌───────────────────────────────────────────────────────────────┐
│                    FRONTEND (Browser)                         │
│  HTML5 + CSS3 + Vanilla JavaScript + Fetch API               │
│  - No framework (easy to understand)                          │
│  - Uses Fetch API to call backend endpoints                   │
│  - Stores JWT token in localStorage                          │
│  - Sends token with every request                            │
└───────────────────────────────────────────────────────────────┘
                            ↕ HTTPS
┌───────────────────────────────────────────────────────────────┐
│                   BACKEND (Node.js)                           │
│                                                               │
│  Express.js - Web framework                                   │
│  ├─ Routes - Define endpoints (/api/transactions)            │
│  ├─ Middleware - Process requests (auth, validation)         │
│  ├─ Controllers - Business logic                             │
│  └─ Services - Reusable utilities                            │
│                                                               │
│  Bcrypt - Password hashing                                    │
│  ├─ register() → hash password before storing                 │
│  └─ login() → compare entered password with hash             │
│                                                               │
│  JWT - Authentication tokens                                  │
│  ├─ login() → generate token with user ID                     │
│  └─ authMiddleware → verify token on each request            │
│                                                               │
│  Groq SDK - AI language model                                 │
│  ├─ Categorize expenses automatically                         │
│  ├─ Generate budget recommendations                          │
│  └─ Create financial insights                                │
│                                                               │
│  Multer - File uploads                                        │
│  └─ Handle receipt images                                     │
│                                                               │
│  SendGrid - Email service                                     │
│  └─ Send budget alerts                                        │
│                                                               │
│  Passport.js - OAuth authentication                           │
│  └─ Google login integration                                  │
└───────────────────────────────────────────────────────────────┘
                            ↕ SQL
┌───────────────────────────────────────────────────────────────┐
│              DATABASE (PostgreSQL)                            │
│                                                               │
│  Prisma ORM - Query builder                                   │
│  ├─ Schema definition (models, relations)                     │
│  ├─ Type-safe queries                                         │
│  ├─ Automatic migrations                                      │
│  └─ Connection pooling                                        │
│                                                               │
│  PostgreSQL Tables:                                           │
│  ├─ User (id, email, password, provider, googleId)           │
│  ├─ Transaction (id, amount, description, date, type, ...)  │
│  ├─ Category (id, name, type, userId)                        │
│  ├─ Budget (id, limit, month, year, categoryId, userId)     │
│  ├─ Investment (id, name, amount, date, userId)             │
│  └─ RecurringExpense (id, name, amount, frequency, ...)     │
│                                                               │
│  Features:                                                    │
│  ├─ DECIMAL(12,2) - Exact financial calculations            │
│  ├─ UUID - Unique record IDs                                 │
│  ├─ Indexes - Fast queries                                   │
│  └─ Constraints - Data integrity                             │
└───────────────────────────────────────────────────────────────┘
                            ↕ API
┌───────────────────────────────────────────────────────────────┐
│              EXTERNAL SERVICES                                │
│                                                               │
│  Groq API - AI Language Model                                 │
│  ├─ Model: llama-3.3-70b-versatile                           │
│  ├─ Fast inference (50-200ms)                                │
│  ├─ Cheap cost (₹0.0002 per request)                         │
│  └─ Powers intelligent features                              │
│                                                               │
│  Google OAuth - Social authentication                         │
│  ├─ Google login button                                       │
│  ├─ Automatic user creation                                   │
│  └─ Secure authentication                                     │
│                                                               │
│  SendGrid API - Email service                                 │
│  ├─ Send transactional emails                                │
│  ├─ Budget alerts                                             │
│  └─ Savings notifications                                     │
└───────────────────────────────────────────────────────────────┘
```

---

## Environment Variables (.env)

```bash
# Server Configuration
PORT=5000                          # Port Express listens on
NODE_ENV=development               # development or production

# Database
DATABASE_URL=postgresql://...      # PostgreSQL connection string

# JWT (Authentication)
JWT_SECRET=your-secret-key         # Secret for signing JWT tokens
JWT_EXPIRATION=7d                  # How long token is valid

# Groq AI
GROQ_API_KEY=gsk_your_key          # API key for Groq LLaMA model

# Google OAuth (Optional)
GOOGLE_CLIENT_ID=...               # Google app client ID
GOOGLE_CLIENT_SECRET=...           # Google app secret
GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback

# Email Service (Optional)
SENDGRID_API_KEY=SG_your_key       # SendGrid API key
SENDGRID_FROM_EMAIL=noreply@...    # From email for alerts

# Application
APP_URL=http://localhost:5000      # Public app URL
```

---

## Key Design Patterns

### 1. MVC (Model-View-Controller)
- **Model** = Prisma schema (database)
- **View** = Frontend HTML/CSS (what user sees)
- **Controller** = Express controllers (logic)

### 2. Middleware Chain
```
Request → Route → Middleware (auth) → Controller → Service → Database → Response
```

### 3. Non-Blocking Background Tasks
```javascript
// Don't block user while sending email
checkBudget(userId).catch(err => log error)
res.json(data)  // Returns immediately
```

### 4. Error Handling Pattern
```javascript
try {
  // Do something
  const result = await operation()
  res.json(result)
} catch (err) {
  // Log error
  console.error('Error:', err)
  // Send error response
  res.status(500).json({ message: err.message })
}
```

### 5. Data Validation
```javascript
// Always validate at entry point (controller)
if (!email || !password) {
  return res.status(400).json({ message: 'Missing fields' })
}

// Always filter by userId (multi-tenancy security)
const data = await prisma.transaction.findMany({
  where: { userId: req.user.id }
})
```

---

## Summary

You now understand:

✅ **Frontend**: HTML/CSS/JavaScript calling backend APIs  
✅ **Backend**: Express.js handling requests and calling services  
✅ **Database**: PostgreSQL storing data with Prisma as bridge  
✅ **Authentication**: JWT tokens and bcrypt hashing  
✅ **AI**: Groq API for intelligent categorization  
✅ **Email**: SendGrid for alerts  
✅ **OAuth**: Google login via Passport.js  

Everything connects through **HTTP requests and responses**, with the **token** being the key that unlocks private data for each user.

---

## Next Steps to Learn More

1. **Read the code files** mentioned in each section
2. **Try adding a feature**:
   - New transaction field?
   - Different budget frequency?
   - New email alert?
3. **Trace a complete flow** from frontend to database
4. **Modify the database schema** in `prisma/schema.prisma`
5. **Add a new API endpoint** following the MVC pattern

The best way to learn is by **doing**! 🚀
