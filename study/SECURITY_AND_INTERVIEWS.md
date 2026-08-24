# Security & Interview Questions - Finance Tracker

> Complete guide to security implementation and system design interview questions with model answers.

---

## Table of Contents
1. [Security Architecture](#security-architecture)
2. [Common Interview Questions](#common-interview-questions)
3. [Deep-Dive Technical Questions](#deep-dive-technical-questions)
4. [Behavioral Questions](#behavioral-questions)

---

## Security Architecture

### Authentication & Authorization

#### Password Security

```
Bcrypt Implementation:
┌─────────────────────────────────────────┐
│ User enters password: "SecurePass123"    │
└────────────┬────────────────────────────┘
             │
┌────────────▼────────────────────────────┐
│ bcrypt.hash(password, 10 salt rounds)   │
│ ├─ Generate random salt (10 rounds)     │
│ ├─ Hash: (password + salt) repeated 2^10 times
│ └─ Result: $2b$10$... (60 chars)        │
└────────────┬────────────────────────────┘
             │
        ~50ms hashing
             │
┌────────────▼────────────────────────────┐
│ Database stores: $2b$10$X7dOp5f...      │
│ (Only hashed password, never plaintext) │
└────────────┬────────────────────────────┘
             │
    User tries to login
             │
┌────────────▼────────────────────────────┐
│ User enters: "SecurePass123"             │
│ bcrypt.compare(input, stored_hash)      │
│ Returns: true/false                     │
└─────────────────────────────────────────┘

Security Properties:
✓ Non-reversible (cannot decrypt to password)
✓ Salted (prevents rainbow tables)
✓ Slow (brute-force resistant: 50ms per attempt)
✓ Different hash per password (salt unique)

Attack Resistance:
- Brute-force: 100K attempts × 50ms = 1.4 hours (infeasible)
- Dictionary: Same salt per user, unique = protected
- Rainbow tables: Salt defeats pre-computed hashes
- Timing attacks: Constant-time comparison needed
```

**Implementation**:
```javascript
// Registration
const salt = await bcrypt.genSalt(10);
const hashed = await bcrypt.hash(password, salt);
await prisma.user.create({
  data: { email, password: hashed }
});

// Login
const user = await prisma.user.findUnique({ where: { email } });
const passwordMatch = await bcrypt.compare(password, user.password);
if (!passwordMatch) return 401;
```

#### JWT Token Security

```
Token Structure:
┌─────────────────────────────────────────────────────────────┐
│ Header.Payload.Signature                                    │
├─────────────────────────────────────────────────────────────┤
│ {"alg": "HS256", "typ": "JWT"}                              │
│ .                                                            │
│ {"userId": "uuid", "iat": 1705347000, "exp": 1706038200}   │
│ .                                                            │
│ HMACSHA256(header.payload, secret)                          │
└─────────────────────────────────────────────────────────────┘

Security Properties:
✓ Signed (cannot be modified without secret)
✓ Expiring (7-day auto-expiration)
✓ Verifiable (signature proves server created it)
✗ Not encrypted (payload visible, but encoded)

Key Points:
- Secret: 32+ random chars (ENV variable, never in code)
- Algorithm: HS256 (HMAC-SHA256) symmetric
- Expiration: 7 days (tradeoff between security and UX)
- No sensitive data in payload (anyone can decode)

Token Lifespan Example:
Created: 2024-01-08 10:30:00 (iat)
Expires: 2024-01-15 10:30:00 (exp)
Now: 2024-01-12 14:00:00
Status: Valid (5 days 20 hours remaining)
```

#### Multi-Tenancy Isolation

```
CRITICAL PATTERN: Every query must filter by userId

Vulnerable Code:
────────────────────────────────────────────────────────
const transactions = await prisma.transaction.findMany({
  where: { type: 'EXPENSE' }  // ✗ NO USER FILTER!
});
// Returns ALL users' transactions (security breach!)

Safe Code:
────────────────────────────────────────────────────────
const transactions = await prisma.transaction.findMany({
  where: {
    userId: req.user.id,  // ✓ USER FILTER REQUIRED
    type: 'EXPENSE'
  }
});
// Returns only this user's transactions

Defense in Depth:
1. Middleware: Validates JWT → sets req.user.id
2. Controller: Explicitly passes req.user.id to DB
3. Database: Foreign key prevents cross-user access
4. Schema: Unique constraints ensure data integrity

Example attack prevented:
┌─ Attacker token: user123
├─ Attempts: GET /api/transactions/user456-uuid
├─ Controller queries: userId = user123 (not user456)
├─ Database: Returns empty or 404
└─ Result: Cannot access user456's data ✓

Multi-layer Validation:
- JWT verification (is token valid?)
- userId matching (does token userId match resource?)
- Database constraints (enforced at DB level)
- Error messages (no info leak about other users)
```

### Input Validation

#### SQL Injection Prevention

```
Vulnerable Pattern:
────────────────────────────────────────────────────────
// String concatenation - NEVER DO THIS!
const query = `SELECT * FROM users WHERE email = '${email}'`
await db.query(query);

Attack:
email = "admin@example.com'; DROP TABLE users; --"
Query becomes: SELECT * FROM users WHERE email = 'admin@example.com'; DROP TABLE users; --'
Result: User table deleted! 💥

Safe Pattern: Parameterized Queries
────────────────────────────────────────────────────────
// Prisma (ORM) - handles parameterization automatically
const user = await prisma.user.findUnique({
  where: { email: userInput }  // ✓ Safe!
});

// SQL with parameters
const query = 'SELECT * FROM users WHERE email = $1';
const result = await db.query(query, [email]);

How it works:
- Database separates SQL structure from data
- Data treated as literal value, never executed
- Injection attempt: "DROP TABLE" is just string data
- Result: email='admin@example.com''; DROP TABLE users; --'
```

#### XSS Prevention

```
Vulnerable Pattern:
────────────────────────────────────────────────────────
<!-- User-submitted content in HTML -->
<div id="transaction-description">
  <!-- If userInput = "<img onerror=alert('XSS')>" -->
  <!-- This would execute JavaScript! -->
  document.getElementById('transaction-description').innerHTML = userInput;
</div>

Safe Pattern:
────────────────────────────────────────────────────────
// Vanilla JavaScript
document.getElementById('transaction-description').textContent = userInput;
// textContent treats input as text, not HTML

// React (auto-escapes)
<div>{transactionDescription}</div>  // Safe by default

// Server Response (HTML encoding)
Send: "Lunch & grocery <store>"
HTML entity encoding: "Lunch &amp; grocery &lt;store&gt;"
Browser renders: "Lunch & grocery <store>"

Content Security Policy (CSP) Header:
────────────────────────────────────────────────────────
app.use((req, res, next) => {
  res.setHeader("Content-Security-Policy", "default-src 'self'");
  next();
});

Prevents:
- Inline scripts: <script>alert('xss')</script> ✓ Blocked
- External scripts from random CDN ✓ Blocked
- Scripts from same domain ✓ Allowed
```

### API Security

#### CORS Configuration

```
Vulnerable:
────────────────────────────────────────────────────────
app.use(cors());  // Allow ALL origins!

Attack:
// Malicious website (evil.com)
<script>
  fetch('https://finance-tracker.com/api/transactions', {
    credentials: 'include'  // Sends your cookies/tokens
  }).then(r => r.json()).then(stealData);
</script>

Safe:
────────────────────────────────────────────────────────
app.use(cors({
  origin: ['https://finance-tracker.com', 'https://app.finance-tracker.com'],
  credentials: true,  // Allow credentials (cookies, auth headers)
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

How it works:
1. Browser checks CORS headers
2. If origin not in whitelist → request blocked
3. JavaScript cannot access response (CORS error)
4. Prevents data theft from malicious sites
```

#### Rate Limiting

```
Purpose: Prevent abuse and brute-force attacks

Without rate limiting:
┌─ Attacker tries 1M password combinations
├─ Each attempt: 50ms (bcrypt)
├─ Total time: 50,000,000ms = 14 hours
└─ Feasible to crack weak passwords

With rate limiting (100 req/min):
┌─ Attacker tries 100 attempts/minute
├─ After 100 attempts: IP blocked for 60s
├─ 1M attempts: 10,000 minutes = 7 days
└─ Infeasible (account locks before cracking)

Implementation:
────────────────────────────────────────────────────────
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 60 * 1000,  // 1 minute
  max: 100,              // 100 requests
  keyGenerator: (req) => req.user.id,  // Per-user
  message: 'Too many requests'
});

app.use('/api/', limiter);

Response when limit exceeded:
HTTP 429 Too Many Requests
X-RateLimit-Reset: 1705347120
```

### Data Encryption

#### At-Rest (Storage)

```
Current: Passwords hashed (irreversible)
- Cannot decrypt
- Bcrypt ensures security
- Good enough for passwords

Sensitive Fields (Future Enhancement):
- SSN, Bank Account Numbers
- Consider encryption (AES-256)

Encryption Pattern:
────────────────────────────────────────────────────────
const crypto = require('crypto');

// Encryption
const cipher = crypto.createCipher('aes-256-cbc', key);
let encrypted = cipher.update(sensitiveData, 'utf8', 'hex');
encrypted += cipher.final('hex');
// Store encrypted value in DB

// Decryption
const decipher = crypto.createDecipher('aes-256-cbc', key);
let decrypted = decipher.update(encrypted, 'hex', 'utf8');
decrypted += decipher.final('utf8');

Key Management:
- Never hardcode keys in source code
- Use environment variables
- Rotate keys periodically
- Different key per user (if supporting data export)
```

#### In-Transit (Network)

```
HTTPS/TLS Encryption:
┌─ Browser sends request to server
├─ TLS establishes secure channel (handshake)
├─ Data encrypted in transit
├─ Server receives encrypted request
├─ Response encrypted back to browser
└─ Attacker cannot intercept (only encrypted data visible)

Configuration:
────────────────────────────────────────────────────────
// Force HTTPS
app.use((req, res, next) => {
  if (req.header('x-forwarded-proto') !== 'https') {
    res.redirect(`https://${req.header('host')}${req.url}`);
  } else {
    next();
  }
});

Certificate Management:
- Use Let's Encrypt (free, auto-renewing)
- Render handles automatically
- TLS 1.3 (latest, most secure)
```

### Dependency Security

```
Risks:
1. Vulnerable packages with security flaws
2. Malicious packages (npm typosquatting)
3. Outdated packages (no security patches)

Mitigation:
────────────────────────────────────────────────────────
// Regular audits
npm audit  // Find vulnerabilities
npm audit fix  // Auto-fix if possible

// Lock dependencies
package-lock.json (already committed)
- Ensures same versions everywhere
- Prevents unexpected updates

// Dependency scanning
GitHub Security → Dependabot
- Automatic alerts for vulnerable packages
- Auto-generates PRs with fixes

// Monitor actively
npm update (monthly)
Review package updates
Test after updates
```

---

## Common Interview Questions

### Q1: Design a Personal Finance Tracker

**Expected Approach** (20-30 minutes):

**Step 1: Clarify Requirements (5 min)**
```
Ask interviewer:
1. Scale: How many users? 10K? 1M?
2. Features: Just tracking or recommendations?
3. Multi-device? Mobile app or web?
4. Real-time sync needed?
5. Search/analytics?

Assume (if not specified):
- 1M users, 1B transactions
- Web app first
- Email notifications
- Basic analytics
```

**Step 2: Define Core Entities (5 min)**
```
Entities:
- User (id, email, password, currency)
- Transaction (id, userId, amount, date, type, categoryId)
- Category (id, userId, name, type)
- Budget (id, userId, categoryId, limit, month, year)

Relationships:
- 1 User : M Transactions
- 1 User : M Categories
- 1 Category : M Transactions
- 1 User : M Budgets
```

**Step 3: Database Design (5 min)**
```
Storage: PostgreSQL (relational, ACID)

Key Design Decisions:
1. UUID for IDs (non-sequential, scalable)
2. DECIMAL(12,2) for amounts (precision)
3. Nullable categoryId in Budget (overall budget)
4. User ID on every query (multi-tenancy)

Indexes:
- (userId, date DESC) for pagination
- (userId, categoryId) for category filtering
- (userId, type) for income/expense
```

**Step 4: API Design (5 min)**
```
Endpoints:
- POST /auth/register, login
- GET /transactions, POST /transactions, PUT, DELETE
- GET /budgets, POST /budgets
- GET /ai/recommendations (AI features)

Authentication:
- Password hashing (bcrypt)
- JWT tokens (7-day expiry)
- Every request: Authorization header
- Every query: userId filter
```

**Step 5: Scalability (5 min)**
```
Phases:
- Phase 1: Single Node.js instance (10K users)
- Phase 2: Multiple instances (load balanced, 100K users)
- Phase 3: Redis cache (1M users, 90% query reduction)
- Phase 4: Read replicas for analytics (10M users)

Optimization:
- Pagination (max 100 items)
- Indexes on (userId, date)
- Archive old data (> 2 years)
```

**Step 6: Security (5 min)**
```
Layers:
1. Authentication: JWT tokens, bcrypt passwords
2. Authorization: userId filter on every query
3. Input validation: Type checking, XSS prevention
4. Data protection: HTTPS only, rate limiting
5. Monitoring: Log errors, alert on anomalies
```

**Interviewer May Follow Up**:
- How would you handle concurrent budget updates?
- What if AI service is down?
- How to optimize N+1 queries?
- How would you scale to 1B transactions?

---

### Q2: Database Schema Design - Budgets

**Question**: "Design a budget system that supports both category-specific budgets (e.g., 'Food': ₹5000) and overall budgets (total monthly: ₹30,000). Can you use a single table?"

**Answer**:

```sql
-- Single table design
CREATE TABLE "Budget" (
  id UUID PRIMARY KEY,
  userId UUID NOT NULL REFERENCES "User"(id),
  categoryId UUID NULL REFERENCES "Category"(id),  -- ← KEY!
  limit DECIMAL(12, 2) NOT NULL,
  month INT NOT NULL,
  year INT NOT NULL,
  createdAt TIMESTAMP DEFAULT NOW(),
  
  -- Unique constraint prevents duplicates
  UNIQUE(userId, categoryId, month, year)
);

Two budget types:
1. Category budget: categoryId NOT NULL
   Example: (user1, food-uuid, 1, 2024) = ₹5000 limit for Food

2. Overall budget: categoryId IS NULL
   Example: (user1, NULL, 1, 2024) = ₹30,000 limit for all
```

**Advantages**:
- Single table, no schema duplication
- Flexible (easy to query both types)
- Unique constraint prevents duplicates

**Query Difference**:
```sql
-- Category budget
SELECT SUM(amount) FROM Transaction
WHERE userId = $1 AND categoryId = $2
  AND date BETWEEN $3 AND $4 AND type = 'EXPENSE';

-- Overall budget (NO categoryId filter!)
SELECT SUM(amount) FROM Transaction
WHERE userId = $1
  AND date BETWEEN $3 AND $4 AND type = 'EXPENSE';
```

---

### Q3: Multi-Tenancy Security

**Question**: "How would you prevent user A from seeing user B's transactions?"

**Answer**:

```
Defense in Depth:

Layer 1: Authentication
├─ JWT verification
├─ Signature check (valid token)
└─ Expiration check (not expired)

Layer 2: Middleware
├─ Extract userId from JWT payload
└─ Attach to req.user.id

Layer 3: Application Logic
├─ ALWAYS pass req.user.id to database queries
├─ Example:
│  const txs = await prisma.transaction.findMany({
│    where: { userId: req.user.id }  // ← REQUIRED
│  })

Layer 4: Database Constraints
├─ Foreign key: userId references User(id)
├─ Indexes on userId for filtering
└─ Query execution (userId filter first, biggest reduction)

Layer 5: Error Handling
├─ Don't leak information about other users
├─ If transaction not found:
│  Return 404 (same as "not yours")
└─ Don't say "transaction belongs to user B"
```

**Code Example - WRONG**:
```javascript
// ✗ Vulnerable
app.get('/api/transactions/:id', async (req, res) => {
  const tx = await prisma.transaction.findUnique({
    where: { id: req.params.id }  // No userId filter!
  });
  return res.json(tx);  // Could be anyone's transaction
});
```

**Code Example - RIGHT**:
```javascript
// ✓ Safe
app.get('/api/transactions/:id', async (req, res) => {
  const tx = await prisma.transaction.findUnique({
    where: {
      id: req.params.id
    }
  });
  
  // Check authorization
  if (!tx || tx.userId !== req.user.id) {
    return res.status(404).json({ message: 'Not found' });
  }
  
  return res.json(tx);
});
```

---

### Q4: Handling Concurrent Updates

**Question**: "Two users create expenses simultaneously in the same budget. Both would exceed the budget limit. How do you handle this?"

**Answer**:

```
Scenario:
- Budget: Food = ₹5000/month
- Currently spent: ₹4900
- User A: Create ₹200 expense (total: ₹5100, exceeds)
- User B: Create ₹200 expense (total: ₹5100, exceeds)
- Both happen at the same microsecond

Database Solution:
────────────────────────────────────────────────────────
PostgreSQL uses MVCC (Multi-Version Concurrency Control):

Transaction A:                Transaction B:
BEGIN;                        BEGIN;
INSERT expense ₹200 ... ;    
(spent: ₹5100)
                             INSERT expense ₹200 ...
COMMIT;                       (also sees: ₹5100)
                             COMMIT;

Result: Both transactions succeed
Final spent: ₹5300 (exceeds budget)

Why this is OK:
1. Let both transactions succeed
2. Both trigger budget alerts (OK to send multiple)
3. Database constraints ensure data integrity (no lost updates)
4. Budget exceeded is detected, user sees warning

No Need for Locking:
────────────────────────────────────────────────────────
We don't need distributed locks here because:
✓ Budget is informational (not hard constraint)
✓ Exceeding by small amount acceptable
✓ User gets alert/warning (can take action)
✗ Locking would hurt scalability
✗ Complexity not worth it for budget feature

Alert Logic:
────────────────────────────────────────────────────────
After transaction creation:
1. Calculate current spent
2. Compare against budget.limit
3. If exceeded and no alert sent this month:
   - Send email alert
   - Update lastAlertAcknowledgedAt timestamp
4. Prevent duplicate alerts (check timestamp)
```

---

### Q5: AI Integration (Categorization)

**Question**: "How would you integrate an AI service to auto-categorize transactions? What if the service is slow or down?"

**Answer**:

```
Architecture:

POST /api/transactions
{
  "amount": 1500,
  "description": "Bought groceries at Whole Foods",
  "type": "EXPENSE"
  // categoryId not provided
}

Flow:
1. Validate input
2. Check if categoryId provided
3. If NOT provided:
   a. Call AI service (Groq API) → SYNC (wait for response)
   b. Get list of user's categories
   c. Prompt: "Categorize: ${description}"
   d. AI response: "Food & Dining"
   e. Match response to category (multi-level matching)
   f. Update transaction with category

4. Create transaction in database
5. Return 201 Created response

Why synchronous (not async)?
────────────────────────────────────────────────────────
✓ Better UX: User sees categorized transaction immediately
✗ Slower response if AI slow (but typically 50-200ms)

Implementation:
────────────────────────────────────────────────────────
async function categorizeExpense(description, categories) {
  try {
    // Call Groq API with timeout
    const response = await fetch('https://api.groq.com/...', {
      timeout: 5000  // 5-second timeout
    });
    
    const categoryName = response.choices[0].message.content;
    
    // Multi-level matching
    let matched = categories.find(c => 
      c.name.toLowerCase() === categoryName.toLowerCase()
    );
    
    if (!matched) {
      // Partial match (category name in response)
      matched = categories.find(c =>
        categoryName.toLowerCase().includes(c.name.toLowerCase())
      );
    }
    
    if (!matched && categoryName.length >= 3) {
      // Fuzzy match (first 3 chars)
      const start = categoryName.toLowerCase().substring(0, 3);
      matched = categories.find(c =>
        c.name.toLowerCase().substring(0, 3) === start
      );
    }
    
    return matched || null;  // null = no match found
    
  } catch (err) {
    if (err.code === 'TIMEOUT') {
      return null;  // Timeout: accept uncategorized
    }
    if (err.status === 503) {
      return null;  // Service down: accept uncategorized
    }
    throw err;  // Other errors: propagate
  }
}

Graceful Degradation:
────────────────────────────────────────────────────────
- AI unavailable? User adds transaction without category
- User can manually categorize later
- No transaction lost
- System continues operating
```

---

## Deep-Dive Technical Questions

### Q6: Scalability - From 10K to 1M Users

**Question**: "Walk me through scaling this app from 10K users to 1M users. What changes?"

**Answer** (Layered approach):

```
Phase 1: 10K Users (Current)
────────────────────────────────────────────────────────
- 1 Node.js instance (Render)
- 1 PostgreSQL instance (Neon)
- Estimated: 10-50 RPS (requests/second)
- DB connections: ~5-10
- Works fine

Phase 2: 50K-100K Users (Horizontal Scale)
────────────────────────────────────────────────────────
Bottleneck: CPU (Node.js is single-threaded)

Solution:
1. Run multiple Node.js instances (3-5)
2. Load balancer distributes traffic
3. Stateless design (JWT tokens)
4. Any server can handle any request

Changes:
- No code changes needed
- Deployment: Enable auto-scaling in Render
- Infrastructure cost: 3x-5x
- Throughput: 3-5x (50-250 RPS)

Verification:
- Deploy to multiple instances
- Test load balancing (requests round-robin)
- Monitor CPU per instance (should be balanced)
```

```
Phase 3: 100K-500K Users (Database Optimization)
────────────────────────────────────────────────────────
Bottleneck: Database I/O

Solution:
1. Add Redis cache layer
   - Cache category list (1-hour TTL)
   - Cache dashboard summary (5-min TTL)
   - Cache budget progress (1-min TTL)

2. Result:
   - 90% of queries hit cache (~1-5ms latency)
   - 10% hit database (~20-100ms latency)
   - Overall: 10% of database load

3. Indexes optimization
   - (userId, date DESC) for pagination
   - (userId, categoryId) for category queries
   - (userId, type) for type filtering

Changes:
- Add Redis code (cache hits/misses)
- Cache invalidation logic
- Monitor cache hit rate (target: >80%)
- Infrastructure: Add Redis tier (~$20-50/month)
```

```
Phase 4: 500K-1M Users (Read Scaling)
────────────────────────────────────────────────────────
Bottleneck: Read-heavy analytics queries

Solution:
1. Database read replicas (3 replicas)
   - Master: handles writes
   - Replicas: handle reads
   - Replication lag: ~100ms

2. Query routing
   - Write queries → Master
   - Read queries → Replicas (load balanced)
   - Monitoring: Replication lag

3. Example:
   - GET /api/transactions → Read replica
   - POST /api/transactions → Master
   - GET /ai/insights → Read replica (analytics)

Changes:
- Query router middleware
- Track which queries read vs write
- Handle replication lag in application
- Infrastructure: 4x database cost
```

```
Phase 5: 1M+ Users (Advanced Scaling)
────────────────────────────────────────────────────────
Options (pick strategically):

A. Sharding (by userId)
   - User 0-100K → Shard A
   - User 100K-200K → Shard B
   - Pros: Unlimited scalability
   - Cons: Operational complexity, distributed joins

B. Archive old data
   - Move transactions > 2 years old to archive table
   - Queries can UNION if needed
   - Keeps main table small and fast

C. Elasticsearch for search
   - If full-text search needed
   - Current app doesn't need (not in requirements)

Recommendation: Archive + read replicas
- Simpler than sharding
- Scales to 10B+ transactions
- Operational simplicity
```

---

### Q7: Error Handling - AI Service Down

**Question**: "Your app's AI categorization service (Groq) goes down. What happens to users? How do you handle it gracefully?"

**Answer**:

```
Scenario: Groq API returns 503 Service Unavailable

Current Code:
────────────────────────────────────────────────────────
async function createTransaction(req, res) {
  try {
    const { amount, description, type, categoryId } = req.body;
    
    // If no categoryId, try to categorize
    let finalCategoryId = categoryId;
    if (!categoryId && type === 'EXPENSE') {
      const category = await groqService.categorize(description);
      finalCategoryId = category.id;  // ← BREAKS IF GROQ DOWN
    }
    
    const tx = await prisma.transaction.create({
      data: { amount, type, description, categoryId: finalCategoryId, ... }
    });
    
    return res.status(201).json(tx);
  } catch (err) {
    return res.status(500).json({ message: 'Error' });
  }
}

Problem:
- If Groq down → entire transaction creation fails
- User cannot log any transactions
- Application unusable

Better Approach: Graceful Degradation
────────────────────────────────────────────────────────
async function createTransaction(req, res) {
  try {
    const { amount, description, type, categoryId } = req.body;
    
    // Create transaction FIRST (always succeeds)
    const tx = await prisma.transaction.create({
      data: {
        amount, type, description,
        categoryId: categoryId || null,  // Uncategorized OK
        userId: req.user.id
      }
    });
    
    // Try to categorize (non-blocking)
    if (!categoryId && type === 'EXPENSE') {
      try {
        const category = await groqService.categorize(description);
        await prisma.transaction.update({
          where: { id: tx.id },
          data: { categoryId: category.id }
        });
        // If succeeds: transaction now categorized
      } catch (aiError) {
        // Groq down? No problem!
        console.error('AI categorization failed:', aiError);
        // Transaction still exists (uncategorized)
        // User can categorize manually
      }
    }
    
    return res.status(201).json(tx);
  } catch (err) {
    console.error('Transaction creation failed:', err);
    return res.status(500).json({ message: 'Failed to create transaction' });
  }
}

Results:
1. User creates transaction: Always succeeds ✓
2. AI unavailable: Transaction uncategorized (still useful)
3. User can later: Categorize manually via UI
4. AI recovers: Categorization resumes automatically

Frontend Experience:
────────────────────────────────────────────────────────
Normal flow (AI working):
User creates "Lunch at Starbucks"
→ Returns: categoryId = "food-uuid", status 201
→ UI displays: Food & Dining category

Degraded flow (AI down):
User creates "Lunch at Starbucks"
→ Returns: categoryId = null, status 201
→ UI displays: Uncategorized
→ User can click "Suggest category" to retry
→ Or manually select category from dropdown

Server Logging:
────────────────────────────────────────────────────────
WARN: AI categorization timeout for tx-123 after 5s
WARN: Groq API returned 503 (service unavailable)
ALERT: AI service down (5+ failures in 5 minutes)
ALERT: Ops team should investigate
```

---

### Q8: Query N+1 Problem

**Question**: "You need to display 10 budgets with their category names. How do you avoid N+1 queries?"

**Answer**:

```
N+1 Problem:
────────────────────────────────────────────────────────
Query 1: Get all budgets
SELECT * FROM Budget WHERE userId = $1;
→ Result: 10 budgets

Queries 2-11: Get category for each budget
SELECT * FROM Category WHERE id = $1;  (repeat 10 times)
→ Total: 11 queries (1 + N)

Latency: 10 × 20ms = 200ms extra (wasteful!)

Solution 1: JOIN (SQL Level)
────────────────────────────────────────────────────────
SELECT b.*, c.name as category_name
FROM Budget b
LEFT JOIN Category c ON b.categoryId = c.id
WHERE b.userId = $1;

Result: 1 query
Latency: 20ms
Tradeoff: Slightly larger result (includes category data)

Solution 2: Eager Loading (Prisma)
────────────────────────────────────────────────────────
const budgets = await prisma.budget.findMany({
  where: { userId: req.user.id },
  include: { category: true }  // ← Eager load!
});

Prisma translates to optimal SQL:
- Uses JOIN or batch queries (automatic)
- Returns: budgets with category objects
- Latency: ~20ms (1-2 queries depending on Prisma)

Solution 3: Batch Loading
────────────────────────────────────────────────────────
// Get budgets
const budgets = await prisma.budget.findMany({
  where: { userId: req.user.id }
});

// Extract unique categoryIds
const categoryIds = [...new Set(budgets.map(b => b.categoryId).filter(Boolean))];

// Batch load categories
const categories = await prisma.category.findMany({
  where: { id: { in: categoryIds } }
});

// Merge in application
const categoryMap = categories.reduce((map, cat) => {
  map[cat.id] = cat;
  return map;
}, {});

const result = budgets.map(b => ({
  ...b,
  category: categoryMap[b.categoryId]
}));

Latency: 2 queries × 10ms = 20ms
Better than: 11 queries × 10ms = 110ms
```

**Best Practice**: Use Prisma's `include` for simple cases, manually batch for complex queries.

---

### Q9: Pagination at Scale

**Question**: "How would you handle pagination when a user has 1M transactions?"

**Answer**:

```
Problem: OFFSET is slow
────────────────────────────────────────────────────────
Query: GET /api/transactions?page=1000&limit=25

SQL:
SELECT * FROM Transaction
WHERE userId = $1
ORDER BY date DESC
LIMIT 25 OFFSET 24975;

Why slow?
- Database must skip first 24,975 rows
- Requires full table scan or index scan
- Then take 25 rows
- For page 10000: OFFSET 249975 (very slow)

Estimated latency:
- Page 1 (OFFSET 0): 5ms
- Page 100 (OFFSET 2475): 50ms
- Page 1000 (OFFSET 24975): 500ms
- Page 10000 (OFFSET 249975): 5000ms (5 seconds!)

Solution 1: Cursor-Based Pagination
────────────────────────────────────────────────────────
// Client sends cursor (or page token)
GET /api/transactions?limit=25&after=cursor-xyz

Server logic:
const cursor = req.query.after;
const transactions = await prisma.transaction.findMany({
  where: {
    userId: req.user.id,
    id: { gt: cursorId }  // Greater than cursor
  },
  take: 25,
  orderBy: { date: 'desc' }
});

const nextCursor = transactions[transactions.length - 1]?.id;

Response:
{
  "data": [...],
  "pageInfo": {
    "nextCursor": "next-cursor-token",
    "hasNextPage": true
  }
}

Advantage:
- No OFFSET needed
- Index on (userId, date DESC, id) can be used efficiently
- Constant time regardless of page number
- Reflects real-time data

Solution 2: Keyset Pagination
────────────────────────────────────────────────────────
// Include last row's sort key in next request
GET /api/transactions?limit=25&after_date=2024-01-10&after_id=uuid

Query:
SELECT * FROM Transaction
WHERE userId = $1
  AND (date < $2 OR (date = $2 AND id < $3))
ORDER BY date DESC, id DESC
LIMIT 25;

Advantage:
- Efficient (uses index)
- Works for multi-column sorting
- No special cursor encoding needed

Solution 3: Limit & Skip (Current, not ideal)
────────────────────────────────────────────────────────
Current implementation:
- Works fine for page 1-10
- Degrades after page 100
- Acceptable for most UX (users don't go to page 1000)

Recommendation:
- Use cursor-based pagination for production
- Current offset-based is fine for MVP
- Monitor performance (alert if slow queries)
- Switch to cursor when needed
```

---

## Behavioral Questions

### Q10: Conflict Resolution

**Question**: "You built this budget system. In production, it's alerting users incorrectly—sending 'budget exceeded' when they haven't exceeded it. What do you do?"

**Answer**:

```
Step 1: Reproduce (5 min)
────────────────────────────────────────────────────────
- Get user report with specifics
- Budget limit: ₹5000, Spent: ₹4800
- Alert received saying: Budget exceeded
- Check: Is ₹4800 > ₹5000? No (impossible)

Step 2: Investigate (10 min)
────────────────────────────────────────────────────────
// Check budget service code
function isBudgetExceeded(spent, limit) {
  return spent > limit;  // Correct
}

// Check calculation
const spent = await aggregateTransactions(...);
console.log('Calculated spent:', spent);  // ₹4800
console.log('Budget limit:', budget.limit);  // ₹5000
console.log('Exceeded?', spent > budget.limit);  // false

// Check query
SELECT SUM(amount) FROM Transaction WHERE categoryId = $1;
→ Returns: ₹4800 ✓

// Check alert logic
if (spent > limit) {
  sendAlert(...)  // Code is correct
}

// Wait, check the data types!
Spent type: String? Number? Decimal?
Limit type: String? Number? Decimal?

Found it!
────────────────────────────────────────────────────────
// Bug: String comparison instead of numeric
const spent = "4800";  // String!
const limit = 5000;    // Number!

"4800" > 5000
→ JavaScript coercion: "4800" → 4800 (number)
→ 4800 > 5000 = false (correct)

Wait, that's not it...

Oh! Race condition!
────────────────────────────────────────────────────────
// Timeline of events
T1: Transaction A created (food): +₹2500 (spent: ₹2500)
T2: Spend checked: 2500 < 5000 ✓ (no alert)
T3: Transaction B created (food): +₹2500 (spent: ₹5000)
T4: Spend checked: 5000 > 5000 ✓ (alert sent, correct)
T5: Transaction A auto-categorized
    - Actually belongs to "transport" not "food"
    - Food spending now: ₹2500
    - Transport spending now: ₹5000

User gets alert for exceeded food budget
But they actually haven't exceeded food budget!

Root cause:
- AI categorization is async
- Alert triggered before categorization complete
```

```
Step 3: Fix (5 min)
────────────────────────────────────────────────────────
Option A: Wait for categorization before alerting
────────────────────────────────────────────────────────
async function create(req, res) {
  const tx = await prisma.transaction.create({...});
  
  // Wait for categorization
  if (!categoryId && type === 'EXPENSE') {
    const category = await categorizeAndUpdate(tx.id);
    // Now tx.categoryId is set
  }
  
  // THEN check budget
  await checkBudget(tx);  // Accurate now
  
  return res.status(201).json(tx);
}

Downside: Slower response (must wait for AI)

Option B: Delay alert until category confirmed
────────────────────────────────────────────────────────
async function create(req, res) {
  const tx = await prisma.transaction.create({...});
  
  // Categorize async (non-blocking)
  categorizeAndUpdate(tx.id).catch(err => {
    console.error('Categorization failed:', err);
  });
  
  // Don't check budget yet!
  // Schedule budget check for later
  setTimeout(() => {
    checkBudget(tx).catch(err => console.error(err));
  }, 2000);  // Wait 2 seconds for categorization
  
  return res.status(201).json(tx);
}

Downside: Alert delayed (user waits)

Option C: Accept uncategorized, re-check when categorized
────────────────────────────────────────────────────────
async function create(req, res) {
  const tx = await prisma.transaction.create({...});
  
  // Check budget with current category only
  await checkBudget(tx);
  
  // Categorize async
  categorizeAndUpdate(tx.id)
    .then(() => {
      // Categorization complete, re-check budget
      checkBudget(tx);  // May trigger alert now
    })
    .catch(err => console.error('Categorization failed'));
  
  return res.status(201).json(tx);
}

Advantage: Fast response + accurate alerts
Downside: May send 2 alerts in edge cases

Chosen Fix: Option C
```

```
Step 4: Test Fix (5 min)
────────────────────────────────────────────────────────
// Test: Transaction initially uncategorized, then recategorized
1. Create expense with unclear description
2. Assert: uncategorized, no alert
3. Wait for categorization
4. Assert: now categorized
5. Assert: alert sent IF budget exceeded

Edge case testing:
- AI returns wrong category → re-check still works
- Multiple transactions simultaneously
- Budget update while transactions pending
```

```
Step 5: Deploy & Monitor (5 min)
────────────────────────────────────────────────────────
- Deploy fix to production
- Monitor alert emails (should be accurate now)
- Log: How often re-categorization happens
- Alert: If re-categorization fails repeatedly
- Dashboard: Track false positive rate
```

---

**Document Version**: 1.0  
**Last Updated**: 2024-01-15
