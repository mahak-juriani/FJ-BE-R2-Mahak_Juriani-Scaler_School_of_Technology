# Database Design - Finance Tracker

> Complete guide to database schema, data models, indexing strategy, and optimization techniques.

---

## Table of Contents
1. [Schema Overview](#schema-overview)
2. [Entity-Relationship Diagram](#entity-relationship-diagram)
3. [Detailed Table Specifications](#detailed-table-specifications)
4. [Constraints & Relationships](#constraints--relationships)
5. [Indexing Strategy](#indexing-strategy)
6. [Query Optimization](#query-optimization)
7. [Data Integrity](#data-integrity)
8. [Scaling Strategy](#scaling-strategy)

---

## Schema Overview

### Database Structure

```sql
Database: finance_tracker

Tables:
├─ User (authentication, preferences)
├─ Transaction (income/expense records)
├─ Category (expense categories)
├─ Budget (monthly spending limits)
├─ Investment (portfolio tracking)
└─ RecurringExpense (subscriptions)
```

### Schema Diagram (ER)

```
┌─────────────────┐
│     USER        │
├─────────────────┤
│ id (PK, UUID)   │
│ email (unique)  │
│ password        │
│ googleId        │
│ provider        │
│ currency        │
│ createdAt       │
└────────┬────────┘
         │
         │ 1:M (one user has many...)
         │
    ┌────┴───────────────────┬─────────────────┬──────────────┐
    │                        │                 │              │
    ▼                        ▼                 ▼              ▼
┌─────────────┐      ┌──────────────┐  ┌──────────┐  ┌─────────────┐
│TRANSACTION  │      │  CATEGORY    │  │ BUDGET   │  │ INVESTMENT  │
├─────────────┤      ├──────────────┤  ├──────────┤  ├─────────────┤
│id (UUID)    │      │id (UUID)     │  │id (UUID) │  │id (UUID)    │
│userId (FK)  │      │userId (FK)   │  │userId(FK)│  │userId (FK)  │
│categoryId   │      │name          │  │category  │  │name         │
│amount       │      │type (enum)   │  │Id (FK)   │  │amount       │
│description  │      │createdAt     │  │limit     │  │date         │
│date         │      └──────────────┘  │month     │  │createdAt    │
│type (enum)  │           ▲            │year      │  └─────────────┘
│currency     │           │            │createdAt │
│receiptUrl   │           │            │lastAlert │
│createdAt    │           │            └──────────┘
└─────────────┘      ┌─────┘
      │              │ FK relationship
      └──────────────┘

┌──────────────────────┐
│RECURRINGEXPENSE      │
├──────────────────────┤
│id (UUID)             │
│userId (FK)           │
│categoryId (FK)       │
│name                  │
│amount                │
│type (enum)           │
│frequency (enum)      │
│isActive              │
│nextDueDate           │
│createdAt             │
└──────────────────────┘
```

---

## Detailed Table Specifications

### 1. User Table

**Purpose**: Authentication and user preferences

```sql
CREATE TABLE "User" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Authentication
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NULL,  -- NULL for OAuth users
  googleId VARCHAR(255) UNIQUE NULL,
  
  -- User info
  name VARCHAR(255) NOT NULL,
  provider VARCHAR(20) DEFAULT 'LOCAL',  -- LOCAL or GOOGLE
  currency VARCHAR(3) DEFAULT 'INR',  -- ISO 4217 code
  
  -- Audit
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_user_email ON "User"(email);
CREATE INDEX idx_user_googleId ON "User"(googleId);
```

**Field Analysis**:

| Field | Type | Constraint | Reason |
|-------|------|-----------|--------|
| id | UUID | PK | Universally unique, non-sequential |
| email | STRING | UNIQUE | User identifier for login |
| password | STRING? | NULL | OAuth users don't have password |
| googleId | STRING? | UNIQUE | Maps to Google's user ID |
| name | STRING | NOT NULL | Display name |
| provider | STRING | DEFAULT 'LOCAL' | Track auth method |
| currency | STRING | DEFAULT 'INR' | User's preferred display currency |
| createdAt | TIMESTAMP | DEFAULT NOW() | Account creation date |

**Relationships**:
- 1 User : M Transactions
- 1 User : M Categories
- 1 User : M Budgets
- 1 User : M Investments
- 1 User : M RecurringExpenses

---

### 2. Transaction Table

**Purpose**: Record all income and expense transactions

```sql
CREATE TABLE "Transaction" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Financial data
  amount DECIMAL(12, 2) NOT NULL CHECK (amount >= 0),
  currency VARCHAR(3) DEFAULT 'INR',
  type VARCHAR(20) NOT NULL,  -- INCOME or EXPENSE
  
  -- Description & categorization
  description VARCHAR(500) NULL,
  receiptUrl VARCHAR(500) NULL,
  
  -- Temporal
  date TIMESTAMP NOT NULL,  -- Transaction date (may differ from createdAt)
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Foreign keys
  userId UUID NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  categoryId UUID NULL REFERENCES "Category"(id) ON DELETE SET NULL,
  
  CONSTRAINT valid_type CHECK (type IN ('INCOME', 'EXPENSE'))
);

-- Indexes (critical for performance)
CREATE INDEX idx_transaction_userId ON "Transaction"(userId);
CREATE INDEX idx_transaction_userId_date ON "Transaction"(userId, date DESC);
CREATE INDEX idx_transaction_userId_categoryId ON "Transaction"(userId, categoryId);
CREATE INDEX idx_transaction_userId_type ON "Transaction"(userId, type);
CREATE INDEX idx_transaction_date ON "Transaction"(date);
```

**Field Analysis**:

| Field | Type | Constraint | Reason |
|-------|------|-----------|--------|
| id | UUID | PK | Unique transaction identifier |
| amount | DECIMAL(12, 2) | >= 0 | Financial precision, no negatives |
| currency | STRING | DEFAULT 'INR' | Multi-currency support |
| type | ENUM | INCOME or EXPENSE | Categorizes transaction direction |
| description | STRING? | NULL | User-provided text for categorization |
| receiptUrl | STRING? | NULL | Path to uploaded receipt image |
| date | DATETIME | NOT NULL | Transaction date (backdating allowed) |
| createdAt | DATETIME | DEFAULT NOW() | When logged (audit trail) |
| userId | UUID | FK NOT NULL | CRITICAL: Multi-tenancy filtering |
| categoryId | UUID? | FK NULL | Optional categorization |

**Why DECIMAL(12, 2)?**
```
Range: 0.00 to 9,999,999.99 INR
Precision: Exactly 2 decimal places

Examples:
- ₹1500.50 ✓
- ₹0.01 (1 paisa) ✓
- ₹9,999,999.99 (max) ✓
- ₹10,000,000.00 ✗ (exceeds precision)

NOT float:
- 0.1 + 0.2 = 0.30000000000000004 ✗
- Silent precision loss over time
```

**Query Examples**:

```sql
-- List user's expenses for Jan 2024, newest first
SELECT * FROM "Transaction"
WHERE "userId" = $1 
  AND type = 'EXPENSE'
  AND date >= '2024-01-01' 
  AND date < '2024-02-01'
ORDER BY date DESC
LIMIT 25;
-- Uses: idx_transaction_userId_date

-- Get spending by category
SELECT "categoryId", SUM(amount) as spent
FROM "Transaction"
WHERE "userId" = $1
  AND type = 'EXPENSE'
  AND date BETWEEN $2 AND $3
GROUP BY "categoryId";
-- Uses: idx_transaction_userId (leads index), full table scan possible

-- Filter by category + date + type
SELECT * FROM "Transaction"
WHERE "userId" = $1
  AND "categoryId" = $2
  AND date BETWEEN $3 AND $4
  AND type = 'EXPENSE'
ORDER BY date DESC;
-- Uses: idx_transaction_userId_categoryId
```

---

### 3. Category Table

**Purpose**: User's expense/income categories

```sql
CREATE TABLE "Category" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  name VARCHAR(100) NOT NULL,
  type VARCHAR(20) NOT NULL,  -- INCOME or EXPENSE
  
  userId UUID NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Prevent duplicate categories per user
  UNIQUE(userId, name, type),
  
  CONSTRAINT valid_type CHECK (type IN ('INCOME', 'EXPENSE'))
);

CREATE INDEX idx_category_userId ON "Category"(userId);
CREATE INDEX idx_category_userId_type ON "Category"(userId, type);
```

**Field Analysis**:

| Field | Type | Constraint | Reason |
|-------|------|-----------|--------|
| id | UUID | PK | Unique category identifier |
| name | STRING | NOT NULL | Display name (e.g., "Food & Dining") |
| type | ENUM | INCOME or EXPENSE | Categorization type |
| userId | UUID | FK NOT NULL | Category owner (scoped to user) |
| createdAt | DATETIME | DEFAULT NOW() | Creation timestamp |

**UNIQUE Constraint**:
```
UNIQUE(userId, name, type)

Prevents:
- Same user creating "Food" twice
- Same name different type allowed (e.g., "Salary" income + "Salary" expense)

Example valid:
- User1: "Food" (EXPENSE)
- User1: "Food" (EXPENSE) ✗ VIOLATES
- User1: "Salary" (INCOME)
- User1: "Salary" (EXPENSE) ✓ ALLOWED (different type)
- User2: "Food" (EXPENSE) ✓ ALLOWED (different user)
```

---

### 4. Budget Table

**Purpose**: Monthly spending limits per category and overall

```sql
CREATE TABLE "Budget" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Spending limit
  limit DECIMAL(12, 2) NOT NULL CHECK (limit > 0),
  
  -- Time period
  month INT NOT NULL CHECK (month >= 1 AND month <= 12),
  year INT NOT NULL,
  
  -- Alert tracking
  lastAlertAcknowledgedAt TIMESTAMP NULL,
  
  -- Foreign keys
  userId UUID NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  categoryId UUID NULL REFERENCES "Category"(id) ON DELETE CASCADE,
  
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Prevent duplicate budgets for same period
  UNIQUE(userId, categoryId, month, year)
);

CREATE INDEX idx_budget_userId ON "Budget"(userId);
CREATE INDEX idx_budget_userId_categoryId ON "Budget"(userId, categoryId);
CREATE INDEX idx_budget_userId_month_year ON "Budget"(userId, month, year);
```

**Field Analysis**:

| Field | Type | Constraint | Reason |
|-------|------|-----------|--------|
| id | UUID | PK | Budget identifier |
| limit | DECIMAL(12, 2) | > 0 | Spending limit (must be positive) |
| month | INT | 1-12 | Which month |
| year | INT | NOT NULL | Which year |
| userId | UUID | FK NOT NULL | Budget owner |
| categoryId | UUID? | FK NULL | **KEY**: NULL = overall budget |
| lastAlertAcknowledgedAt | TIMESTAMP? | NULL | When alert was sent (prevents duplicates) |
| createdAt | TIMESTAMP | DEFAULT NOW() | Creation date |

**Key Design: Nullable categoryId**

```
Two types of budgets in ONE table:

1. Category Budget (categoryId NOT NULL)
   - Limit applies to specific category
   - Example: Food & Dining: ₹5000/month
   - Query: WHERE userId = $1 AND categoryId = 'food-id' AND month = 1 AND year = 2024

2. Overall Budget (categoryId IS NULL)
   - Limit applies to all expenses
   - Example: Total monthly spending: ₹30,000
   - Query: WHERE userId = $1 AND categoryId IS NULL AND month = 1 AND year = 2024

UNIQUE Constraint:
UNIQUE(userId, categoryId, month, year)

This prevents:
- Two "Food" budgets for Jan 2024 (same user, categoryId, month, year)
- BUT allows:
  - Food budget + Transport budget (different categoryIds)
  - Jan budget + Feb budget (different months)
  - User1 budget + User2 budget (different users)
  - Category budget + Overall budget (one has NULL categoryId)

Example data:
┌─────────┬──────────────────┬───────┬──────┐
│ userId  │ categoryId       │ month │ year │
├─────────┼──────────────────┼───────┼──────┤
│ user1   │ food-uuid        │   1   │ 2024 │ ← Category budget (Food)
│ user1   │ transport-uuid   │   1   │ 2024 │ ← Category budget (Transport)
│ user1   │ NULL             │   1   │ 2024 │ ← Overall budget
│ user1   │ food-uuid        │   2   │ 2024 │ ← Same category, different month ✓
└─────────┴──────────────────┴───────┴──────┘
```

**Spent Calculation Algorithm**:

```sql
-- For Category Budget
SELECT SUM(amount) as spent
FROM "Transaction"
WHERE userId = $1
  AND categoryId = $2
  AND date >= DATE_TRUNC('month', $3)  -- Start of month
  AND date < DATE_TRUNC('month', $3) + INTERVAL '1 month'
  AND type = 'EXPENSE';

-- For Overall Budget
SELECT SUM(amount) as spent
FROM "Transaction"
WHERE userId = $1
  AND date >= DATE_TRUNC('month', $3)
  AND date < DATE_TRUNC('month', $3) + INTERVAL '1 month'
  AND type = 'EXPENSE';
-- Note: No categoryId filter for overall budget

-- Alert Logic
spent_percentage = (spent / limit) * 100

IF spent_percentage >= 80 AND spent_percentage < 100:
  IF lastAlertAcknowledgedAt is NULL OR not same month:
    SEND_ALERT("80% warning")
    UPDATE lastAlertAcknowledgedAt = NOW()

IF spent_percentage >= 100:
  SEND_ALERT("Budget exceeded")
```

---

### 5. RecurringExpense Table

**Purpose**: Track subscriptions and recurring payments

```sql
CREATE TABLE "RecurringExpense" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  name VARCHAR(100) NOT NULL,
  amount DECIMAL(12, 2) NOT NULL CHECK (amount > 0),
  currency VARCHAR(3) DEFAULT 'INR',
  type VARCHAR(20) DEFAULT 'EXPENSE',  -- INCOME or EXPENSE
  frequency VARCHAR(20) NOT NULL,  -- DAILY, WEEKLY, MONTHLY, YEARLY
  
  isActive BOOLEAN DEFAULT true,
  nextDueDate TIMESTAMP NOT NULL,
  
  userId UUID NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  categoryId UUID NULL REFERENCES "Category"(id) ON DELETE SET NULL,
  
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  CONSTRAINT valid_type CHECK (type IN ('INCOME', 'EXPENSE')),
  CONSTRAINT valid_frequency CHECK (frequency IN ('DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'))
);

CREATE INDEX idx_recurringexpense_userId ON "RecurringExpense"(userId);
CREATE INDEX idx_recurringexpense_userId_isActive ON "RecurringExpense"(userId, isActive);
CREATE INDEX idx_recurringexpense_nextDueDate ON "RecurringExpense"(nextDueDate);
```

**Field Analysis**:

| Field | Type | Constraint | Reason |
|-------|------|-----------|--------|
| id | UUID | PK | Recurring expense ID |
| name | STRING | NOT NULL | Display name (Netflix, Gym) |
| amount | DECIMAL(12, 2) | > 0 | Payment amount per occurrence |
| currency | STRING | DEFAULT 'INR' | Currency |
| type | ENUM | EXPENSE (default) | Income/Expense |
| frequency | ENUM | DAILY/WEEKLY/MONTHLY/YEARLY | Recurrence pattern |
| isActive | BOOLEAN | DEFAULT true | Pause/resume |
| nextDueDate | DATETIME | NOT NULL | Next payment date |
| userId | UUID | FK NOT NULL | Owner |
| categoryId | UUID? | FK NULL | Category (optional) |
| createdAt | DATETIME | DEFAULT NOW() | Created date |

**Frequency Examples**:

```
Netflix subscription:
- amount: ₹499
- frequency: MONTHLY
- nextDueDate: 2024-02-05

Gym membership:
- amount: ₹2000
- frequency: MONTHLY
- nextDueDate: 2024-02-10

Salary (recurring income):
- amount: ₹50000
- type: INCOME
- frequency: MONTHLY
- nextDueDate: 2024-02-01

Daily coffee:
- amount: ₹100
- frequency: DAILY
- nextDueDate: 2024-01-15
```

---

### 6. Investment Table

**Purpose**: Track investment portfolio

```sql
CREATE TABLE "Investment" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  name VARCHAR(255) NOT NULL,
  amount DECIMAL(12, 2) NOT NULL CHECK (amount >= 0),
  date TIMESTAMP NOT NULL,
  
  userId UUID NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_investment_userId ON "Investment"(userId);
```

**Field Analysis**:

| Field | Type | Constraint | Reason |
|-------|------|-----------|--------|
| id | UUID | PK | Investment ID |
| name | STRING | NOT NULL | Investment name (Apple stock, MF) |
| amount | DECIMAL(12, 2) | >= 0 | Current value |
| date | DATETIME | NOT NULL | Date of investment/update |
| userId | UUID | FK NOT NULL | Owner |
| createdAt | DATETIME | DEFAULT NOW() | Created date |
| updatedAt | DATETIME | DEFAULT NOW() | Last modified |

**Could be Enhanced**:

```sql
-- More detailed investment tracking
CREATE TABLE "Investment" (
  id UUID PRIMARY KEY,
  
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50),  -- stock, mutual_fund, crypto, bond, etc.
  quantity DECIMAL(18, 8) NOT NULL,
  unitPrice DECIMAL(12, 2) NOT NULL,
  totalValue DECIMAL(18, 2) NOT NULL,  -- quantity * unitPrice
  
  purchaseDate TIMESTAMP NOT NULL,
  date TIMESTAMP NOT NULL,  -- Last update
  
  userId UUID NOT NULL REFERENCES "User"(id),
  
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Query: Portfolio value
SELECT SUM(totalValue) as portfolio_value
FROM "Investment"
WHERE userId = $1;
```

---

## Constraints & Relationships

### Primary Key Strategy

**UUID (UUID v4) instead of auto-increment INT**:

```
Benefits of UUID:
✓ Globally unique (safe for distributed systems)
✓ Non-sequential (doesn't reveal data volume to users)
✓ No coordination needed across servers
✓ Pre-generate before insert (no database hits for ID)
✓ Safe for public APIs (can't guess IDs)

Tradeoffs:
✗ Larger storage (16 bytes vs 4 bytes)
✗ Harder to remember/debug (vs simple ID: 123)
✗ Slower indexes (vs integer)

Decision: UUID is better for this application
- Security benefit worth storage cost
- Supports multiple servers/sharding later
```

### Foreign Key Relationships

**ON DELETE Cascade vs Set NULL**:

```sql
-- Cascade: Delete related records automatically
userId FK REFERENCES User(id) ON DELETE CASCADE
-- When user deletes account, ALL their data deleted

-- Set NULL: Orphan related records (soft delete)
categoryId FK REFERENCES Category(id) ON DELETE SET NULL
-- When category deleted, transactions keep but lose category

Strategy:
- User deletion → CASCADE (delete everything)
- Category deletion → SET NULL (preserve transaction history)
- Category deletion could also → RESTRICT (prevent if transactions exist)
```

### Unique Constraints

```sql
-- Email uniqueness (security: prevent account duplication)
UNIQUE(email)

-- Google ID uniqueness (OAuth: prevent account duplication)
UNIQUE(googleId)

-- Category uniqueness per user
UNIQUE(userId, name, type)

-- Budget uniqueness per period
UNIQUE(userId, categoryId, month, year)
```

### Check Constraints

```sql
-- Amount validation
CHECK (amount >= 0)
CHECK (limit > 0)

-- Enum validation (enforced at DB level)
CONSTRAINT valid_type CHECK (type IN ('INCOME', 'EXPENSE'))
CONSTRAINT valid_frequency CHECK (frequency IN ('DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'))

-- Month validation
CHECK (month >= 1 AND month <= 12)
```

---

## Indexing Strategy

### Index Design Principles

```
1. Lead with high-cardinality column (userId)
   - Filters to one user (biggest reduction)

2. Then add commonly filtered columns (date, categoryId, type)
   - Further reduces result set

3. Order matters (composite index)
   - (userId, date DESC) faster than (date, userId)

4. Avoid over-indexing
   - Each index slows writes (INSERT, UPDATE, DELETE)
   - Only index columns used in WHERE/JOIN/ORDER BY
```

### Index Plan

```sql
-- 1. Multi-tenancy filtering (CRITICAL)
CREATE INDEX idx_transaction_userId ON "Transaction"(userId);
CREATE INDEX idx_budget_userId ON "Budget"(userId);
CREATE INDEX idx_recurringexpense_userId ON "RecurringExpense"(userId);
CREATE INDEX idx_category_userId ON "Category"(userId);
CREATE INDEX idx_investment_userId ON "Investment"(userId);

-- 2. Date range queries (very common)
CREATE INDEX idx_transaction_userId_date ON "Transaction"(userId, date DESC);

-- 3. Category filtering (budget calculations)
CREATE INDEX idx_transaction_userId_categoryId ON "Transaction"(userId, categoryId);
CREATE INDEX idx_budget_userId_categoryId ON "Budget"(userId, categoryId);

-- 4. Type filtering (income vs expense)
CREATE INDEX idx_transaction_userId_type ON "Transaction"(userId, type);

-- 5. Status filtering
CREATE INDEX idx_recurringexpense_userId_isActive ON "RecurringExpense"(userId, isActive);

-- 6. Unique indexes (automatic from UNIQUE constraint)
CREATE UNIQUE INDEX idx_user_email ON "User"(email);
CREATE UNIQUE INDEX idx_user_googleId ON "User"(googleId);
CREATE UNIQUE INDEX idx_budget_userId_categoryId_month_year 
  ON "Budget"(userId, categoryId, month, year);
```

### Index Maintenance

```sql
-- Monitor slow queries
EXPLAIN ANALYZE
SELECT * FROM "Transaction"
WHERE userId = $1 AND date BETWEEN $2 AND $3
ORDER BY date DESC
LIMIT 25;

-- If USING FULL SCAN → add index
-- If USING INDEX SCAN → good

-- Rebuild fragmented indexes (after heavy deletes/updates)
REINDEX INDEX idx_transaction_userId_date;

-- Check index size
SELECT indexname, pg_size_pretty(pg_relation_size(indexrelid))
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY pg_relation_size(indexrelid) DESC;
```

---

## Query Optimization

### Common Query Patterns

**1. List transactions (with pagination)**

```sql
-- ✓ Optimized
SELECT * FROM "Transaction"
WHERE "userId" = $1
  AND date BETWEEN $2 AND $3
  AND type = 'EXPENSE'
ORDER BY date DESC
LIMIT 25 OFFSET 0;
-- Uses: idx_transaction_userId_date
-- Cost: ~1-5ms

-- ✗ Unoptimized
SELECT * FROM "Transaction"
WHERE type = 'EXPENSE'
AND date BETWEEN $1 AND $2
ORDER BY date DESC
LIMIT 25;
-- Full table scan: ~1000ms (1M records)
-- Missing userId filter!
```

**2. Get spending by category**

```sql
-- ✓ Optimized
SELECT "categoryId", SUM(amount) as spent, COUNT(*) as transaction_count
FROM "Transaction"
WHERE "userId" = $1
  AND date BETWEEN $2 AND $3
  AND type = 'EXPENSE'
GROUP BY "categoryId";
-- Uses: idx_transaction_userId_date (leading)
-- Aggregate after filtering: ~10-20ms

-- ✗ Unoptimized
SELECT c.name, SUM(t.amount) as spent
FROM "Category" c
LEFT JOIN "Transaction" t ON c.id = t."categoryId"
WHERE c."userId" = $1
ORDER BY spent DESC;
-- Multiple table scans
-- No date filter: sums ALL transactions
```

**3. Budget calculation (with null categoryId)**

```sql
-- Category budget
SELECT SUM(amount) as spent FROM "Transaction"
WHERE "userId" = $1
  AND "categoryId" = $2
  AND date BETWEEN $3 AND $4
  AND type = 'EXPENSE';
-- Uses: idx_transaction_userId_categoryId

-- Overall budget (categoryId IS NULL)
SELECT SUM(amount) as spent FROM "Transaction"
WHERE "userId" = $1
  AND date BETWEEN $2 AND $3
  AND type = 'EXPENSE';
-- Uses: idx_transaction_userId_date
-- No categoryId filter needed (intentionally)
```

**4. Recent activity**

```sql
-- ✓ Efficient
SELECT * FROM "Transaction"
WHERE "userId" = $1
ORDER BY "createdAt" DESC
LIMIT 10;
-- Could add: idx_transaction_userId_createdAt

-- Get N-most recent different types
(SELECT * FROM "Transaction" WHERE "userId" = $1 AND type = 'INCOME' ORDER BY "createdAt" DESC LIMIT 5)
UNION ALL
(SELECT * FROM "Transaction" WHERE "userId" = $1 AND type = 'EXPENSE' ORDER BY "createdAt" DESC LIMIT 5)
ORDER BY "createdAt" DESC;
```

### N+1 Query Problem

**Problem**: 
```
1 query to get budgets (N = 10 budgets)
+ N queries to get category for each budget (10 queries)
= 11 total queries (expensive!)

User waits: 10 × 20ms = 200ms extra
```

**Solution: Use JOIN or Eager Loading**

```sql
-- ✓ Optimized: Single query with JOIN
SELECT b.*, c.name as category_name
FROM "Budget" b
LEFT JOIN "Category" c ON b."categoryId" = c.id
WHERE b."userId" = $1
  AND b.month = $2
  AND b.year = $3;
-- 1 query: ~20ms

-- Or use Prisma's include:
const budgets = await prisma.budget.findMany({
  where: { userId: req.user.id, month: 1, year: 2024 },
  include: { category: true }  // Joins automatically
});
```

### Avoid Expensive Operations

```sql
-- ✗ Avoid: DISTINCT on large tables
SELECT DISTINCT category FROM Transaction WHERE userId = $1;

-- ✓ Better: Use GROUP BY or query categories table
SELECT DISTINCT "categoryId" FROM "Transaction" WHERE userId = $1;
-- or
SELECT id, name FROM "Category" WHERE userId = $1;

-- ✗ Avoid: OR conditions (defeats indexes)
SELECT * FROM Transaction
WHERE userId = $1 AND (type = 'INCOME' OR type = 'EXPENSE');

-- ✓ Better: Run separate queries, client merges
SELECT * FROM Transaction WHERE userId = $1 AND type = 'INCOME';
SELECT * FROM Transaction WHERE userId = $1 AND type = 'EXPENSE';

-- ✗ Avoid: LIKE '%...%' (full table scan)
SELECT * FROM Transaction WHERE description LIKE '%grocer%';

-- ✓ Better: Use full-text search or regex with index
-- Or keep search simple: LIKE 'grocer%' (leading match)
```

---

## Data Integrity

### Referential Integrity

**Foreign Key Constraints ensure**:
- No orphaned records (category deleted but transactions still reference it)
- Automatic cascade/set null based on configuration
- Database enforces (no application bugs can bypass)

```sql
-- Example: Prevent deleting category with transactions
ALTER TABLE "Transaction"
ADD CONSTRAINT fk_category
FOREIGN KEY ("categoryId") REFERENCES "Category"(id)
  ON DELETE RESTRICT;  -- Prevent deletion if transactions exist

-- User would get error:
-- "violates foreign key constraint 'fk_category'"
```

### Data Validation

**Multi-layer approach**:

```
Application Layer:
├─ Request validation (is amount > 0?)
├─ Authorization (does this belong to user?)
└─ Business logic (budget exceeded?)

Database Layer:
├─ Constraints (CHECK, UNIQUE, NOT NULL)
├─ Types (DECIMAL precision, ENUM values)
├─ Relationships (Foreign keys)
└─ Triggers (auto-update timestamps)

Never trust application alone (can have bugs)
Database is last line of defense
```

### Consistency Guarantees

**ACID Properties**:

```
Atomicity: Transaction succeeds or fails completely
- Create transaction + update budget = both or neither

Consistency: Data always valid
- Constraints prevent invalid states
- If INSERT fails → rollback

Isolation: Concurrent transactions don't interfere
- Two budget updates don't corrupt each other
- Depends on isolation level

Durability: Committed data survives crashes
- Once transaction confirmed → stored safely
- Even if server crashes, data survives
```

**Transaction Example**:

```javascript
// Create transaction AND check budget (atomic)
const result = await prisma.$transaction(async (tx) => {
  const newTx = await tx.transaction.create({
    data: {
      userId: req.user.id,
      amount: 1500,
      type: 'EXPENSE',
      categoryId: 'food-id'
    }
  });
  
  const spent = await tx.transaction.aggregate({
    _sum: { amount: true },
    where: { userId: req.user.id, categoryId: 'food-id' }
  });
  
  if (spent._sum.amount > 5000) {
    throw new Error('Budget exceeded');  // Rollback everything
  }
  
  return newTx;
});

// If error occurs:
// - Transaction rollback (newTx not created)
// - No partial state
```

---

## Scaling Strategy

### Vertical Scaling (Bigger Database)

```
Current: PostgreSQL 2vCPU, 4GB RAM
↓ (if hits limits)
Upgrade: PostgreSQL 4vCPU, 16GB RAM

Tradeoffs:
✓ Simple (no code changes)
✗ Expensive per upgrade
✗ Eventually hits ceiling (~64vCPU)
```

### Horizontal Scaling (Read Replicas)

```
Master (Read+Write)
├─ Replica 1 (Read-only)
├─ Replica 2 (Read-only)
└─ Replica 3 (Read-only)

Strategy:
- Writes go to master
- Reads go to replicas (load balanced)
- Replication lag ~100ms (acceptable)

Benefits:
✓ 4x read throughput
✓ Scales to 1M+ queries/second
✗ More operational complexity
✗ Stale reads (100ms lag)
✗ No benefit for write-heavy workloads
```

### Database Partitioning (Advanced)

**Not recommended yet, but future option**:

```sql
-- Partition by userId ranges
CREATE TABLE Transaction_Range (
  LIKE Transaction
) PARTITION BY RANGE (userId);

CREATE TABLE Transaction_0_1M PARTITION OF Transaction_Range
  FOR VALUES FROM (minvalue) TO ('2024-1000000');

CREATE TABLE Transaction_1M_2M PARTITION OF Transaction_Range
  FOR VALUES FROM ('2024-1000000') TO ('2024-2000000');

Benefits:
✓ Smaller indexes per partition
✓ Faster queries on specific users
✓ Can archive old partitions

Drawbacks:
✗ Operational complexity
✗ Harder to join across partitions
✗ Limited benefit unless tables > 100GB
```

### Archiving Old Data

```sql
-- Move old transactions to archive table
INSERT INTO Transaction_Archive_2022
SELECT * FROM Transaction
WHERE "userId" NOT IN (SELECT DISTINCT "userId" FROM Budget WHERE year = 2024)
  AND date < '2023-01-01';

DELETE FROM Transaction
WHERE date < '2023-01-01'
  AND NOT EXISTS (SELECT 1 FROM Budget WHERE year >= 2023);

-- Create index on archive
CREATE INDEX idx_archive_userId_date ON Transaction_Archive_2022(userId, date DESC);

-- Queries can UNION both tables
SELECT * FROM Transaction WHERE userId = $1 AND date >= '2023-01-01'
UNION ALL
SELECT * FROM Transaction_Archive_2022 WHERE userId = $1 AND date < '2023-01-01'
ORDER BY date DESC
LIMIT 25;
```

---

**Document Version**: 1.0  
**Last Updated**: 2024-01-15
