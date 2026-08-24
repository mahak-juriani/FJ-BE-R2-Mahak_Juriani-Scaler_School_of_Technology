# Finance Tracker - System Design Document

> A comprehensive system design guide for a full-stack AI-powered personal finance management application. This document teaches system design from scratch and covers all aspects of the application architecture, design decisions, and interview questions.

---

## Table of Contents

1. [System Overview](#system-overview)
2. [Functional Requirements](#functional-requirements)
3. [Non-Functional Requirements](#non-functional-requirements)
4. [System Constraints](#system-constraints)
5. [High-Level Architecture](#high-level-architecture)
6. [Detailed Component Design](#detailed-component-design)
7. [Database Design](#database-design)
8. [API Design](#api-design)
9. [Scalability Strategy](#scalability-strategy)
10. [Security & Privacy](#security--privacy)
11. [Interview Questions](#interview-questions)
12. [Trade-offs & Decisions](#trade-offs--decisions)
13. [Edge Cases & Error Handling](#edge-cases--error-handling)

---

## System Overview

### What is Finance Tracker?

Finance Tracker is a multi-tenant web application that helps users manage their personal finances with AI assistance. It automatically categorizes expenses, suggests budgets, and generates financial insights using machine learning.

### Key Value Propositions

1. **Automatic Categorization** - AI-powered expense classification (95%+ accuracy)
2. **Smart Budgeting** - ML-driven budget recommendations based on spending history
3. **Financial Insights** - Personalized analysis and recommendations
4. **Multi-tenancy** - Each user has isolated, secure access to their data
5. **Real-time Tracking** - Instant transaction logging and balance updates

### Users & Use Cases

**Primary Users:**
- Individual consumers managing personal finances
- Budget-conscious savers
- Investment trackers

**Use Cases:**
1. User logs income/expense → System auto-categorizes → User sees categorized transaction
2. User imports CSV → AI detects categories for each row → Bulk transactions created
3. User views dashboard → Sees spending by category, total saved, trends
4. User wants budgets → AI recommends based on 3-month history → User sets/approves
5. User gets alerts → Budget exceeded/savings milestone reached

---

## Functional Requirements

### 1. Authentication & Authorization

**FR1.1**: Users can register with email/password
- Passwords hashed with bcrypt (10 salt rounds)
- Email validation required
- Password strength requirements enforced

**FR1.2**: Users can login with credentials
- JWT token issued on successful login (7 days expiration)
- Token stored in localStorage on frontend
- Token sent in Authorization header for all requests

**FR1.3**: Users can login with Google OAuth
- Google 2.0 flow supported
- Account linking for existing users
- Social login creates account if doesn't exist

**FR1.4**: Session management
- JWT tokens validated on every request
- Expired tokens rejected (401 Unauthorized)
- Token refresh mechanism (can be added)

**FR1.5**: Data isolation
- Every query filters by userId
- Users can only access their own data
- No cross-user data visibility

### 2. Transaction Management

**FR2.1**: Create transactions
- Users add income or expense transactions
- Required fields: amount, date, type (INCOME/EXPENSE)
- Optional fields: description, category, receipt image
- Supports multiple currencies

**FR2.2**: Read transactions
- List all user transactions with pagination (limit: 100)
- Filter by: type, category, date range, currency
- Sort by date, amount (ascending/descending)
- Get transaction details by ID

**FR2.3**: Update transactions
- Modify amount, description, category, date
- Cannot change transaction type (prevents data manipulation)
- Recalculates budget progress on update

**FR2.4**: Delete transactions
- Soft delete not required (hard delete acceptable)
- Updates budget calculations after deletion
- Triggers budget alert re-check

**FR2.5**: CSV import
- Bulk upload transactions from CSV
- Auto-detects type (INCOME/EXPENSE) from description
- Auto-categorizes using AI
- Progress tracking for large imports

**FR2.6**: Receipt uploads
- Store receipt images with transactions
- Support JPG, PNG formats
- Stored on server's filesystem (can be S3 later)
- Display receipt URL in transaction details

### 3. Category Management

**FR3.1**: Default categories
- System provides default categories (Food & Dining, Transport, etc.)
- Different categories for INCOME vs EXPENSE
- Cannot delete default categories

**FR3.2**: Custom categories
- Users can create custom categories
- Categories scoped to user (multi-tenancy)
- Can be used in budgets and transactions

**FR3.3**: Category operations
- List user's categories
- Update category name
- Delete custom categories (soft delete recommended)

### 4. Budget Management

**FR4.1**: Category budgets
- Set spending limit for specific category
- Limit scoped to month/year
- Only one budget per user/category/month/year
- Upsert logic (create if not exists, update if exists)

**FR4.2**: Overall budgets
- Set total monthly spending limit (across all categories)
- Stored with NULL categoryId in database
- Takes precedence in alerts

**FR4.3**: Budget tracking
- Calculate spent amount per category per month
- Compare against limit
- Calculate remaining budget
- Progress percentage (spent / limit * 100)

**FR4.4**: Budget alerts
- Alert when 80% of budget reached
- Alert when budget exceeded
- Send email notifications
- One alert per threshold per month

**FR4.5**: Budget management
- Create/update budgets
- View budget progress with visual indicators
- Delete budgets
- Bulk budget recommendations from AI

### 5. AI-Powered Features

**FR5.1**: Expense categorization
- Given transaction description → suggest category
- Returns category name + confidence score
- Fallback to manual selection if low confidence
- Supports custom categories

**FR5.2**: Type & category detection
- CSV import → auto-detect INCOME vs EXPENSE
- Auto-categorize based on description
- Multi-level matching (exact → partial → fuzzy)

**FR5.3**: Budget recommendations
- Analyze last 3 months of spending
- Suggest budget per category
- Include reasoning (e.g., "averaged ₹4,800")
- Factor in recurring expenses

**FR5.4**: Financial insights
- Generate personalized financial health report
- Analyze spending patterns, trends, anomalies
- Provide actionable recommendations
- Monthly savings rate calculation

### 6. Dashboard & Analytics

**FR6.1**: Dashboard summary
- Total income (month)
- Total expenses (month)
- Net savings (income - expenses)
- Savings rate percentage

**FR6.2**: Category breakdown
- Pie chart: spending distribution by category
- Percentage of total for each category
- Sortable by amount

**FR6.3**: Trends
- Month-over-month comparison
- Spending trends by category
- Identify increasing/decreasing patterns

**FR6.4**: Recent transactions
- Show latest 10 transactions
- Quick access to most recent activity

### 7. Investment Tracking

**FR7.1**: Add investments
- Track investment positions (stocks, mutual funds, crypto)
- Store: name, amount, date

**FR7.2**: View portfolio
- List all investments
- Portfolio value (sum of all investments)
- Investment breakdown

### 8. Recurring Expenses

**FR8.1**: Create recurring expenses
- Define subscription/recurring payment
- Set: name, amount, frequency (daily/weekly/monthly/yearly)
- Track next due date
- Mark as active/inactive

**FR8.2**: Manage recurring expenses
- List user's recurring expenses
- Update payment details
- Delete recurring expense
- Toggle active/inactive status

**FR8.3**: Recurring in recommendations
- Include recurring expenses in budget recommendations
- Factor into financial insights
- Show upcoming due dates

### 9. Profile & Preferences

**FR9.1**: User profile
- View/edit user name, email
- View account creation date
- Display user currency preference

**FR9.2**: Preferences
- Currency selection (INR, USD, EUR, etc.)
- Notification preferences
- Theme preferences (light/dark mode)

---

## Non-Functional Requirements

### 1. Performance (Speed)

**NFR1.1**: Response Time
- API endpoints: < 200ms (p50), < 500ms (p99)
- Dashboard load: < 1 second
- Transaction creation: < 300ms (including AI inference)
- Pagination: 25 items per page default (max 100)

**NFR1.2**: Database Query Optimization
- Index on (userId, date) for range queries
- Index on (userId, categoryId) for filtering
- Index on (userId, type) for transaction type filtering
- Use EXPLAIN ANALYZE to verify query plans

**NFR1.3**: AI Latency
- Groq LLaMA inference: 50-200ms
- Batch requests for CSV import (process 10 at a time)
- Cache category list in memory to avoid repeated DB hits

**NFR1.4**: Frontend Performance
- Lazy load dashboard sections
- Virtual scrolling for transaction lists
- Debounce search/filter inputs (300ms)
- Progressive enhancement (works without JavaScript)

### 2. Scalability (Handling Growth)

**NFR2.1**: Horizontal Scalability
- Stateless API servers (can run multiple instances)
- Load balanced across instances
- No session state in server memory
- JWT tokens allow request routing to any server

**NFR2.2**: Database Scalability
- PostgreSQL with Neon auto-scaling
- Read replicas for analytics queries (future)
- Pagination prevents full-table scans
- Archive old transactions (yearly) in separate table (future)

**NFR2.3**: User Scalability
- Support 1M+ users
- Multi-tenancy isolation (userId filter on all queries)
- Fair use policies (rate limiting per user)
- Resource quotas (max transactions per user: 1M)

**NFR2.4**: Data Volume Scalability
- Transaction volume: 1M transactions/day
- Each transaction: ~500 bytes (metadata + indexes)
- 1M users × 1000 avg transactions = 1B records
- Estimated DB size: 500GB (indexes included)

### 3. Reliability (Availability & Resilience)

**NFR3.1**: Availability
- Target: 99.9% uptime (four 9s)
- Acceptable downtime: ~45 minutes/month
- Graceful degradation if AI service unavailable
- Health check endpoints (/health, /health/db)

**NFR3.2**: Error Handling
- All endpoints return appropriate HTTP status codes
- Never expose internal errors to user
- Retry logic for external APIs (Groq, SendGrid)
- Exponential backoff: 1s, 2s, 4s, 8s (max 3 retries)

**NFR3.3**: Data Durability
- PostgreSQL ACID guarantees
- Daily automated backups
- Point-in-time recovery (30 days retention)
- Transaction logs for audit trail

**NFR3.4**: Fault Tolerance
- AI service unavailable → Accept transaction without categorization
- Email service down → Log error, retry async
- Database connection lost → Return 503 Service Unavailable
- Timeout on external APIs (30 seconds)

### 4. Security

**NFR4.1**: Authentication
- Passwords hashed with bcrypt (10 salt rounds, ~50ms per hash)
- JWT tokens signed with HS256
- Tokens contain: userId, iat (issued at), exp (expiration)
- No sensitive data in JWT payload

**NFR4.2**: Authorization
- Every database query includes userId filter
- No role-based access (all users equal permissions)
- Can add future: admin accounts, premium tiers

**NFR4.3**: Data Protection
- Passwords never logged or exposed
- API responses don't include password hashes
- Sensitive data encrypted at rest (TLS in transit)
- HTTPS enforced in production

**NFR4.4**: API Security
- CORS configured to allow frontend domain only
- Rate limiting: 100 requests/minute per user
- Request validation on all inputs
- SQL injection prevented via Prisma ORM
- XSS prevention via Content Security Policy header

**NFR4.5**: OAuth Security
- Google OAuth 2.0 code flow (not implicit)
- State parameter validates request authenticity
- Redirect URI whitelisted
- Refresh tokens handled securely

### 5. Maintainability & Observability

**NFR5.1**: Code Quality
- Consistent naming: camelCase for functions/vars
- Error logging with context (user, action, timestamp)
- Structured logging (JSON format for parsing)
- No console.log in production (use proper logger)

**NFR5.2**: Monitoring
- Application metrics: request rate, latency, errors
- Database metrics: query time, connection count
- AI service metrics: latency, error rate, cost
- Alert thresholds: >5% error rate, >1s latency

**NFR5.3**: Debugging & Logs
- Log all API requests (method, path, status, duration)
- Log all database operations (query, parameters, duration)
- Log all external API calls (request, response, latency)
- Log all errors with stack traces
- Retention: 30 days of logs

**NFR5.4**: Deployability
- Zero-downtime deployments via blue-green
- Automatic database migrations
- Feature flags for gradual rollout
- Rollback mechanism for failed deployments

### 6. Maintainability

**NFR6.1**: Code Organization
- Separate concerns: routes, controllers, services
- DRY principle: extract common logic to services
- Single responsibility: one controller per entity
- Testability: services injectable, no global state

**NFR6.2**: Documentation
- API documentation with examples
- Database schema documented
- Environment variables documented
- Deployment procedures documented

---

## System Constraints

### Business Constraints

**BC1**: Cost Optimization
- Groq AI: ~₹0.0002 per request (vs ₹10+ for GPT-4)
- PostgreSQL: Neon serverless (pay per use)
- Application hosting: Render free tier → paid tier

**BC2**: Time to Market
- MVP in weeks, not months
- Use existing services (Groq, SendGrid, Neon)
- Avoid building from scratch

**BC3**: Compliance
- PII stored: names, emails, financial data
- Must comply with data privacy regulations
- User data deletion on account closure
- No third-party data sharing without consent

### Technical Constraints

**TC1**: Technology Stack Lock-in
- Node.js/Express (already chosen)
- PostgreSQL (no migration to other databases)
- Groq API (AI provider locked)
- Render (deployment platform)

**TC2**: Database Constraints
- PostgreSQL 14+ required
- No distributed database (single region)
- No sharding initially (monolithic DB)
- Decimal(12,2) precision for amounts (max ₹99,99,999.99)

**TC3**: File Storage Constraints
- Receipt images stored on local filesystem
- No S3/cloud storage initially
- Max file size: 5MB per receipt
- Max receipts per transaction: 1

**TC4**: Concurrency Constraints
- No distributed locks (single server initially)
- Race conditions: simultaneous budget updates
- Solution: Database constraints (unique index) + application retry logic

### Scope Constraints

**SC1**: Out of Scope (Not building)
- Mobile app (web only, responsive)
- Offline functionality
- Real-time collaboration
- Data export to Excel/PDF
- Scheduled transactions (coming later)
- Bill splitting
- Cryptocurrency price feeds

**SC2**: Phased Rollout
- Phase 1: Basic transactions + categorization
- Phase 2: Budgets + alerts
- Phase 3: Insights + recurring expenses
- Phase 4: Investments + portfolio tracking

---

## High-Level Architecture

### System Components

```
┌────────────────────────────────────────────────────────────┐
│                  Frontend (Browser)                         │
│        HTML5 + CSS3 + Vanilla JavaScript                   │
│  ├─ Login page (index.html)                                │
│  ├─ Dashboard (dashboard.html)                             │
│  └─ UI Components (forms, charts, tables)                  │
└────────────────────┬─────────────────────────────────────┘
                     │ HTTPS REST API
                     │ (Fetch API)
┌────────────────────▼─────────────────────────────────────┐
│          API Layer (Express.js on Node.js)                │
│  ├─ Routes (10+ route files)                              │
│  ├─ Controllers (10+ controller files)                    │
│  ├─ Middleware (auth, error handling, CORS)              │
│  └─ Services (business logic, external integrations)      │
└────────────────────┬─────────────────────────────────────┘
                     │ Prisma ORM
┌────────────────────▼─────────────────────────────────────┐
│       Data Layer (PostgreSQL Database)                    │
│  ├─ Users (10K+ users)                                    │
│  ├─ Transactions (1M+ transactions)                       │
│  ├─ Budgets, Categories, Investments                      │
│  ├─ RecurringExpenses                                     │
│  └─ Indexes (userId-based, date-based)                    │
└────────────────┬──────────────────────┬──────────────────┘
                 │                      │
    ┌────────────▼──────┐   ┌──────────▼──────────┐
    │  Groq AI API      │   │  Google OAuth API   │
    │  (LLaMA 3.3 70B)  │   │  (for login)        │
    │  (Inference)      │   │                     │
    └───────────────────┘   └─────────────────────┘
```

### Request-Response Flow Example: Create Transaction

```
1. User fills form → clicks "Add Transaction"
2. Frontend JavaScript:
   - Validates input (amount, date, type)
   - Creates request body
   - Adds JWT token to Authorization header
   - POST /api/transactions (JSON)
   
3. Express Router:
   - Matches route to transactionRoutes.js
   - Routes to transactionController.create()
   
4. Auth Middleware:
   - Extracts token from header
   - Verifies signature (HS256)
   - Checks expiration
   - Sets req.user = { id, iat, exp }
   - Proceeds to controller
   
5. Transaction Controller:
   - Validates required fields
   - Checks category ownership (if provided)
   - Calls Groq API if no category provided:
     POST https://api.groq.com/v1/chat/completions
     - Prompt: "Categorize this: ${description}"
     - Model: llama-3.3-70b-versatile
     - Max tokens: 10
     - Response: "Food & Dining"
   - Matches AI response to category in DB
   
6. Data Layer (Prisma):
   - Creates Transaction record:
     INSERT INTO "Transaction" (id, userId, amount, date, type, categoryId, description, createdAt)
     VALUES (..., req.user.id, ..., NOW())
   - Returns created transaction with relations
   
7. Budget Service (Async, non-blocking):
   - Gets all expenses this category/month
   - Compares against budget limit
   - If threshold reached (80%) → send email alert
   
8. Response:
   - Controller returns 201 Created
   - Body: { id, userId, amount, date, type, categoryId, description, category: {...} }
   - Frontend receives and updates transaction list UI
   
9. Latency: ~300ms total
   - API routing: 1ms
   - Auth middleware: 5ms
   - DB insert: 20ms
   - Groq API call: 150ms
   - Budget check async: continues in background
   - Response to client: 26ms
   
Total visible latency: 200-250ms (AI call is 50-200ms of that)
```

### Deployment Architecture

```
┌────────────────────────────────────────┐
│  GitHub Repository (source code)       │
│  └─ main branch (production)           │
└────────────┬─────────────────────────┘
             │ git push (webhook)
┌────────────▼─────────────────────────┐
│  Render (Application Server)          │
│  ├─ Instance 1: Node.js + Express    │
│  └─ Instance N: Node.js + Express    │
│  (Auto-scales based on load)         │
└────────────┬─────────────────────────┘
             │ TCP Port 5000
┌────────────▼─────────────────────────┐
│  Load Balancer (Render built-in)      │
│  (Routes requests to healthy instances)
└────────────┬─────────────────────────┘
             │ HTTPS (TLS 1.3)
┌────────────▼─────────────────────────┐
│  CDN / Reverse Proxy                  │
│  (Cache static files)                 │
└────────────┬─────────────────────────┘
             │ Users
┌────────────▼─────────────────────────┐
│  Browsers (Chrome, Safari, Firefox)   │
│  + Mobile browsers                    │
└─────────────────────────────────────┘

Database:
┌────────────────────────────────────┐
│  Neon PostgreSQL (Serverless)       │
│  ├─ Primary: read + write           │
│  ├─ Auto-scaling: 0.5 - 4 compute  │
│  └─ Backups: automated daily        │
└────────────────────────────────────┘

External Services:
┌────────────────┐  ┌────────────────┐
│  Groq API      │  │  SendGrid       │
│  (AI)          │  │  (Email)        │
└────────────────┘  └────────────────┘
```

---

## Detailed Component Design

### Authentication Flow

**Registration Flow**
```
POST /api/auth/register
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123"
}

1. Validate email format (regex)
2. Check if email already exists (query DB)
3. Hash password with bcrypt (10 salt rounds, ~50ms)
4. Create user record:
   - id: UUID v4
   - provider: "LOCAL"
   - createdAt: NOW()
5. Generate JWT token:
   - Payload: { userId, iat, exp }
   - Secret: env.JWT_SECRET (32+ chars)
   - Algorithm: HS256
   - Expiration: 7 days (604800 seconds)
6. Return 201 Created with token
```

**Login Flow**
```
POST /api/auth/login
{
  "email": "john@example.com",
  "password": "SecurePass123"
}

1. Find user by email
2. If not found → 401 Unauthorized
3. Compare submitted password with hash:
   - bcrypt.compare(password, user.password)
   - Returns true/false
4. If match fails → 401 Unauthorized
5. If match succeeds:
   - Generate JWT token
   - Return 200 OK with token
6. Frontend stores token in localStorage
```

**OAuth Flow (Google)**
```
1. User clicks "Login with Google"
2. Frontend redirects to /api/auth/google
3. Passport middleware initiates Google OAuth 2.0:
   - Redirects to accounts.google.com
   - Requests: email, profile, openid
   - State parameter for CSRF protection
4. User logs in with Google account (if not already)
5. Google redirects to /api/auth/google/callback?code=XXX&state=XXX
6. Backend exchanges code for access token:
   - POST https://oauth2.googleapis.com/token
   - Includes: code, client_id, client_secret, redirect_uri
   - Response: access_token, id_token, refresh_token
7. Backend verifies state parameter (prevents CSRF)
8. Backend decodes id_token to extract:
   - googleId
   - email
   - name
9. Check if user exists by googleId:
   - If exists: generate JWT for that user
   - If not exists: create new user with googleId, generate JWT
10. Redirect to frontend with token in URL hash
11. Frontend extracts token and stores in localStorage
```

**Request with Token**
```
GET /api/transactions
Headers: {
  "Authorization": "Bearer eyJhbGc..."
}

1. Express routing matches /api/transactions
2. Auth middleware runs:
   - Extract token from header
   - Verify JWT signature (HS256)
   - Decode payload: { userId, iat, exp }
   - Check expiration: if exp < NOW → 401
   - Set req.user = { id: userId, ...}
3. Controller receives request with req.user populated
4. All database queries filter by req.user.id
```

---

### Transaction Service (Core Business Logic)

**Create Transaction**

```javascript
// Input validation
- amount: required, number, > 0 (or negative for refunds)
- date: required, valid date, not in future
- type: required, one of [INCOME, EXPENSE]
- description: optional, string, max 500 chars
- categoryId: optional, must belong to user
- currency: optional, defaults to INR

// Processing
1. Validate input
2. Check category ownership (if provided)
3. Create transaction record in DB (with userId filter)
4. If category not provided and type is EXPENSE:
   - Call Groq API to suggest category
   - Match response to category in DB (with matching logic)
   - Update transaction with suggested category
5. Trigger async budget checks (non-blocking):
   - Check category budget (if categoryId set)
   - Check overall budget
   - Send alert emails if thresholds reached

// Response
HTTP 201 Created
{
  "id": "uuid",
  "userId": "uuid",
  "amount": "1500.00",
  "date": "2024-01-15T00:00:00Z",
  "type": "EXPENSE",
  "description": "Lunch at restaurant",
  "categoryId": "uuid",
  "currency": "INR",
  "category": {
    "id": "uuid",
    "name": "Food & Dining",
    "type": "EXPENSE"
  },
  "createdAt": "2024-01-15T10:30:00Z"
}
```

**List Transactions (Pagination)**

```
GET /api/transactions?page=2&limit=25&type=EXPENSE&category=food&from=2024-01-01&to=2024-01-31

Query processing:
1. Parse query parameters
2. Build WHERE clause:
   - userId = req.user.id (always)
   - type = query.type (if provided)
   - categoryId = query.categoryId (if provided)
   - date >= query.from AND date < query.to (if provided)
3. Calculate pagination:
   - page = max(1, parseInt(page) || 1)
   - limit = max(1, min(100, parseInt(limit) || 25))
   - skip = (page - 1) * limit
4. Execute query:
   SELECT * FROM "Transaction"
   WHERE userId = $1 AND [other filters]
   ORDER BY date DESC
   LIMIT $2 OFFSET $3
5. Count total records (for pagination metadata)
6. Return paginated response with metadata

Response:
{
  "data": [
    { transaction1 },
    { transaction2 },
    ...
  ],
  "pagination": {
    "page": 2,
    "limit": 25,
    "total": 1250,
    "hasNextPage": true,
    "totalPages": 50
  }
}

Why pagination?
- Prevents loading 1M records at once
- Reduces DB stress
- Faster response times
- Better UX with lazy loading
```

---

### AI Service (Groq Integration)

**Why Groq?**
- Latency: 50-200ms (10x faster than GPT-4)
- Cost: ₹0.0002 per request (10x cheaper)
- Model: 70B parameter LLaMA 3.3 (strong reasoning)
- Use case: Real-time categorization needed in request flow

**Expense Categorization**

```javascript
POST https://api.groq.com/v1/chat/completions
{
  "model": "llama-3.3-70b-versatile",
  "messages": [
    {
      "role": "user",
      "content": "You are a finance expert. Categorize this transaction description...\n\nAvailable categories: Food & Dining, Transport, Healthcare, Entertainment\n\nTransaction: Bought coffee at Starbucks\n\nRespond with ONLY the category name."
    }
  ],
  "max_tokens": 10,
  "temperature": 0.1  // Low temperature for deterministic results
}

Response:
{
  "choices": [
    {
      "message": {
        "content": "Food & Dining"
      }
    }
  ]
}

// Client-side processing
1. Parse response text
2. Try exact match: response.toLowerCase() === category.toLowerCase()
3. Try partial match: response includes category name
4. Try fuzzy: first 3 characters match
5. If no match: return error, user selects manually

Why multi-level matching?
- AI might return "Food" instead of "Food & Dining"
- AI might add punctuation: "Food & Dining."
- Human-friendly matching increases accuracy
```

**Budget Recommendations**

```
GET /api/ai/budget-recommendations

Algorithm:
1. Get current month/year
2. For each category:
   - Query expenses for last 3 months
   - Calculate average spending
   - Set recommended budget = average + 10% buffer
3. Prepare data for AI analysis
4. Call Groq with financial data:
   - Include: total income, total expenses, savings rate
   - Ask: "Based on this spending pattern, provide insights"
5. Parse response and combine with calculated recommendations
6. Return: [{ category, suggestedBudget, reasoning }, ...]

Why 3 months?
- Captures seasonal variation
- Enough data for trends
- Not too much history (plans change)
- Balances accuracy and recency
```

---

### Budget Service

**Budget Model Design**

```
Budget {
  id: UUID
  userId: UUID
  categoryId: UUID | NULL  ← Key design!
  limit: Decimal(12,2)
  month: Integer (1-12)
  year: Integer (2024+)
  createdAt: DateTime
  lastAlertAcknowledgedAt: DateTime?
  
  Unique constraint: (userId, categoryId, month, year)
}

Two budget types:
1. Category budget: categoryId != NULL
   - Limit applies only to that category
2. Overall budget: categoryId = NULL
   - Limit applies to all expenses combined
```

**Budget Calculation**

```javascript
// Get spending for a budget
function getSpentAmount(userId, budget, startDate, endDate) {
  const whereClause = {
    userId: userId,
    type: 'EXPENSE',
    date: { gte: startDate, lte: endDate }
  }
  
  // Key: if categoryId is NULL, don't filter by category
  if (budget.categoryId !== null) {
    whereClause.categoryId = budget.categoryId
  }
  
  return prisma.transaction.aggregate({
    _sum: { amount: true },
    where: whereClause
  })
}

// Example: Category budget
Budget: categoryId = "food-uuid", limit = 5000
Expenses in month:
- Starbucks (Food): 200
- Restaurant (Food): 1500
- Uber (Transport): 500
Spent = 1700 (only Food category)
Remaining = 3300

// Example: Overall budget
Budget: categoryId = NULL, limit = 10000
Expenses in month:
- Starbucks (Food): 200
- Restaurant (Food): 1500
- Uber (Transport): 500
- Movie ticket (Entertainment): 300
Spent = 2500 (all categories)
Remaining = 7500
```

**Alert Logic**

```javascript
async function checkBudgetAlert(userId, budgetId, currentMonth, currentYear) {
  const budget = await prisma.budget.findUnique({
    where: { id: budgetId },
    include: { category: true }
  })
  
  const spent = await getSpentAmount(userId, budget, monthStart, monthEnd)
  const percentageUsed = (spent / budget.limit) * 100
  
  // Alert at 80%
  if (percentageUsed >= 80 && percentageUsed < 100) {
    // Check if alert already sent this month
    if (!budget.lastAlertAcknowledgedAt || 
        !isSameMonth(budget.lastAlertAcknowledgedAt)) {
      // Send email
      await sendEmail({
        to: user.email,
        subject: `Budget Warning: ${budget.category.name || "Overall"}`,
        body: `You've spent ${percentageUsed.toFixed(1)}% of your ${budget.category.name} budget`
      })
      // Update timestamp
      await prisma.budget.update({
        where: { id: budgetId },
        data: { lastAlertAcknowledgedAt: new Date() }
      })
    }
  }
  
  // Alert at 100% (exceeded)
  if (percentageUsed > 100) {
    // Send urgent alert
    await sendUrgentAlert(...)
  }
}

Why this logic?
- Alert only once per threshold per month
- Prevents alert fatigue (10 emails per day)
- lastAlertAcknowledgedAt prevents duplicates
```

---

## Database Design

### Schema Analysis

**Users Table**
```
User {
  id: UUID (primary key)
    - Random UUID v4
    - Universally unique across system
    - Non-sequential (doesn't reveal user count)
  
  email: STRING (unique index)
    - User login identifier
    - Also: OAuth linking
    - Validates format with regex
  
  password: STRING? (nullable)
    - NULL for OAuth-only users
    - Hashed with bcrypt (never stored as plaintext)
    - Salt rounds: 10 (~50ms hashing time)
  
  googleId: STRING? (unique index)
    - Maps to Google's user ID
    - Used for OAuth linking
    - Allows user to have both email + Google login
  
  provider: STRING (enum: LOCAL, GOOGLE)
    - Tracks authentication method
    - Determines password field behavior
  
  currency: STRING (default: INR)
    - User's preferred currency
    - Used in API responses
    - Doesn't affect DB storage precision
  
  createdAt: TIMESTAMP
    - Audit trail
    - Could track: last login, last activity
}
```

**Transactions Table**
```
Transaction {
  id: UUID
  
  amount: DECIMAL(12, 2)
    - Precision requirement: Financial calculations
    - Range: 0.00 to 9,999,999.99 INR
    - Why DECIMAL not FLOAT?
      - Float: 0.1 + 0.2 = 0.30000000000000004
      - Decimal: 0.1 + 0.2 = 0.30 (exactly)
    - Database-side precision (not JavaScript)
  
  description: STRING?
    - User-provided text
    - Used for categorization
    - Max 500 characters recommended
  
  date: DATETIME
    - Transaction date (may differ from createdAt)
    - Allows backdating (e.g., import old CSV)
    - Not future-dated (validated)
  
  currency: STRING (default: INR)
    - Transaction-specific currency
    - Enables multi-currency tracking
    - No conversion (stored as-is)
  
  type: ENUM (INCOME, EXPENSE)
    - Categorizes transaction direction
    - Affects budget calculations
    - Income: positive amount
    - Expense: positive or negative (refunds)
  
  receiptUrl: STRING?
    - Path to uploaded receipt image
    - Example: /uploads/uuid-receipt.jpg
    - Optional (not all transactions have receipts)
  
  userId: UUID (foreign key)
    - References User.id
    - CRITICAL: Every query filters by userId
    - Prevents cross-user data leakage
  
  categoryId: UUID? (foreign key, nullable)
    - References Category.id
    - Optional (uncat categorized transactions allowed)
    - Allows partial categorization
  
  createdAt: DATETIME
    - When transaction was logged
    - Differs from date (which is transaction date)
    - Useful for: audit trail, recent activity
  
  Indexes:
  - (userId, date DESC) → list transactions in date order
  - (userId, type) → filter by income/expense
  - (userId, categoryId) → filter by category
  - (userId, createdAt DESC) → recent activity
}
```

**Budget Table**
```
Budget {
  id: UUID
  
  limit: DECIMAL(12, 2)
    - Monthly spending limit
    - Same precision as Transaction.amount
  
  month: INT (1-12)
    - Which month (1=January, 12=December)
    - Combined with year for unique period
  
  year: INT (2024+)
    - Which year
    - Enables historical budget tracking
  
  userId: UUID (FK)
    - Owner of budget
    - CRITICAL: Every query filters by userId
  
  categoryId: UUID? (FK, NULLABLE)
    - KEY DESIGN DECISION: Nullable for overall budgets
    - If NULL: budget applies to all expenses
    - If set: budget applies only to this category
    - Allows both types with single model
  
  createdAt: DATETIME
    - When budget was created
    - Enables budget history
  
  lastAlertAcknowledgedAt: DATETIME?
    - When user last saw/acknowledged alert
    - Prevents duplicate alerts in same month
    - If NULL: alert not sent yet
  
  Unique constraint: (userId, categoryId, month, year)
    - Prevents duplicate budgets
    - Allows multiple budgets if they differ in:
      - category (Food budget + Transport budget)
      - month (January budget + February budget)
    - Example duplicates prevented:
      - Two "Food & Dining" budgets for Jan 2024 (same user)
      - One "Food" budget + one overall budget still OK
}
```

**Category Table**
```
Category {
  id: UUID
  
  name: STRING
    - User-friendly name
    - Examples: "Food & Dining", "Transportation"
  
  type: ENUM (INCOME, EXPENSE)
    - Whether income or expense category
    - INCOME: "Salary", "Freelance", "Investment returns"
    - EXPENSE: "Food", "Transport", "Healthcare"
  
  userId: UUID (FK)
    - Owner of category
    - Every query filters by userId
    - Allows custom categories per user
  
  createdAt: DATETIME
    - Audit trail
  
  Indexes:
  - (userId, type) → get all income categories
  - (userId, name) → search by name
}
```

**RecurringExpense Table**
```
RecurringExpense {
  id: UUID
  
  name: STRING
    - Display name (Netflix subscription)
  
  amount: DECIMAL(12, 2)
    - Each occurrence amount
  
  currency: STRING (default: INR)
  
  type: ENUM (INCOME, EXPENSE)
    - Default: EXPENSE
    - Can be INCOME (recurring salary)
  
  frequency: ENUM (DAILY, WEEKLY, MONTHLY, YEARLY)
    - How often it recurs
    - Affects calculation
  
  isActive: BOOLEAN (default: true)
    - Pause/unpause recurring expense
    - Soft delete via isActive = false
  
  nextDueDate: DATETIME
    - When next payment is due
    - Used for:
      - Reminders
      - Budget calculations
      - Financial planning
  
  userId: UUID (FK)
  categoryId: UUID? (FK)
  
  Indexes:
  - (userId, isActive) → get active recurring expenses
  - (userId, nextDueDate) → upcoming due dates
}
```

**Investment Table**
```
Investment {
  id: UUID
  
  name: STRING
    - Investment name (Apple stock, Mutual fund)
  
  amount: DECIMAL(12, 2)
    - Current value
    - Could be enhanced: quantity + price/unit
  
  date: DATETIME
    - When investment was made or updated
  
  userId: UUID (FK)
  createdAt: DATETIME
}
```

### Index Strategy

**Primary Indexes (Required)**
```sql
-- Foreign key constraints (automatic)
CREATE INDEX idx_transaction_userId ON "Transaction"(userId);
CREATE INDEX idx_transaction_categoryId ON "Transaction"(categoryId);

-- Multi-user filtering is CRITICAL for performance
-- Most queries: "get transactions for user X in date range"
CREATE INDEX idx_transaction_userId_date ON "Transaction"(userId, date DESC);

-- Category filtering (second most common)
CREATE INDEX idx_transaction_userId_categoryId ON "Transaction"(userId, categoryId);

-- Type filtering (expenses vs income)
CREATE INDEX idx_transaction_userId_type ON "Transaction"(userId, type);

-- Similar for budgets
CREATE INDEX idx_budget_userId ON "Budget"(userId);
CREATE INDEX idx_budget_userId_categoryId ON "Budget"(userId, categoryId);
```

**Why This Index Strategy?**
- Lead with userId (filter to one user's data first)
- Then add commonly filtered columns (date, categoryId, type)
- Composite indexes faster than multiple single-column indexes
- Covers most common queries without table scan

**Query Examples**

```sql
-- Query: List expenses for user in Jan 2024, sorted by date
SELECT * FROM "Transaction"
WHERE "userId" = $1 
  AND type = 'EXPENSE'
  AND date >= '2024-01-01' 
  AND date < '2024-02-01'
ORDER BY date DESC;
-- Uses: idx_transaction_userId_date

-- Query: Get spending by category for budget calculation
SELECT "categoryId", SUM(amount) as spent
FROM "Transaction"
WHERE "userId" = $1
  AND type = 'EXPENSE'
  AND date >= $2 AND date < $3
GROUP BY "categoryId";
-- Uses: idx_transaction_userId (partial), full table scan minimal

-- Query: Count active recurring expenses
SELECT COUNT(*) FROM "RecurringExpense"
WHERE "userId" = $1 AND "isActive" = true;
-- Uses: idx_recurringexpense_userId_isActive
```

---

(Continued in next section due to length...)

---

## API Design

### RESTful Principles

**Resource-Oriented URLs**
```
/api/transactions       ← Collection
/api/transactions/:id   ← Individual resource

Standard HTTP methods:
- GET    → Retrieve (safe, idempotent)
- POST   → Create (non-safe, non-idempotent)
- PUT    → Update (idempotent)
- DELETE → Remove (idempotent)
```

**Status Codes**
```
2xx Success:
- 200 OK                 → Successful GET/PUT
- 201 Created            → Successful POST (resource created)
- 204 No Content         → DELETE successful (no body)

4xx Client Error:
- 400 Bad Request        → Invalid input/malformed JSON
- 401 Unauthorized       → Missing/invalid token
- 403 Forbidden          → Authorized but no permission
- 404 Not Found          → Resource doesn't exist
- 422 Unprocessable Entity → Validation failed

5xx Server Error:
- 500 Internal Server Error  → Unexpected error
- 503 Service Unavailable    → Graceful degradation (AI service down)
```

**Error Response Format**
```json
{
  "message": "User-friendly error description",
  "code": "ERROR_CODE",
  "details": {
    "field": "description"
  }
}
```

### Core API Endpoints

**Transactions API**

```
POST /api/transactions
Create transaction
Request:
{
  "amount": 1500.50,
  "date": "2024-01-15",
  "type": "EXPENSE",
  "description": "Lunch",
  "categoryId": "uuid" (optional)
}

Response: 201 Created
{
  "id": "uuid",
  "amount": "1500.50",
  "date": "2024-01-15T00:00:00Z",
  "type": "EXPENSE",
  "description": "Lunch",
  "categoryId": "uuid",
  "category": { ... },
  "userId": "uuid",
  "currency": "INR",
  "createdAt": "2024-01-15T10:30:00Z"
}
```

**Budget API**

```
POST /api/budgets
Create or update budget (upsert)
Request:
{
  "categoryId": "uuid" (null for overall budget),
  "limit": 5000,
  "month": 1,
  "year": 2024
}

Response: 201 Created or 200 OK
{
  "id": "uuid",
  "limit": "5000.00",
  "categoryId": "uuid",
  "month": 1,
  "year": 2024,
  "category": { "name": "Food & Dining", ... },
  "createdAt": "2024-01-15T10:30:00Z"
}
```

**AI Features API**

```
POST /api/ai/categorize-expense
Auto-categorize transaction description
Request:
{
  "description": "Bought groceries at Whole Foods"
}

Response:
{
  "category": "Food & Dining",
  "confidence": 0.95,
  "categoryId": "uuid"
}
```

---

## Scalability Strategy

### Horizontal Scaling (Multiple Servers)

**Current State**
```
Single Render instance + PostgreSQL
- Can handle: ~100 concurrent users
- Throughput: ~1000 req/second
- Bottleneck: CPU (Node.js single-threaded)
```

**Scale to 10K Users**

```
1. Run multiple Node.js instances (load balanced)
   - Render auto-scales to 5 instances
   - Load balancer distributes traffic
   - Each instance stateless (JWT in request)

2. Stateless design (already implemented)
   - No server-side sessions
   - JWT tokens contain all info
   - Any server can handle any request

3. Results:
   - 5x throughput: 5000 req/second
   - Cost: Proportional to instances
   - Zero-downtime deployments (blue-green)
```

### Database Scaling

**Current Bottleneck: Single PostgreSQL Instance**

**Option 1: Read Replicas (Medium term)**
```
Master DB (write) + 3 Read Replicas
- Analytics queries → Read replicas
- Real-time updates → Master
- Replication lag: ~100ms
- Cost: 4x database cost
- Complexity: Query routing logic
```

**Option 2: Caching Layer (Recommended)**
```
Add Redis cache:
- Cache user's category list (rarely changes)
- Cache dashboard summary (5-minute TTL)
- Cache budget progress (1-minute TTL)
- Cache frequently accessed transactions

Results:
- 90% reduction in DB queries
- Faster response times (Redis: 1-5ms vs DB: 20-100ms)
- Cost: ~$20/month Redis tier
```

**Option 3: Database Sharding (Long term, not recommended yet)**
```
Shard by userId:
- User 1-100K → Shard A
- User 100K-200K → Shard B
- User 200K+ → Shard C

Challenges:
- Complex joins across shards
- Operational complexity
- Migration effort
- Query routing required

Wait until >1M users before sharding
```

### Transaction Volume Scaling

**Current: 1M transactions/month**

**Archive Old Data (After 2 years)**
```
Archive table: Transaction_Archive_2022
- Move transactions older than 2 years
- Keeps main table small
- Enables fast queries on recent data
- Queries can UNION with archive if needed
```

**Pagination (Already Implemented)**
```
Max 100 items per request
- Prevents loading millions of records
- Forces clients to paginate
- Reduces memory usage
```

### API Scaling

**Rate Limiting (Recommended)**
```
Per user:
- 100 requests/minute
- 10,000 requests/day
- Prevents abuse
- Fair usage enforcement

Implementation:
- Redis + sliding window counter
- Return 429 Too Many Requests
```

**Batch Operations (For CSV)**
```
Instead of:
- 10,000 sequential API calls
- Each: 300ms = 50 minutes total

Implement:
- Bulk endpoint: POST /api/transactions/bulk
- Process in batches of 100
- Async processing with job queue
- Progress via webhook/polling
```

---

## Security & Privacy

### Authentication Security

**Password Hashing**
```
bcrypt with 10 salt rounds:
- Each hash takes ~50ms
- Brute-force attack (100K attempts): ~1.4 hours
- Salts prevent rainbow table attacks
- Different salt per password

Never:
- Store plaintext passwords
- Use MD5, SHA1, SHA256 (too fast, no salt)
- Log passwords
- Send in emails
```

**JWT Security**
```
Token structure: header.payload.signature

header: {
  "alg": "HS256",
  "typ": "JWT"
}

payload: {
  "userId": "uuid",
  "iat": 1705347000,  ← issued at
  "exp": 1706038200   ← expires at (7 days)
}

signature: HMACSHA256(header + payload, secret)

Security:
- Secret: 32+ random characters
- Only server can verify (symmetric HS256)
- Cannot be tampered (signature checks)
- Expires after 7 days
- No sensitive data in payload (encoded, not encrypted)
```

**Session Management**
```
No server-side sessions:
- Stateless = scalable
- JWT in Authorization header
- Frontend stores token in localStorage
- Token sent on every request

Logout:
- Remove token from frontend localStorage
- Token still valid on server until expiration
- Add to blacklist (optional, for immediate logout):
  - Redis set: blocked_tokens
  - Check on every request
```

### Authorization

**Multi-Tenancy Isolation**
```javascript
// CRITICAL PATTERN: Every query must filter by userId
const transactions = await prisma.transaction.findMany({
  where: {
    userId: req.user.id,  // ← ALWAYS REQUIRED
    type: 'EXPENSE'
  }
})

// NEVER:
const transactions = await prisma.transaction.findMany({
  where: { type: 'EXPENSE' }  // WRONG! Returns all users' transactions
})

// Defense in depth:
1. Middleware validates JWT → sets req.user.id
2. Every controller uses req.user.id
3. Database schema enforces relations
4. Prisma generates type-safe queries
```

### Data Protection

**In Transit**
```
- HTTPS/TLS 1.3 enforced
- Certificates auto-renewed
- Perfect forward secrecy (ephemeral keys)
```

**At Rest**
```
- Database passwords: hashed
- API keys: encrypted in env
- Sensitive fields: consider encrypting (future enhancement)
```

**Data Deletion**
```
When user deletes account:
- Delete all transactions
- Delete all budgets
- Delete all categories
- Delete user record
- Soft delete first 30 days (recover option)
- Hard delete after 30 days

Implements GDPR right to be forgotten
```

### Input Validation

**Fields Validated**
```javascript
// Transaction creation
if (amount === undefined || amount === null || !type || !date) {
  return 400 Bad Request  ← type checking
}

if (type === 'INCOME' && parsedAmount < 0) {
  return 400 Bad Request  ← business rule
}

// Category ownership (prevent using other user's category)
const category = await prisma.category.findUnique({
  where: { id: categoryId }
})
if (!category || category.userId !== req.user.id) {
  return 400 Bad Request  ← ownership check
}
```

**SQL Injection Prevention**
```
Prisma ORM prevents SQL injection:
- Parameterized queries
- Type-safe (Prisma generates types)

// Safe: Prisma handles parameterization
await prisma.transaction.findMany({
  where: { description: userInput }  ← Safe!
})

// Would be vulnerable with string concatenation:
const query = `SELECT * FROM Transaction WHERE description = '${userInput}'`
// If userInput = "'; DROP TABLE User; --"
// Query becomes: "... WHERE description = ''; DROP TABLE User; --'"
// Disaster!
```

**XSS Prevention**
```
Content Security Policy header:
- Only allow scripts from same origin
- Disallow inline scripts
- Prevent click-jacking

Frontend:
- Never use innerHTML with user input
- Use textContent instead
- Framework auto-escapes (React, Vue)
```

### API Security

**CORS Configuration**
```
Allow only frontend domain:
app.use(cors({
  origin: process.env.FRONTEND_URL,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}))

Prevents:
- Cross-origin requests from malicious sites
- Credentials sent to wrong domain
```

**Rate Limiting (Recommended)**
```
Per-user rate limit:
- 100 requests/minute
- 10,000 requests/day

Implementation:
- Redis counter with sliding window
- Return 429 Too Many Requests when exceeded
- Reset daily

Prevents:
- Brute-force attacks
- API abuse
- Resource exhaustion
```

---

## Interview Questions

### System Design Questions (What's Asked?)

#### 1. **High-Level Architecture**

**Q: Design a personal finance tracking app with AI categorization.**

Expected approach:
1. Clarify requirements (5 min)
   - Scale: 1M users? 1B transactions?
   - Features: Just tracking or insights?
   - Multi-device?
   - Real-time sync?

2. Identify key components (5 min)
   - Frontend (browser)
   - API (Express.js)
   - Database (PostgreSQL)
   - AI service (Groq)
   - Cache (Redis)

3. Database design (10 min)
   - Users, Transactions, Categories, Budgets, Investments
   - Explain schema choices
   - Justify decimal precision for money
   - Discuss nullable fields for budget flexibility

4. API design (5 min)
   - RESTful endpoints
   - Authentication (JWT)
   - Pagination
   - Error handling

5. Scalability (5 min)
   - Horizontal scaling (multiple servers)
   - Caching strategy
   - Database indexing
   - Rate limiting

6. Security (5 min)
   - Multi-tenancy isolation (userId filtering)
   - Password hashing
   - Data privacy

**Follow-up Questions:**
- How do you handle concurrent budget updates?
- What if AI service is down?
- How to handle high-volume transaction imports?
- How to prevent users seeing other users' data?

---

#### 2. **Database Design**

**Q: Design the database schema for budget management.**

Expected answer:
```
Create Budget table with:
- id (PK)
- userId (FK) - REQUIRED for multi-tenancy
- categoryId (FK, NULLABLE) - Key design!
  * NULL = overall budget
  * Set = category budget
- limit, month, year
- Unique(userId, categoryId, month, year)

Why nullable categoryId?
- Enables two budget types with one model
- Otherwise need separate tables
- More efficient queries

Example queries:
// Category budget: Food spending in Jan 2024
SELECT SUM(amount) FROM Transactions
WHERE userId = ? AND categoryId = 'food-id'
  AND date BETWEEN '2024-01-01' AND '2024-02-01'
  AND type = 'EXPENSE'

// Overall budget: All expenses in Jan 2024
SELECT SUM(amount) FROM Transactions
WHERE userId = ? AND categoryId IS NOT NULL  ← No category filter!
  AND date BETWEEN '2024-01-01' AND '2024-02-01'
  AND type = 'EXPENSE'
```

**Follow-up Questions:**
- How to optimize budget calculation queries?
- How to prevent duplicate budgets for same category/month?
- How to handle budget updates while transactions are being added?

---

#### 3. **Authentication & Security**

**Q: Design an authentication system for a multi-tenant app.**

Expected answer:

```
Multi-tenant constraints:
1. Authenticate user identity
2. Isolate each user's data
3. Prevent cross-user access

Solution:
1. Authentication:
   - Email/password with bcrypt hashing (10 rounds)
   - JWT tokens (HS256, 7-day expiration)
   - Google OAuth 2.0
   - Token in Authorization header

2. Authorization (per-request):
   - Middleware validates JWT signature
   - Extract userId from token
   - Attach to req.user
   - Set in context for all controllers

3. Data Isolation:
   - Every database query filters by req.user.id
   - Transactions: WHERE userId = $1 AND ...
   - Budgets: WHERE userId = $1 AND ...
   - Categories: WHERE userId = $1 AND ...

4. Defense in depth:
   - Middleware validation
   - Application-level checks
   - Database constraints (foreign keys)
   - Unique indexes per user

Defense example:
- User tries: GET /api/transactions/other-user-id
- Middleware validates JWT → req.user.id = user1-id
- Controller queries: WHERE userId = user1-id
- Never returns other-user-id's transactions
- Even if controller had bug, DB constraints prevent issues
```

**Follow-up Questions:**
- How to refresh expired JWT tokens?
- How to implement logout (token blacklist)?
- How to handle compromised JWT (token leakage)?
- Should passwords be salted differently per user? (YES, bcrypt auto-salts)

---

#### 4. **AI Integration**

**Q: How do you integrate AI for expense categorization in real-time?**

Expected answer:

```
Constraints:
- Must be fast (<500ms per request)
- Must be accurate (95%+)
- Must be cheap (not GPT-4)

Solution: Groq LLaMA 3.3 70B
- Latency: 50-200ms
- Cost: ₹0.0002/request (10x cheaper than GPT-4)
- Model: Strong reasoning capabilities

Flow:
1. User creates transaction without category
2. Frontend: POST /api/transactions
3. Controller checks if categoryId provided
4. If not, call Groq API:
   - Build prompt: "Categorize: ${description}"
   - Include available categories
   - Ask for category name only
   - Model: llama-3.3-70b-versatile
   - Max tokens: 10

5. Parse response:
   - Exact match: response === category name
   - Partial match: category name in response
   - Fuzzy match: first 3 chars
   - Fallback: return uncat categorized

6. Update transaction with category
7. Return response to frontend

Error handling:
- Groq API down? Accept uncat categorized
- Invalid response? Fallback to manual
- Timeout (30s)? Cancel categorization
- User can manually change later

Accuracy improvements:
- Provide full category list in prompt
- Use low temperature (0.1) for deterministic results
- Multi-level matching for variations
```

**Follow-up Questions:**
- How to handle API rate limits?
- How to batch categorize (CSV import)?
- How to measure accuracy over time?
- Should categories be in system prompt or per-request?

---

#### 5. **Scalability**

**Q: How would you scale this to 1M users?**

Expected answer (layered approach):

```
Current bottlenecks:
- Single Render instance (CPU-bound)
- Single PostgreSQL (I/O-bound)
- No caching (repeated DB hits)

Phase 1: Horizontal Scaling (to 10K users)
- Run 5 Node.js instances (Render auto-scales)
- Load balancer distributes traffic
- Stateless (JWT in request, not server session)
- Results: 5x throughput, no code changes

Phase 2: Caching (to 100K users)
- Add Redis cache:
  * Cache categories (never changes for user)
  * Cache dashboard (5-min TTL)
  * Cache budget progress (1-min TTL)
- 90% reduction in DB queries
- Latency: 1-5ms (Redis) vs 20-100ms (DB)

Phase 3: Database Optimization (to 500K users)
- Add indexes: (userId, date), (userId, categoryId)
- Implement pagination (already done: max 100 items)
- Archive old data (>2 years) to separate table
- Connection pooling (Neon handles)

Phase 4: Read Scaling (to 1M users)
- Add read replicas for analytics
- Route read-only queries to replicas
- Master handles writes
- Replication lag: ~100ms (acceptable)

Phase 5: Sharding (Only if >1M users)
- Shard by userId
- Use consistent hashing
- Query routing logic needed
- Avoid unless absolutely necessary (complexity vs benefit)

Cost estimate:
- 1M users × 1000 avg transactions = 1B records
- Storage: ~500GB (data + indexes)
- DB cost: ~$500/month
- Server cost: ~$200/month (5 instances)
- Cache cost: ~$50/month
- AI cost: ~$2000/month (1B categorizations)
- Total: ~$2750/month
```

**Follow-up Questions:**
- How to monitor performance at scale?
- How to handle database replication lag in reads?
- When to shard vs caching vs read replicas?

---

#### 6. **Error Handling & Resilience**

**Q: How do you handle failures in the AI categorization pipeline?**

Expected answer:

```
Failure scenarios:

1. Groq API returns 401 (invalid key)
   - Log error with context
   - Return 503 Service Unavailable
   - User can retry later
   - Admin alerts on multiple failures

2. Groq API times out (>30s)
   - Cancel request
   - Accept transaction uncat categorized
   - Log timeout
   - User can categorize manually later

3. Groq returns invalid response ("Not sure")
   - Multi-level matching fails
   - Return uncat categorized
   - Suggest manual categorization
   - Log for analysis

4. Database connection lost
   - Return 503 Service Unavailable
   - Retry with exponential backoff
   - Circuit breaker pattern (after 3 failures, fast-fail)

5. User uploads corrupted CSV
   - Validate CSV format
   - Skip invalid rows (report which rows)
   - Process valid rows
   - Return summary: "Processed 950 of 1000"

Implementation pattern:
async function createTransactionWithAI(req) {
  try {
    const { amount, description, date, type } = req.body
    
    // Validate input
    if (!amount || !type) throw new Error('Missing fields')
    
    // Create transaction first (baseline)
    const tx = await prisma.transaction.create({...})
    
    // Try to categorize (non-blocking)
    if (!categoryId) {
      try {
        const category = await groqService.categorize(description)
        await prisma.transaction.update({
          where: { id: tx.id },
          data: { categoryId: category.id }
        })
      } catch (aiError) {
        console.error('AI categorization failed:', aiError)
        // Transaction still exists, just uncategorized
        // User can manually categorize later
      }
    }
    
    // Return created transaction
    return res.status(201).json(tx)
    
  } catch (err) {
    console.error('Transaction creation failed:', err)
    return res.status(500).json({ message: 'Failed to create transaction' })
  }
}

Key principles:
- Fail gracefully (partial success = OK)
- Never lose user data
- Log all failures
- Alert on critical failures
- Provide user-friendly error messages
```

**Follow-up Questions:**
- How to implement circuit breaker pattern?
- How to set up alerts for API failures?
- Should you retry failed AI categorizations?

---

### Deep-Dive Questions

#### 7. **Transaction Volume & Performance**

**Q: You need to process 1M transaction imports per day (CSV). How?**

```
Naive approach: Sequential API calls
- 1M requests × 300ms = 300,000 seconds = 83 hours
- FAIL

Solution: Bulk processing with async jobs

1. Endpoint: POST /api/transactions/bulk
   - Accept CSV file or JSON array
   - Return jobId immediately (202 Accepted)

2. Background job processor:
   - Fetch job from queue
   - Process in batches of 100 (parallel)
   - AI categorizes each batch
   - Bulk insert to DB
   - Update progress (Redis)

3. Client polls progress:
   - GET /api/bulk-jobs/{jobId}
   - Returns: { status, processed, total, errors: [...] }

4. Performance:
   - 1M transactions ÷ 100 batch size = 10,000 batches
   - Each batch: 300ms (AI) + 50ms (DB) = 350ms
   - 10,000 × 350ms = 3.5M seconds = 40 days single-threaded
   - With 10 parallel workers: 4 days

5. Database bulk insert:
   - Instead of: INSERT ... VALUES (...), (...), ...  (1000 times)
   - Use: COPY FROM (native PostgreSQL bulk load)
   - Batches of 1000: 10x faster

6. Implementation:
   - Job queue: Bull (Redis-backed)
   - Async processing: background worker
   - Progress tracking: Redis key
   - Error handling: Dead letter queue
```

---

#### 8. **Concurrent Updates & Race Conditions**

**Q: Two transactions created simultaneously in same category/month. What if both exceed budget?**

```
Scenario:
- Budget: Food = ₹5000/month
- Current spent: ₹4800
- User A: Create expense ₹300 (exceeds budget)
- User B: Create expense ₹300 (exceeds budget)
- Both happen at same microsecond

Race condition?

Solution 1: Database constraint (preferred)
- No transaction-level lock needed
- Unique constraint on (userId, categoryId, month, year)
- Prevents duplicate budgets
- Multiple transactions OK (don't exceed budget at DB level)

Solution 2: Application-level locking (if needed)
- Redis distributed lock:
  const lock = await redis.set(
    `budget:lock:${userId}:${categoryId}:${month}:${year}`,
    value,
    'EX', 30, 'NX'  // Expire in 30s, only if not set
  )
  if (!lock) { return 429 Try Again Later }
  
  try {
    // Safe to update budget
    await updateBudget(...)
  } finally {
    await redis.del(lock)  // Release lock
  }

Solution 3: Event sourcing (for audit trail)
- Store each transaction as immutable event
- Recalculate budget from events
- No race conditions
- But: overkill for this use case

Recommended: Database constraint + application alerts
- Let both transactions succeed
- Both trigger budget alerts (OK to have multiple)
- No blocking/locking needed
- Simple and scalable
```

---

#### 9. **Multi-Currency Handling**

**Q: App supports INR, USD, EUR. How to handle multi-currency transactions and conversions?**

```
Design decisions:

1. Storage:
   - Store amount as is (no conversion)
   - Store currency with each transaction
   - Each user has preferred currency (for display)
   - Query sums by currency (don't mix)

2. Display:
   - User sees transactions in original currency
   - Can convert to preferred currency (optional feature)
   - Conversion rates from API (OpenExchangeRates, etc.)

3. Budget (same currency):
   - Budget in INR applies to INR transactions only
   - Budget in USD applies to USD transactions only
   - Prevents currency mixing

4. Dashboard:
   - Show: "₹50,000 + $500 + €100"
   - Not: "₹50,000 + $500 (converted) = ₹85,000" (without storing conversion)

5. CSV import:
   - Auto-detect currency from format ($500 = USD)
   - Ask user for ambiguous amounts

6. Implementation:
   - Decimal(12,2) for amount (same as current)
   - String for currency code (ISO 4217)
   - Indexes: (userId, currency)
   - Query: WHERE currency = 'INR'

Avoid:
- Converting to single currency at storage time (loses original)
- Mixing currencies in aggregate (misleading)
- Using floating-point for conversion
```

---

#### 10. **Real-Time Notifications**

**Q: How to implement budget alerts in real-time?**

```
Current: Email alerts (sent asynchronously)
Problem: Delay of several seconds

Real-time options:

1. Polling (simple)
   - Frontend polls: GET /api/budgets/progress every 10s
   - Shows alert when spent > 80%
   - Pro: Simple, no server changes
   - Con: Latency (up to 10s), server load

2. WebSockets (complex)
   - Establish persistent connection (upgrade HTTP → WS)
   - Server pushes updates when transaction created
   - Pro: Real-time (<100ms latency)
   - Con: Harder to scale (requires session affinity)

3. Server-Sent Events / EventSource (medium)
   - One-way server push over HTTP
   - Simpler than WebSockets
   - Automatic reconnection
   - Pro: Real-time, easier than WebSockets
   - Con: No client → server push

4. Webhook (for external integrations)
   - User configures webhook URL
   - Server POSTs alert to user's server
   - Pro: Decoupled, scalable
   - Con: User must host endpoint

Recommended for Finance Tracker:
Polling + optional email
- Keep it simple for MVP
- Email for permanent record
- Can add WebSockets later if needed

Implementation:
GET /api/budgets/progress?month=1&year=2024

Response:
{
  "budgets": [
    {
      "id": "uuid",
      "categoryId": "uuid",
      "name": "Food & Dining",
      "limit": "5000.00",
      "spent": "4200.00",
      "remaining": "800.00",
      "percentageUsed": 84,
      "status": "WARNING" / "EXCEEDED" / "OK"
    }
  ]
}

Frontend:
- Show badges for WARNING/EXCEEDED
- Color-coded progress bars
- Notify user immediately (not waiting for email)
```

---

## Trade-offs & Decisions

### 1. **Decimal Precision vs Floating-Point**

**Decision: Use Decimal(12,2) in PostgreSQL**

```
Floating-point (BAD):
- 0.1 + 0.2 = 0.30000000000000004
- Fine for physics, NOT for finance
- Compound errors over time
- Silent data corruption

Decimal (GOOD):
- 0.1 + 0.2 = 0.3 (exactly)
- Designed for financial calculations
- Rounding modes (round-half-up)
- Database-enforced precision

Tradeoff:
- Pro: Correct financial arithmetic
- Pro: No precision loss
- Pro: Standard in all financial systems
- Con: Slightly slower than float (negligible for this scale)

Lessons:
- Never use float for money
- Use Decimal/BigDecimal in all languages
- Store as integer cents if no language decimal type
```

### 2. **Nullable categoryId for Budget Flexibility**

**Decision: Single Budget model with nullable categoryId**

```
Option A: Separate models
model CategoryBudget {
  categoryId: required
  limit: Decimal
}
model OverallBudget {
  categoryId: null
  limit: Decimal
}
Problem:
- Duplicate code
- Two database tables
- Complex queries

Option B: Nullable categoryId (CHOSEN)
model Budget {
  categoryId: String?  // NULL for overall budget
  limit: Decimal
  @@unique([userId, categoryId, month, year])
}

Advantage:
- Single model, single table
- Nullable pattern common in databases
- Queries can handle both cases:
  if (budget.categoryId) WHERE categoryId = $1
  else (no category filter)

Tradeoff:
- Pro: Simpler design
- Pro: Less code duplication
- Pro: More flexible
- Con: Requires careful query logic
- Con: Easy to have bugs if categoryId filtering forgotten

Lesson:
- Nullable fields enable flexibility
- But require discipline in application code
- Could add dedicated methods to prevent bugs:
  getSpentAmount(budget) {
    // Handles categoryId = null automatically
  }
```

### 3. **JWT vs Server-Side Sessions**

**Decision: JWT tokens (stateless)**

```
Server-side sessions (database):
- POST /auth/login → Create session in DB
- Session contains: userId, loginTime, expiry
- Client gets: sessionId cookie
- Each request: lookup session in DB (1 extra query)
- Logout: delete session from DB (immediate)
- Problem: Doesn't scale (session lookup is bottleneck)

JWT tokens (stateless):
- POST /auth/login → Generate JWT with userId
- Client gets: token in response
- Each request: verify JWT signature (no DB lookup)
- Logout: remove token from client (not immediate)
- Benefit: Scales to 1M+ users (no DB lookup per request)

Tradeoff:
- Pro: Stateless (scales easily)
- Pro: No session lookup overhead
- Pro: Works with multiple servers
- Con: Token remains valid until expiry if stolen
- Con: No immediate logout (but 7-day expiry mitigates)

Mitigation for stolen tokens:
- Token blacklist (Redis set) - optional
- Short expiration time (7 days, could be 1 hour)
- HTTPS only
- httpOnly cookies (instead of localStorage) - more secure

Lesson:
- JWT for scale and simplicity
- Server sessions for immediate control
- Hybrid: JWT + optional blacklist for both benefits
```

### 4. **AI Model Choice: Groq vs Others**

**Decision: Groq LLaMA 3.3 70B**

```
Options evaluated:

1. GPT-4 (OpenAI)
   - Accuracy: 99%+
   - Latency: 1000-5000ms
   - Cost: ₹10+ per request
   - Problem: Too expensive, too slow for real-time

2. Claude (Anthropic)
   - Accuracy: 99%+
   - Latency: 1000-5000ms
   - Cost: ₹5+ per request
   - Problem: Still expensive, still slow

3. Groq LLaMA 3.3 70B (CHOSEN)
   - Accuracy: 95%+
   - Latency: 50-200ms
   - Cost: ₹0.0002 per request
   - Benefit: Real-time, cheap, good enough

4. Free models (Llama 2)
   - Accuracy: 80-85%
   - Latency: 1-5 seconds (self-hosted)
   - Cost: Free
   - Problem: Accuracy loss, infrastructure overhead

Tradeoff:
- Pro: Groq is 50x faster, 10x cheaper
- Pro: Accuracy is good enough (95%)
- Con: Not as accurate as GPT-4 (99%)
- Con: Bound to Groq (switching costs)

Results:
- User sees categorization instantly (<500ms)
- Cost is low (supports free tier)
- Can upgrade to GPT-4 later if accuracy needed

Lesson:
- Choose appropriate model for use case
- Perfect accuracy isn't always needed
- Latency and cost matter more for real-time features
- Good enough > perfect if it's unaffordable/slow
```

### 5. **Synchronous vs Asynchronous Categorization**

**Decision: Synchronous for better UX, with async fallback**

```
Synchronous (current):
POST /api/transactions
1. Create transaction in DB
2. Call Groq API (wait for response)
3. Update transaction with category
4. Return 201 Created

Response time: ~300ms (Groq API is 150ms)
UX: User sees categorized transaction immediately
Problem: If Groq slow/down, entire request slow

Asynchronous:
POST /api/transactions
1. Create transaction (uncategorized) in DB
2. Queue categorization job
3. Return 201 Created immediately
4. Background job categorizes later
5. Frontend polls for updates

Response time: 50ms
UX: User sees transaction, later sees category update
Problem: Race condition if user tries to edit before categorized

Chosen: Synchronous with error handling
- Wait for Groq response
- If timeout (>5s), accept uncategorized
- User can manually categorize later
- Fast enough for real-time feel

Tradeoff:
- Pro: Better UX (immediate categorization)
- Pro: Simple implementation
- Con: Slower response if Groq slow
- Con: Groq unavailability blocks transaction creation

Mitigation:
- Set timeout (5 seconds)
- If timeout, accept uncategorized
- Graceful degradation (categorization is nice-to-have)
```

---

## Edge Cases & Error Handling

### 1. **Negative Amounts**

**Problem**: User creates "Expense" with negative amount
**Solution**:
```javascript
if (type === 'INCOME' && parsedAmount < 0) {
  return 400 { message: 'Income cannot be negative' }
}
if (type === 'EXPENSE' && parsedAmount < 0) {
  // Allow: represents refund/credit
  // Example: Return item for ₹-500
}
```

### 2. **Decimal Precision in JavaScript**

**Problem**: JavaScript floats are imprecise
**Solution**:
```javascript
// Store as string in database
const amount = (1500.50).toFixed(2)  // "1500.50"
await prisma.transaction.create({
  data: { amount }  // Prisma converts to Decimal
})

// Retrieve as Decimal
const tx = await prisma.transaction.findUnique({...})
const displayAmount = Number(tx.amount).toFixed(2)  // "1500.50"
```

### 3. **Budget Unique Constraint Violation**

**Problem**: User creates two budgets for same category/month
**Solution**:
```javascript
// Upsert logic (create if not exists, update if exists)
await prisma.budget.upsert({
  where: { 
    // Unique identifier: (userId, categoryId, month, year)
    userId_categoryId_month_year: {
      userId: req.user.id,
      categoryId: categoryId || null,
      month: 1,
      year: 2024
    }
  },
  update: { limit: newLimit },  // If exists, update
  create: { limit, month, year, userId, categoryId }  // If not, create
})
```

### 4. **Concurrent Transaction Creation & Budget Alert**

**Problem**: User creates 10 transactions in 1 second; all trigger same alert
**Solution**:
```javascript
// Check lastAlertAcknowledgedAt
if (budget.lastAlertAcknowledgedAt && 
    isSameMonth(budget.lastAlertAcknowledgedAt, new Date())) {
  // Alert already sent this month, skip
  return
}

// Update timestamp to prevent duplicate alerts
await prisma.budget.update({
  where: { id: budgetId },
  data: { lastAlertAcknowledgedAt: new Date() }
})
```

### 5. **CSV Import with Mixed Valid/Invalid Rows**

**Problem**: CSV has 1000 rows; 50 invalid (bad dates, missing amounts)
**Solution**:
```javascript
const results = { successful: 0, failed: 0, errors: [] }

for (let i = 0; i < rows.length; i++) {
  try {
    // Validate and create
    const tx = await createTransaction(rows[i])
    results.successful++
  } catch (err) {
    results.failed++
    results.errors.push({ row: i + 2, message: err.message })
  }
}

// Return partial success
res.json({
  message: `Processed ${results.successful} of ${rows.length}`,
  ...results
})
```

### 6. **AI Response Mismatch**

**Problem**: Groq returns "Groceries" but database has "Food & Dining"
**Solution**:
```javascript
// Multi-level matching
let matched = categories.find(c => 
  c.name.toLowerCase() === response.toLowerCase()
)

if (!matched) {
  // Partial: "Food" in "Food & Dining"
  matched = categories.find(c =>
    response.toLowerCase().includes(c.name.toLowerCase()) ||
    c.name.toLowerCase().includes(response.toLowerCase())
  )
}

if (!matched && response.length >= 3) {
  // Fuzzy: first 3 chars
  const aiStart = response.toLowerCase().substring(0, 3)
  matched = categories.find(c =>
    c.name.toLowerCase().substring(0, 3) === aiStart
  )
}

if (!matched) {
  // No match found, let user choose
  return { category: null, suggestions: categories }
}
```

### 7. **API Rate Limiting**

**Problem**: Attacker sends 1000 requests/second; server overloaded
**Solution**:
```javascript
const rateLimit = require('express-rate-limit')

app.use('/api/', rateLimit({
  windowMs: 60 * 1000,  // 1 minute
  max: 100,  // 100 requests per minute
  message: 'Too many requests, please try again later',
  statusCode: 429,
  keyGenerator: (req) => req.user.id  // Per-user limit
}))
```

---

## Potential Follow-up Questions

### Architecture
1. How would you handle different time zones for users?
2. How to implement budget periods other than monthly?
3. How to support shared budgets (couples, family)?

### Performance
4. How to optimize N+1 query problems?
5. How to implement full-text search on transactions?
6. How to calculate financial insights efficiently for 1M users?

### Features
7. How to implement recurring transaction auto-creation?
8. How to handle loan/debt tracking?
9. How to implement goal tracking (save ₹1,00,000)?

### Operations
10. How to set up monitoring and alerting?
11. How to implement database backups and recovery?
12. How to do zero-downtime deployments?

---

## Conclusion

This Finance Tracker system demonstrates core design principles:

1. **Scalability**: Stateless API, database indexing, caching ready
2. **Security**: JWT auth, multi-tenancy isolation, input validation
3. **Reliability**: Error handling, graceful degradation, async tasks
4. **Maintainability**: Layered architecture, separation of concerns
5. **Performance**: Real-time AI, optimized queries, pagination

**Key Takeaways**:
- Always filter database queries by userId (multi-tenancy)
- Use Decimal for money, never float
- AI doesn't need to be perfect (95% good enough)
- Stateless design scales infinitely
- Graceful degradation beats total outage
- Optimize based on actual bottlenecks, not theoretical

---

**Document Version**: 1.0  
**Last Updated**: 2024-01-15  
**Author**: Claude AI
