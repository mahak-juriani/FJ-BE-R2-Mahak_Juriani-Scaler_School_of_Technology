# Architecture Design - Finance Tracker

> Comprehensive guide to the system architecture, components, and their interactions.

---

## Table of Contents
1. [System Components](#system-components)
2. [Layered Architecture](#layered-architecture)
3. [Component Interactions](#component-interactions)
4. [Deployment Architecture](#deployment-architecture)
5. [Data Flow Diagrams](#data-flow-diagrams)
6. [Technology Stack](#technology-stack)

---

## System Components

### 1. Frontend (Browser Layer)

**Technology**: HTML5, CSS3, Vanilla JavaScript

**Components**:
```
┌─ index.html (Login Page)
│  ├─ Email/password form
│  ├─ Google OAuth button
│  └─ Registration form
│
├─ dashboard.html (Main Application)
│  ├─ Transaction table (with pagination)
│  ├─ Category breakdown (pie chart)
│  ├─ Budget progress (progress bars)
│  ├─ Dashboard summary (cards)
│  ├─ Recurring expenses list
│  ├─ Investment portfolio
│  └─ Navigation menu
│
└─ css/ + js/
   ├─ styles.css (responsive design)
   ├─ responsive.css (mobile optimization)
   ├─ dashboard.js (UI logic)
   ├─ auth.js (login/logout)
   └─ api.js (API helper functions)
```

**Responsibilities**:
- User authentication (login/register/logout)
- Display data from API
- Form validation (client-side)
- User interactions (clicks, form submissions)
- Token management (localStorage)

**Key Features**:
- Responsive design (works on mobile, tablet, desktop)
- Progressive enhancement (degrades gracefully)
- Pagination (lazy load transactions)
- Real-time form validation

---

### 2. API Server (Express.js Layer)

**Technology**: Node.js 18+, Express.js 5.2

**Structure**:
```
src/
├─ server.js (Entry point)
├─ app.js (Express configuration)
│
├─ routes/ (10+ route files)
│  ├─ authRoutes.js
│  ├─ transactionRoutes.js
│  ├─ budgetRoutes.js
│  ├─ categoryRoutes.js
│  ├─ aiRoutes.js
│  ├─ dashboardRoutes.js
│  ├─ investmentRoutes.js
│  ├─ profileRoutes.js
│  ├─ reportRoutes.js
│  └─ recurringExpenseRoutes.js
│
├─ controllers/ (Business logic)
│  ├─ authController.js
│  ├─ transactionController.js
│  ├─ budgetController.js
│  ├─ categoryController.js
│  ├─ aiController.js
│  ├─ dashboardController.js
│  ├─ investmentController.js
│  ├─ profileController.js
│  ├─ reportController.js
│  └─ recurringExpenseController.js
│
├─ middleware/
│  └─ auth.js (JWT validation)
│
├─ services/ (External integrations & utilities)
│  ├─ groqService.js (AI categorization)
│  ├─ budgetService.js (Budget calculations)
│  ├─ csvImportService.js (CSV parsing)
│  ├─ emailService.js (SendGrid)
│  └─ currencyService.js (Currency conversion)
│
├─ config/
│  ├─ passport.js (Google OAuth)
│  └─ database.js (DB config)
│
└─ prisma/
   └─ client.js (Prisma client instance)
```

**Layered Responsibility**:
- **Routes**: Map HTTP methods to controllers
- **Controllers**: Parse requests, call services, return responses
- **Services**: Business logic, external API calls, calculations
- **Middleware**: Cross-cutting concerns (auth, CORS, logging)

---

### 3. Database Layer (PostgreSQL)

**Technology**: PostgreSQL 14+, Neon serverless

**Responsibilities**:
- Persistent data storage
- ACID transactions
- Data validation (constraints)
- Relationships between entities

**Models**:
```
User (10K+ users)
├─ Transactions (1M+ transactions)
├─ Categories (custom categories per user)
├─ Budgets (monthly budgets)
├─ Investments (portfolio tracking)
└─ RecurringExpenses (subscriptions)
```

---

### 4. External Services

**Groq API** (AI Service)
- LLaMA 3.3 70B model
- Expense categorization
- Financial insights generation
- Budget recommendations

**Google OAuth** (Authentication)
- Social login
- Account linking
- User profile data

**SendGrid** (Email Service)
- Budget alert emails
- Notification emails
- Transaction confirmations

---

## Layered Architecture

### MVC + Service Layer Pattern

```
Request Flow:
┌──────────────────────────────────────────────────┐
│           Browser (Frontend)                      │
│  Sends: HTTP Request + JWT token                 │
└────────────────────┬─────────────────────────────┘
                     │
┌────────────────────▼─────────────────────────────┐
│         Routes (URL Matching)                     │
│  POST /api/transactions → transactionRoutes       │
└────────────────────┬─────────────────────────────┘
                     │
┌────────────────────▼─────────────────────────────┐
│       Middleware (Auth Validation)                │
│  ├─ Extract JWT token                            │
│  ├─ Verify signature                             │
│  ├─ Check expiration                             │
│  └─ Set req.user = { id, iat, exp }              │
└────────────────────┬─────────────────────────────┘
                     │
┌────────────────────▼─────────────────────────────┐
│      Controller (Request Parsing)                 │
│  ├─ Extract: amount, date, type, description     │
│  ├─ Validate input                               │
│  ├─ Check authorization                          │
│  └─ Call services                                │
└────────────────────┬─────────────────────────────┘
                     │
┌────────────────────▼─────────────────────────────┐
│      Services (Business Logic)                    │
│  ├─ Call Groq API for categorization             │
│  ├─ Calculate budget impact                      │
│  ├─ Build email content                          │
│  └─ Execute database operations                  │
└────────────────────┬─────────────────────────────┘
                     │
┌────────────────────▼─────────────────────────────┐
│  Prisma ORM (Database Abstraction)                │
│  ├─ Parameterized queries                        │
│  ├─ Type-safe operations                         │
│  └─ Transaction management                       │
└────────────────────┬─────────────────────────────┘
                     │
┌────────────────────▼─────────────────────────────┐
│      PostgreSQL (Persistent Storage)              │
│  ├─ Stores: transactions, budgets, users         │
│  ├─ Enforces: constraints, indexes               │
│  └─ Guarantees: ACID properties                  │
└────────────────────┬─────────────────────────────┘
                     │
                Return Response
                     │
┌────────────────────▼─────────────────────────────┐
│      Browser (Frontend)                           │
│  Receives: HTTP 201 Created + JSON body           │
│  Updates: DOM, displays transaction               │
└──────────────────────────────────────────────────┘
```

---

## Component Interactions

### Authentication Flow

```
┌─────────────┐
│   Browser   │
└──────┬──────┘
       │ POST /api/auth/login
       │ { email, password }
       │
┌──────▼──────────────────────────────────┐
│    Express Routes (authRoutes)           │
└──────┬──────────────────────────────────┘
       │
┌──────▼──────────────────────────────────┐
│  Auth Controller (authController)        │
│  ├─ Receive: email, password             │
│  ├─ Call: User.findByEmail()             │
│  ├─ Compare: bcrypt.compare()            │
│  └─ Generate: JWT token                  │
└──────┬──────────────────────────────────┘
       │
┌──────▼──────────────────────────────────┐
│    Prisma Client (ORM)                   │
│    Query: SELECT * FROM User WHERE ...   │
└──────┬──────────────────────────────────┘
       │
┌──────▼──────────────────────────────────┐
│  PostgreSQL Database                     │
│  Returns: User record with hashed pwd    │
└──────┬──────────────────────────────────┘
       │ Returns user data
┌──────▼──────────────────────────────────┐
│  Auth Controller (continued)             │
│  ├─ Hash check passes                    │
│  ├─ Create JWT: { userId, iat, exp }    │
│  ├─ Return 200 OK with token            │
└──────┬──────────────────────────────────┘
       │ { token: "eyJ..." }
┌──────▼──────────────────────────────────┐
│    Browser                               │
│  ├─ Store token in localStorage         │
│  ├─ Redirect to dashboard               │
│  └─ All future requests include token   │
└──────────────────────────────────────────┘
```

### Transaction Creation with AI Categorization

```
User adds transaction:
"Bought groceries at Whole Foods"
Amount: ₹2500
Type: EXPENSE

┌─────────────┐
│   Browser   │
└──────┬──────┘
       │ POST /api/transactions
       │ { amount, description, type, date }
       │ Header: Authorization: Bearer <JWT>
       │
┌──────▼──────────────────────────────────┐
│    Routes (transactionRoutes)            │
└──────┬──────────────────────────────────┘
       │
┌──────▼──────────────────────────────────┐
│    Auth Middleware                       │
│  ├─ Verify JWT signature                │
│  ├─ Check expiration                    │
│  └─ Set req.user.id                     │
└──────┬──────────────────────────────────┘
       │
┌──────▼──────────────────────────────────┐
│  Transaction Controller                  │
│  ├─ Validate input (amount, type, date) │
│  ├─ No categoryId provided              │
│  └─ Call AI service                     │
└──────┬──────────────────────────────────┘
       │
       ├─────────────────────────────────┐
       │                                 │
┌──────▼──────────────────┐  ┌──────────▼──────────────┐
│  Groq AI Service        │  │ Prisma (DB Operations)  │
│  ├─ Call Groq API       │  │ ├─ Create Transaction   │
│  ├─ Prompt: "Categorize:"  │  │ │   INSERT INTO Trans │
│  ├─ Response: "Food"    │  │ │   (userId, amount)   │
│  └─ Match to category   │  │ │                       │
└──────┬──────────────────┘  │ └─ Returns: tx record   │
       │                     │                         │
       │ categoryId: "food"  └──────────┬──────────────┘
       │                                │
       └────────────────┬───────────────┘
                        │
                   Combined results:
                   - tx record created
                   - category matched
                        │
┌───────────────────────▼──────────────────┐
│  Budget Check Service (async)            │
│  ├─ Get food budget for month           │
│  ├─ Calculate: spent + 2500             │
│  ├─ Check if exceeded                   │
│  └─ Send alert email (if needed)        │
└───────────────────────┬──────────────────┘
                        │
┌───────────────────────▼──────────────────┐
│    SendGrid Email Service                │
│  └─ Send: "Budget warning" email         │
└───────────────────────┬──────────────────┘
                        │
┌───────────────────────▼──────────────────┐
│  Return to Controller                    │
│  HTTP 201 Created                        │
│  Body: {                                 │
│    id, amount, category, date,           │
│    description, userId, createdAt        │
│  }                                       │
└───────────────────────┬──────────────────┘
                        │
┌───────────────────────▼──────────────────┐
│    Browser                               │
│  ├─ Update transaction list              │
│  ├─ Show categorized transaction         │
│  ├─ Update dashboard summary             │
│  └─ User sees immediate result           │
└───────────────────────────────────────────┘

Total latency: ~300ms
- Validation: 5ms
- Groq API: 150ms (50-200ms typical)
- DB insert: 20ms
- Response: 10ms
```

---

## Deployment Architecture

### Production Deployment

```
┌──────────────────────────────────────────────────────┐
│                 Internet (Users)                      │
└──────────────────┬───────────────────────────────────┘
                   │ HTTPS (TLS 1.3)
┌──────────────────▼───────────────────────────────────┐
│            Render Load Balancer                       │
│  (Distributes traffic to healthy instances)          │
└──────────────────┬───────────────────────────────────┘
                   │
        ┌──────────┴──────────┐
        │                     │
┌───────▼──────┐      ┌───────▼──────┐
│ Node Instance│      │ Node Instance│    ← Multiple instances
│ (Running on │      │ (Running on  │      for scalability
│  Render)     │      │  Render)     │
└───────┬──────┘      └───────┬──────┘
        │                     │
        └──────────┬──────────┘
                   │
        ┌──────────▼──────────┐
        │  Prisma Connection  │
        │  Pool (20-40 conns) │
        └──────────┬──────────┘
                   │
        ┌──────────▼──────────┐
        │ Neon PostgreSQL     │
        │ (Serverless DB)     │
        │ ├─ Auto-scaling     │
        │ ├─ Daily backups    │
        │ └─ SSL connection   │
        └──────────┬──────────┘
                   │
         ┌─────────┴─────────┐
         │                   │
    ┌────▼────┐        ┌────▼────┐
    │ Groq API│        │SendGrid │
    │ (AI)    │        │(Email)  │
    └─────────┘        └─────────┘
```

### Development Deployment

```
Local Machine
├─ npm run dev
│  ├─ nodemon watches files
│  ├─ Starts Express on :5000
│  ├─ Hot reload on file changes
│  └─ Console logs for debugging
│
├─ PostgreSQL (local or Neon)
│  ├─ Connection via DATABASE_URL
│  └─ Prisma Studio for inspection
│
└─ Environment (.env)
   ├─ LOCAL JWT_SECRET
   ├─ DEV Groq API key
   └─ Test database URL
```

---

## Data Flow Diagrams

### 1. Create Transaction Flow

```
User Action: "Add transaction ₹1500"

┌─ Frontend ─────────────────┐
│ 1. Fill form               │
│ 2. Validate (client)       │
│ 3. POST with JWT token     │
└─────────────┬──────────────┘
              │
              ▼
┌─ API Server ───────────────┐
│ 4. Route matching          │
│ 5. Auth middleware         │
│ 6. Extract req.user.id     │
│ 7. Validate input          │
└─────────────┬──────────────┘
              │
              ▼
┌─ Services ─────────────────┐
│ 8. Call Groq if needed     │
│ 9. Match category          │
│ 10. Calculate budget impact│
└─────────────┬──────────────┘
              │
              ▼
┌─ Database ─────────────────┐
│ 11. INSERT Transaction     │
│ 12. Return created record  │
└─────────────┬──────────────┘
              │
              ▼
┌─ Response ─────────────────┐
│ 13. HTTP 201 + JSON        │
│ 14. Frontend updates DOM   │
│ 15. User sees transaction  │
└────────────────────────────┘
```

### 2. Budget Calculation Flow

```
User Action: "View budget progress"

Frontend: GET /api/budgets/progress?month=1&year=2024

Server Flow:
1. Query: Get all budgets for user in Jan 2024
   SELECT * FROM Budget
   WHERE userId = $1 AND month = 1 AND year = 2024

2. For each budget:
   - If categoryId IS NOT NULL:
     SELECT SUM(amount) FROM Transaction
     WHERE userId = $1 AND categoryId = $2
       AND date >= '2024-01-01' AND date < '2024-02-01'
       AND type = 'EXPENSE'
   
   - If categoryId IS NULL (overall budget):
     SELECT SUM(amount) FROM Transaction
     WHERE userId = $1
       AND date >= '2024-01-01' AND date < '2024-02-01'
       AND type = 'EXPENSE'

3. For each budget, calculate:
   - spent = SUM result
   - remaining = limit - spent
   - percentageUsed = (spent / limit) * 100
   - status = OK | WARNING | EXCEEDED

4. Return array of budgets with progress

Frontend: Display progress bars with colors
```

### 3. CSV Import Flow

```
User Action: "Upload transactions.csv"

┌─ Frontend ─────────────────┐
│ 1. Select CSV file         │
│ 2. POST FormData to server │
└─────────────┬──────────────┘
              │
              ▼
┌─ API Server ───────────────┐
│ 3. Multer handles upload   │
│ 4. Save to /uploads/       │
│ 5. Extract rows            │
└─────────────┬──────────────┘
              │
              ▼
┌─ CSV Service ──────────────┐
│ 6. For each row:           │
│    - Parse values          │
│    - Call Groq for type    │
│    - Call Groq for category│
│    - Prepare for DB insert │
└─────────────┬──────────────┘
              │
              ▼
┌─ Database ─────────────────┐
│ 7. Bulk INSERT (batches)   │
│ 8. Count successes/errors  │
└─────────────┬──────────────┘
              │
              ▼
┌─ Response ─────────────────┐
│ 9. { processed: 950,       │
│      failed: 50,           │
│      errors: [...] }       │
└────────────────────────────┘
```

---

## Technology Stack

### Frontend
- **HTML5**: Semantic markup
- **CSS3**: Flexbox, Grid, Media Queries
- **Vanilla JavaScript**: No frameworks (simplicity)
- **Fetch API**: HTTP client

### Backend
- **Node.js 18+**: Runtime
- **Express.js 5.2**: Web framework
- **Prisma 6.19**: ORM
- **Passport.js**: OAuth handling
- **bcrypt 6.0**: Password hashing
- **jsonwebtoken 9.0**: JWT generation/verification
- **axios**: HTTP client (external APIs)
- **multer**: File upload handling
- **groq-sdk**: AI service integration
- **@sendgrid/mail**: Email service

### Database
- **PostgreSQL 14+**: RDBMS
- **Neon**: Serverless PostgreSQL hosting
- **Prisma Migrations**: Schema versioning

### Infrastructure
- **Render**: Application hosting
- **Neon**: Database hosting
- **Groq API**: AI inference
- **SendGrid**: Email delivery
- **GitHub**: Version control

### Development Tools
- **nodemon**: Hot reload
- **dotenv**: Environment variables
- **git**: Version control

---

## Architecture Patterns

### 1. MVC Pattern
- **Model**: Prisma schemas (User, Transaction, Budget, etc.)
- **View**: HTML/CSS/JavaScript (frontend)
- **Controller**: Express controllers (business logic)

### 2. Dependency Injection
- Services passed to controllers
- Allows testing with mock services
- Loose coupling between layers

### 3. Middleware Chain
```
Request → CORS → BodyParser → Passport → Auth → Routes → Response
```

### 4. Error Handling
```
Try-Catch in Controllers
  ↓
Catch → Log error
  ↓
Return appropriate HTTP status
  ↓
User-friendly error message (no stack trace)
```

### 5. Async Operations
```
Blocking: Database inserts (user must wait)
Non-blocking: Email sends, budget calculations (background)

Implementation: Promise.catch() to prevent blocking
```

---

## Key Architectural Decisions

### 1. Stateless API Servers
- No server-side sessions
- JWT tokens contain all necessary data
- Allows horizontal scaling (any server can handle any request)

### 2. Single Database
- All data in PostgreSQL (no polyglot persistence)
- Simpler to reason about
- Easy to scale with read replicas later

### 3. Synchronous AI Integration
- Wait for Groq response
- If timeout → graceful degradation
- Better UX than async (user sees immediate result)

### 4. Non-blocking Background Tasks
- Email sending doesn't block transaction creation
- Budget calculations run async
- User gets immediate response

### 5. Multi-tenancy by Design
- Every query filters by userId
- Defense in depth (multiple layers)
- No accidental cross-user data leaks

---

## Scalability Architecture

### Horizontal Scaling (Multiple Servers)
```
Stateless Node.js instances → Load Balancer → Users

Each instance independent:
- No shared memory
- No session affinity required
- Can scale to 10+ instances
```

### Caching Layer (Redis)
```
Frontend → API → Cache Check → Database

Caches:
- User's category list (1-hour TTL)
- Dashboard summary (5-minute TTL)
- Budget progress (1-minute TTL)

Benefits:
- 90% reduction in DB queries
- Faster response times
- Lower database load
```

### Database Optimization
```
Indexes:
- (userId, date DESC) → Transaction queries
- (userId, categoryId) → Category filtering
- (userId, type) → Type filtering

Results:
- Sub-100ms queries
- Supports pagination
- No full-table scans
```

---

## Monitoring & Observability

### Metrics to Track
1. **Application**: Request rate, response time, error rate
2. **Database**: Query time, connection count, slow queries
3. **AI Service**: Latency, error rate, cost per day
4. **Infrastructure**: CPU, memory, disk usage, network

### Logging Strategy
```
INFO: User actions (login, transaction created)
WARN: Non-critical errors (AI service timeout)
ERROR: Critical failures (DB connection lost)
DEBUG: Detailed trace (SQL queries, API responses)
```

### Alerts
- Error rate > 5% → Alert
- Response time > 1s (p99) → Alert
- Database connection errors → Critical alert
- AI service down → Alert

---

**Document Version**: 1.0  
**Last Updated**: 2024-01-15
