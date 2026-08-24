# API Design - Finance Tracker

> Complete REST API specification with endpoints, request/response formats, error handling, and examples.

---

## Table of Contents
1. [API Principles](#api-principles)
2. [Authentication](#authentication)
3. [Error Handling](#error-handling)
4. [Endpoint Specifications](#endpoint-specifications)
5. [Request/Response Examples](#requestresponse-examples)
6. [Pagination](#pagination)
7. [Rate Limiting](#rate-limiting)

---

## API Principles

### RESTful Design

```
REST = Representational State Transfer

Principles:
1. Resource-oriented URLs (nouns, not verbs)
   ✓ /api/transactions
   ✓ /api/transactions/:id
   ✗ /api/getTransactions
   ✗ /api/createTransaction

2. Standard HTTP methods
   GET    → Retrieve (safe, idempotent)
   POST   → Create (non-safe, non-idempotent)
   PUT    → Update (idempotent)
   DELETE → Remove (idempotent)

3. HTTP status codes communicate intent
   2xx: Success
   4xx: Client error
   5xx: Server error

4. Stateless (no server-side session)
   Each request contains all needed info
   JWT token in Authorization header
```

### URL Structure

```
https://api.finance-tracker.com/api/v1/resources

Scheme:   https (secure)
Host:     api.finance-tracker.com
Path:     /api/v1/resources
Version:  v1 (supports future v2)
Resource: plural noun
```

### Versioning Strategy

```
Option 1: URL versioning (chosen)
/api/v1/transactions → Current
/api/v2/transactions → Future (breaking changes)

Option 2: Header versioning
GET /api/transactions
Header: API-Version: 1

Option 1 preferred:
✓ Clear in browser/docs
✓ Easy debugging
✓ Simple caching
```

---

## Authentication

### JWT Token Structure

```
Format: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJ...(payload)...}

Breakdown:
┌─────────────────────────────────────────────────────────────┐
│ Header | Payload | Signature                               │
├─────────────────────────────────────────────────────────────┤
│ {"alg" │ {"useI  │ HMACSHA256(header.payload, secret)     │
│  :"HS2 │  d": "$ │                                         │
│  56"}  │  1"}    │ Signature verifies tampering didn't     │
│        │         │ occur (proves server signed it)        │
└─────────────────────────────────────────────────────────────┘

Full token structure:
{
  "alg": "HS256",
  "typ": "JWT"
}
.
{
  "userId": "123e4567-e89b-12d3-a456-426614174000",
  "iat": 1705347000,      // issued at (timestamp)
  "exp": 1706038200       // expires at (7 days)
}
.
signature...

Security:
- Secret: 32+ random characters
- Only server knows secret
- Cannot be faked without secret
- Expires automatically after 7 days
- Cannot be modified (signature would break)
```

### Login Flow

**Request**:
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123"
}
```

**Response**:
```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "email": "user@example.com",
    "name": "John Doe",
    "currency": "INR"
  }
}
```

**Frontend Storage**:
```javascript
// Store token
localStorage.setItem('authToken', response.token);

// Send on subsequent requests
fetch('/api/transactions', {
  headers: {
    'Authorization': 'Bearer ' + localStorage.getItem('authToken')
  }
});
```

### OAuth Login Flow

```
Step 1: Frontend initiates
GET /api/auth/google
→ Redirects to Google login

Step 2: User logs in with Google
(User sees Google's login page)

Step 3: Google redirects back
GET /api/auth/google/callback?code=XXX&state=YYY
→ Server exchanges code for access token

Step 4: Server creates JWT
User found/created
JWT generated
Response with token

Step 5: Frontend stores token
localStorage.setItem('authToken', token)
Redirect to dashboard

Step 6: Dashboard requests use JWT
GET /api/transactions
Header: Authorization: Bearer <JWT>
```

### Using Token in Requests

```http
GET /api/transactions
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

Response: List of transactions (only this user's)

---

GET /api/transactions
(No Authorization header)

Response: HTTP 401 Unauthorized
{
  "message": "Missing or invalid authorization token"
}
```

---

## Error Handling

### HTTP Status Codes

```
2xx Success:
200 OK               → GET, PUT successful
201 Created          → POST successful (resource created)
204 No Content       → DELETE successful (no body)

4xx Client Error:
400 Bad Request      → Invalid input (missing field, wrong type)
401 Unauthorized     → Missing/invalid JWT token
403 Forbidden        → Authorized but no permission to resource
404 Not Found        → Resource doesn't exist
409 Conflict         → Duplicate (e.g., email already exists)
422 Unprocessable    → Validation failed (semantic error)
429 Too Many Requests → Rate limit exceeded

5xx Server Error:
500 Internal Server Error → Unexpected error (bug)
503 Service Unavailable   → Database/AI service down
```

### Error Response Format

```json
{
  "message": "User-friendly error description",
  "code": "ERROR_CODE",
  "details": {
    "field": "description"
  },
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### Error Examples

**Example 1: Validation Error**
```http
POST /api/transactions
{
  "amount": "invalid",
  "type": "EXPENSE"
}

HTTP/1.1 400 Bad Request
{
  "message": "Validation failed",
  "code": "VALIDATION_ERROR",
  "details": {
    "amount": "must be a number",
    "date": "is required"
  }
}
```

**Example 2: Not Found**
```http
GET /api/transactions/invalid-uuid

HTTP/1.1 404 Not Found
{
  "message": "Transaction not found",
  "code": "NOT_FOUND"
}
```

**Example 3: Unauthorized**
```http
GET /api/transactions
(No Authorization header)

HTTP/1.1 401 Unauthorized
{
  "message": "Missing or invalid authorization token",
  "code": "UNAUTHORIZED"
}
```

**Example 4: Rate Limited**
```http
GET /api/transactions (100th request in 1 minute)

HTTP/1.1 429 Too Many Requests
{
  "message": "Rate limit exceeded. Max 100 requests per minute",
  "code": "RATE_LIMITED",
  "retryAfter": 45
}
```

### Error Handling Strategy

```javascript
// Controller level
try {
  const tx = await transactionService.create(data);
  res.status(201).json(tx);
} catch (err) {
  if (err.message.includes('Invalid category')) {
    return res.status(400).json({ message: err.message });
  }
  if (err.code === 'P2025') {  // Prisma "not found"
    return res.status(404).json({ message: 'Resource not found' });
  }
  console.error('Transaction create error:', err);
  res.status(500).json({ message: 'Failed to create transaction' });
}

// Key: Never expose internal errors to client
// Log internal details server-side for debugging
// Return generic user-friendly message to client
```

---

## Endpoint Specifications

### Authentication Endpoints

#### POST /api/auth/register

**Purpose**: Create new user account

**Request**:
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123"
}
```

**Validation**:
- name: required, string, 1-255 chars
- email: required, valid format, unique
- password: required, min 8 chars, complexity rules

**Response** (201 Created):
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "uuid",
    "email": "john@example.com",
    "name": "John Doe",
    "currency": "INR"
  }
}
```

**Error Cases**:
- 400: Invalid email format
- 409: Email already exists
- 422: Password too weak

---

#### POST /api/auth/login

**Purpose**: Authenticate user and get JWT token

**Request**:
```json
{
  "email": "john@example.com",
  "password": "SecurePass123"
}
```

**Response** (200 OK):
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "uuid",
    "email": "john@example.com",
    "name": "John Doe"
  }
}
```

**Error Cases**:
- 400: Missing email or password
- 401: Invalid credentials
- 404: User not found

---

#### GET /api/auth/verify

**Purpose**: Verify JWT token validity

**Headers**:
```
Authorization: Bearer <token>
```

**Response** (200 OK):
```json
{
  "valid": true,
  "user": {
    "id": "uuid",
    "email": "john@example.com"
  },
  "expiresAt": "2024-01-22T10:30:00Z"
}
```

**Error Cases**:
- 401: Invalid or expired token

---

### Transaction Endpoints

#### GET /api/transactions

**Purpose**: List user's transactions with filters

**Query Parameters**:
```
page=1                    // Page number (default: 1)
limit=25                  // Items per page (default: 25, max: 100)
type=EXPENSE              // Filter by type (INCOME/EXPENSE)
category=uuid             // Filter by category ID
from=2024-01-01           // Start date (YYYY-MM-DD)
to=2024-01-31             // End date (YYYY-MM-DD)
currency=INR              // Filter by currency
```

**Example**:
```
GET /api/transactions?page=2&limit=25&type=EXPENSE&from=2024-01-01&to=2024-01-31
Authorization: Bearer <token>
```

**Response** (200 OK):
```json
{
  "data": [
    {
      "id": "uuid",
      "userId": "uuid",
      "amount": "1500.50",
      "date": "2024-01-15T00:00:00Z",
      "type": "EXPENSE",
      "description": "Lunch at restaurant",
      "categoryId": "uuid",
      "category": {
        "id": "uuid",
        "name": "Food & Dining",
        "type": "EXPENSE"
      },
      "currency": "INR",
      "receiptUrl": null,
      "createdAt": "2024-01-15T10:30:00Z"
    }
  ],
  "pagination": {
    "page": 2,
    "limit": 25,
    "total": 1250,
    "totalPages": 50,
    "hasNextPage": true,
    "hasPreviousPage": true
  }
}
```

**Error Cases**:
- 401: Unauthorized
- 400: Invalid query parameters

---

#### POST /api/transactions

**Purpose**: Create new transaction

**Request**:
```json
{
  "amount": 1500.50,
  "date": "2024-01-15",
  "type": "EXPENSE",
  "description": "Lunch at restaurant",
  "categoryId": "uuid",
  "currency": "INR"
}
```

**Validation**:
- amount: required, number, > 0 (or negative for refunds)
- date: required, valid date, not future
- type: required, one of [INCOME, EXPENSE]
- description: optional, string, max 500
- categoryId: optional, must belong to user
- currency: optional, valid ISO code

**Flow**:
1. Validate input
2. If categoryId not provided and type=EXPENSE:
   - Call AI service to categorize
   - Match AI response to category
3. Create transaction
4. Calculate budget impact (async)
5. Return created transaction

**Response** (201 Created):
```json
{
  "id": "new-uuid",
  "userId": "uuid",
  "amount": "1500.50",
  "date": "2024-01-15T00:00:00Z",
  "type": "EXPENSE",
  "description": "Lunch",
  "categoryId": "food-uuid",
  "category": {
    "id": "food-uuid",
    "name": "Food & Dining"
  },
  "currency": "INR",
  "createdAt": "2024-01-15T10:35:00Z"
}
```

**Error Cases**:
- 400: Invalid amount or date
- 400: Income cannot be negative
- 404: Category not found or belongs to other user

**Latency**: ~300ms (includes AI inference)

---

#### PUT /api/transactions/:id

**Purpose**: Update transaction

**Request**:
```json
{
  "amount": 1600.00,
  "description": "Updated description",
  "categoryId": "new-category-uuid"
}
```

**Restrictions**:
- Cannot change type (security: prevent data manipulation)
- Can only update own transactions
- All other fields optional

**Response** (200 OK):
```json
{
  "id": "transaction-uuid",
  "amount": "1600.00",
  ...
}
```

**Error Cases**:
- 401: Unauthorized
- 403: Forbidden (not your transaction)
- 404: Transaction not found

---

#### DELETE /api/transactions/:id

**Purpose**: Delete transaction

**Request**:
```
DELETE /api/transactions/transaction-uuid
Authorization: Bearer <token>
```

**Response** (204 No Content):
```
(Empty body)
```

**Side Effects**:
- Budget progress recalculated
- Alerts re-checked

**Error Cases**:
- 401: Unauthorized
- 404: Transaction not found

---

### Budget Endpoints

#### GET /api/budgets

**Purpose**: List user's budgets for month

**Query Parameters**:
```
month=1        // Month number (1-12), default: current
year=2024      // Year, default: current
```

**Response** (200 OK):
```json
{
  "data": [
    {
      "id": "uuid",
      "userId": "uuid",
      "categoryId": "food-uuid",
      "category": {
        "id": "food-uuid",
        "name": "Food & Dining",
        "type": "EXPENSE"
      },
      "limit": "5000.00",
      "month": 1,
      "year": 2024,
      "createdAt": "2024-01-10T00:00:00Z"
    },
    {
      "id": "overall-uuid",
      "userId": "uuid",
      "categoryId": null,  // Overall budget
      "category": null,
      "limit": "30000.00",
      "month": 1,
      "year": 2024,
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

---

#### GET /api/budgets/progress

**Purpose**: Get budget progress with spending

**Query Parameters**:
```
month=1
year=2024
```

**Response** (200 OK):
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Food & Dining",
      "limit": "5000.00",
      "spent": "3200.50",
      "remaining": "1799.50",
      "percentageUsed": 64,
      "status": "OK",
      "categoryId": "food-uuid"
    },
    {
      "id": "overall-uuid",
      "name": "Overall Budget",
      "limit": "30000.00",
      "spent": "12500.00",
      "remaining": "17500.00",
      "percentageUsed": 42,
      "status": "OK",
      "categoryId": null
    }
  ]
}
```

**Status Values**:
- OK: 0-79% spent
- WARNING: 80-99% spent
- EXCEEDED: >= 100% spent

---

#### POST /api/budgets

**Purpose**: Create or update budget (upsert)

**Request**:
```json
{
  "categoryId": "food-uuid",  // null for overall budget
  "limit": 5000,
  "month": 1,
  "year": 2024
}
```

**Behavior**:
- If budget exists for (userId, categoryId, month, year): UPDATE
- If doesn't exist: CREATE

**Response** (201/200):
```json
{
  "id": "uuid",
  "limit": "5000.00",
  "month": 1,
  "year": 2024,
  "categoryId": "food-uuid",
  "createdAt": "2024-01-10T00:00:00Z"
}
```

---

#### DELETE /api/budgets/:id

**Purpose**: Delete budget

**Response** (204 No Content):
```
(Empty)
```

---

### AI Features Endpoints

#### POST /api/ai/categorize-expense

**Purpose**: Suggest category for transaction description

**Request**:
```json
{
  "description": "Bought groceries at Whole Foods"
}
```

**Flow**:
1. Get all user's categories
2. Call Groq API with prompt
3. Multi-level match response to category
4. Return best match with confidence

**Response** (200 OK):
```json
{
  "category": "Food & Dining",
  "categoryId": "uuid",
  "confidence": 0.95,
  "suggestions": []
}
```

**If no match**:
```json
{
  "category": null,
  "categoryId": null,
  "confidence": 0,
  "suggestions": [
    { "id": "uuid", "name": "Food & Dining" },
    { "id": "uuid", "name": "Groceries" }
  ],
  "message": "Could not confidently match category. Please select from suggestions."
}
```

**Error Cases**:
- 503: AI service unavailable

---

#### POST /api/ai/detect-category-type

**Purpose**: Auto-detect transaction type and category from description (CSV import)

**Request**:
```json
{
  "description": "Salary deposit from employer"
}
```

**Response** (200 OK):
```json
{
  "type": "INCOME",
  "category": "Salary",
  "categoryId": "uuid",
  "confidence": 0.98
}
```

---

#### GET /api/ai/budget-recommendations

**Purpose**: Get AI-powered budget suggestions

**Query Parameters**:
```
months=3   // Historical data to analyze (default: 3)
```

**Flow**:
1. Query last 3 months of transactions
2. Calculate average spending per category
3. Call Groq for personalized recommendations
4. Return suggestions with reasoning

**Response** (200 OK):
```json
{
  "recommendations": [
    {
      "category": "Food & Dining",
      "suggestedBudget": "5200.00",
      "averageSpending": "4800.00",
      "trend": "stable",
      "reasoning": "Your spending averaged ₹4,800 over 3 months. Recommended budget: ₹5,200 (10% buffer)"
    },
    {
      "category": "Transport",
      "suggestedBudget": "2500.00",
      "averageSpending": "2100.00",
      "trend": "increasing",
      "reasoning": "Transport spending trending up. Recommend ₹2,500 to accommodate"
    }
  ],
  "insight": "Your spending is stable. Food & Dining is 35% of expenses. Consider reducing by 10%."
}
```

---

#### GET /api/ai/financial-insights

**Purpose**: Generate personalized financial report

**Query Parameters**:
```
period=month   // month, quarter, year (default: month)
```

**Response** (200 OK):
```json
{
  "period": "January 2024",
  "summary": {
    "totalIncome": "50000.00",
    "totalExpenses": "12500.00",
    "netSavings": "37500.00",
    "savingsRate": 75,
    "transactionCount": 45
  },
  "categoryBreakdown": [
    {
      "category": "Food & Dining",
      "amount": "4800.00",
      "percentage": 38
    }
  ],
  "insights": "## Financial Health Report\n\n### Overall Assessment\n✓ Excellent savings rate (75%)\n✓ Stable spending patterns\n⚠ Food expenses higher than average\n\n### Recommendations\n1. Your savings rate is exceptional...",
  "trends": {
    "monthOverMonth": -5,  // Down 5% from previous month
    "anomalies": []
  }
}
```

---

### Category Endpoints

#### GET /api/categories

**Purpose**: List user's categories

**Query Parameters**:
```
type=EXPENSE   // Filter by type (INCOME/EXPENSE)
```

**Response** (200 OK):
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Food & Dining",
      "type": "EXPENSE",
      "createdAt": "2024-01-10T00:00:00Z"
    }
  ]
}
```

---

#### POST /api/categories

**Purpose**: Create custom category

**Request**:
```json
{
  "name": "Hobby Supplies",
  "type": "EXPENSE"
}
```

**Validation**:
- name: required, unique per user, max 100 chars
- type: required, one of [INCOME, EXPENSE]

**Response** (201 Created):
```json
{
  "id": "new-uuid",
  "name": "Hobby Supplies",
  "type": "EXPENSE",
  "userId": "uuid",
  "createdAt": "2024-01-15T10:30:00Z"
}
```

**Error Cases**:
- 409: Category name already exists for this user

---

### Dashboard Endpoints

#### GET /api/dashboard/summary

**Purpose**: Get summary for dashboard cards

**Query Parameters**:
```
month=1    // Month to summarize (default: current)
year=2024
```

**Response** (200 OK):
```json
{
  "month": "January 2024",
  "income": "50000.00",
  "expenses": "12500.00",
  "savings": "37500.00",
  "savingsRate": 75,
  "transactions": 45,
  "previousMonthExpenses": "11500.00",  // Month-over-month comparison
  "expenseChange": 8.7  // % change (up 8.7%)
}
```

---

#### GET /api/dashboard/category-breakdown

**Purpose**: Spending distribution by category (for pie chart)

**Response** (200 OK):
```json
{
  "data": [
    {
      "category": "Food & Dining",
      "amount": "4800.00",
      "percentage": 38.4,
      "color": "#FF6B6B"
    },
    {
      "category": "Transport",
      "amount": "2100.00",
      "percentage": 16.8,
      "color": "#4ECDC4"
    }
  ],
  "totalExpenses": "12500.00"
}
```

---

### Recurring Expense Endpoints

#### GET /api/recurring-expenses

**Purpose**: List user's recurring expenses

**Query Parameters**:
```
isActive=true  // Filter by active status (default: true)
```

**Response** (200 OK):
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Netflix subscription",
      "amount": "499.00",
      "frequency": "MONTHLY",
      "type": "EXPENSE",
      "isActive": true,
      "nextDueDate": "2024-02-05T00:00:00Z",
      "categoryId": "entertainment-uuid",
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

---

#### POST /api/recurring-expenses

**Purpose**: Create recurring expense

**Request**:
```json
{
  "name": "Gym membership",
  "amount": 2000,
  "frequency": "MONTHLY",
  "type": "EXPENSE",
  "categoryId": "fitness-uuid",
  "nextDueDate": "2024-02-10"
}
```

**Response** (201 Created):
```json
{
  "id": "new-uuid",
  ...
}
```

---

## Request/Response Examples

### Complete Flow: Create Transaction

**Step 1: Login**

Request:
```bash
curl -X POST https://api.finance-tracker.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123"
  }'
```

Response:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiIxMjNlNDU2Ny1lODliLTEyZDMtYTQ1Ni00MjY2MTQxNzQwMDAiLCJpYXQiOjE3MDUzNDcwMDAsImV4cCI6MTcwNjAzODIwMH0.signature",
  "user": {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "email": "user@example.com",
    "name": "John Doe"
  }
}
```

**Step 2: Get Categories**

Request:
```bash
curl https://api.finance-tracker.com/api/categories \
  -H "Authorization: Bearer eyJhbGc..."
```

Response:
```json
{
  "data": [
    { "id": "food-uuid", "name": "Food & Dining", "type": "EXPENSE" },
    { "id": "transport-uuid", "name": "Transport", "type": "EXPENSE" }
  ]
}
```

**Step 3: Create Transaction**

Request:
```bash
curl -X POST https://api.finance-tracker.com/api/transactions \
  -H "Authorization: Bearer eyJhbGc..." \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 1500.50,
    "date": "2024-01-15",
    "type": "EXPENSE",
    "description": "Lunch at restaurant",
    "categoryId": "food-uuid"
  }'
```

Response:
```json
{
  "id": "tx-uuid-001",
  "userId": "123e4567-e89b-12d3-a456-426614174000",
  "amount": "1500.50",
  "date": "2024-01-15T00:00:00Z",
  "type": "EXPENSE",
  "description": "Lunch at restaurant",
  "categoryId": "food-uuid",
  "category": {
    "id": "food-uuid",
    "name": "Food & Dining"
  },
  "currency": "INR",
  "createdAt": "2024-01-15T10:35:00Z"
}
```

**Step 4: Get Budget Progress**

Request:
```bash
curl "https://api.finance-tracker.com/api/budgets/progress?month=1&year=2024" \
  -H "Authorization: Bearer eyJhbGc..."
```

Response:
```json
{
  "data": [
    {
      "id": "budget-uuid-food",
      "name": "Food & Dining",
      "limit": "5000.00",
      "spent": "3200.50",
      "remaining": "1799.50",
      "percentageUsed": 64,
      "status": "OK"
    }
  ]
}
```

---

## Pagination

### Pagination Strategy

```
Cursor-based pagination is better for large datasets, but offset-based is simpler:
```

### Offset-Based (Chosen)

```javascript
Query: GET /api/transactions?page=2&limit=25

Calculation:
page = 2
limit = 25
offset = (page - 1) * limit = 25
total = 1250

SQL:
SELECT * FROM Transaction
WHERE userId = $1
ORDER BY date DESC
LIMIT 25
OFFSET 25;

Metadata:
{
  "pagination": {
    "page": 2,
    "limit": 25,
    "total": 1250,
    "totalPages": 50,
    "hasNextPage": true,
    "hasPreviousPage": true
  }
}

Limitations:
- Large offsets are slow (OFFSET 1000000)
- Doesn't reflect inserts/deletes between requests
- Good for UI pagination (pages 1, 2, 3...)
```

### Cursor-Based (Future Enhancement)

```javascript
Query: GET /api/transactions?limit=25&after=cursor-xyz

More efficient for large datasets:
- No offset calculation
- Reflects real-time data
- Used by Twitter, GitHub APIs

Would implement when pagination becomes bottleneck
```

---

## Rate Limiting

### Rate Limit Strategy

```
Per-user limits:
- 100 requests per minute
- 10,000 requests per day

Response Headers:
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 87
X-RateLimit-Reset: 1705347120 (Unix timestamp)

When exceeded:
HTTP 429 Too Many Requests
{
  "message": "Rate limit exceeded",
  "retryAfter": 45,
  "code": "RATE_LIMITED"
}
```

### Implementation

```javascript
// Middleware using Redis
const rateLimit = require('express-rate-limit');

app.use('/api/', rateLimit({
  windowMs: 60 * 1000,  // 1 minute
  max: 100,              // 100 requests max
  keyGenerator: (req) => req.user.id,  // Per user
  skip: (req) => req.user.role === 'admin',  // Admins exempt
  message: 'Too many requests'
}));
```

---

**Document Version**: 1.0  
**Last Updated**: 2024-01-15
