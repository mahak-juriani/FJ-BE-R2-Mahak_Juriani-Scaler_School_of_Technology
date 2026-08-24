# Test-Driven Development (TDD) Guide
## Finance Tracker Application v1.0.0

**Version**: 1.0.0  
**Created**: 2026-08-22  
**Author**: Mahak Juriani  
**Framework Focus**: Jest, Supertest (Node.js/Express)

---

## Table of Contents

1. [TDD Philosophy](#tdd-philosophy)
2. [Testing Strategy](#testing-strategy)
3. [Test Setup & Configuration](#test-setup--configuration)
4. [Unit Tests](#unit-tests)
5. [Integration Tests](#integration-tests)
6. [End-to-End Tests](#end-to-end-tests)
7. [API Testing](#api-testing)
8. [Database Testing](#database-testing)
9. [Mocking Strategies](#mocking-strategies)
10. [Test Coverage](#test-coverage)
11. [CI/CD Integration](#cicd-integration)
12. [Common Testing Patterns](#common-testing-patterns)
13. [Test Examples](#test-examples)

---

## TDD Philosophy

### The TDD Cycle: Red-Green-Refactor

```
Step 1: RED
└─> Write a test that fails
└─> No implementation exists yet
└─> Verify the test fails for the right reason

Step 2: GREEN
└─> Write minimum code to pass test
└─> Don't over-engineer
└─> Get test passing as fast as possible

Step 3: REFACTOR
└─> Clean up implementation
└─> Extract reusable functions
└─> Maintain test passing
└─> Improve code quality
```

### Benefits for Finance Tracker

1. **Security**: Test authentication and authorization extensively
2. **Accuracy**: Catch calculation errors before production
3. **Reliability**: Prevent regressions in critical flows
4. **Documentation**: Tests document expected behavior
5. **Confidence**: Deploy with assurance

### Anti-patterns to Avoid

```javascript
❌ Writing tests AFTER code
❌ Testing implementation details instead of behavior
❌ Using real external services in tests (Groq API, SendGrid)
❌ Tests that depend on other tests
❌ Not testing error cases
❌ Over-mocking (testing test doubles instead of code)
```

---

## Testing Strategy

### Test Pyramid

```
        ▲
       /|\
      / | \
     /  |  \
    /   |   \
   / E2E|    \
  /_____|_____\
  /     |     \
 /Integration  \
/_____|_________\
/     |         \
/ Unit|Tests     \
/_____|___________\

Ratio: 70% Unit, 20% Integration, 10% E2E
```

### Test Coverage Goals

| Component | Coverage | Priority |
|-----------|----------|----------|
| Authentication | 100% | Critical |
| Authorization | 100% | Critical |
| Transaction CRUD | 95% | High |
| Budget Calculations | 100% | Critical |
| AI Integration | 90% | High |
| Dashboard Queries | 80% | Medium |
| Error Handling | 85% | High |
| Validators | 100% | Critical |

### What to Test

**MUST TEST**:
- Authentication flows (login, register, OAuth)
- Authorization checks (user can't see others' data)
- Financial calculations (budgets, totals)
- Database operations (CRUD, filtering)
- Error conditions (invalid input, missing resources)
- AI service integration (success and failures)
- Rate limiting and security headers

**SHOULD TEST**:
- Dashboard aggregations
- CSV import parsing
- Email sending (mocked)
- Pagination logic
- Filter combinations
- Edge cases (0 balance, future dates)

**NICE TO TEST**:
- UI interactions (if using Selenium/Playwright)
- Frontend validation
- Performance benchmarks
- Load testing
- Browser compatibility

**DON'T TEST**:
- External library behavior (Express, Prisma, bcrypt)
- Node.js runtime
- Third-party API implementations

---

## Test Setup & Configuration

### Installation

```bash
npm install --save-dev jest supertest @types/jest
npm install --save-dev dotenv-cli  # For .env.test
npm install --save-dev @prisma/client  # ORM testing
```

### Jest Configuration

**File**: `jest.config.js`

```javascript
module.exports = {
  testEnvironment: 'node',
  coverageDirectory: 'coverage',
  testPathIgnorePatterns: ['/node_modules/', '/dist/'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/server.js',
    '!src/**/*.test.js',
  ],
  testMatch: ['**/__tests__/**/*.js', '**/?(*.)+(spec|test).js'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};
```

### Jest Setup File

**File**: `jest.setup.js`

```javascript
// Load test environment variables
require('dotenv').config({ path: '.env.test' });

// Set test database URL
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/finance_tracker_test';
process.env.JWT_SECRET = 'test-secret-key-for-testing-only';
process.env.NODE_ENV = 'test';

// Mock external services
jest.mock('../services/groqService');
jest.mock('../services/emailService');

// Global test timeout
jest.setTimeout(10000);
```

### Test Environment File

**File**: `.env.test`

```env
NODE_ENV=test
DATABASE_URL=postgresql://test:test@localhost:5432/finance_tracker_test
PORT=5001
JWT_SECRET=test-secret-32-characters-long-min
JWT_EXPIRATION=24h
GROQ_API_KEY=test-key-will-be-mocked
GOOGLE_CLIENT_ID=test-client-id
GOOGLE_CLIENT_SECRET=test-client-secret
SENDGRID_API_KEY=test-sendgrid-key
```

### NPM Scripts

**File**: `package.json`

```json
{
  "scripts": {
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "test:integration": "jest --testPathPattern=integration",
    "test:e2e": "jest --testPathPattern=e2e",
    "test:unit": "jest --testPathPattern=unit"
  }
}
```

### Test Database Setup

**Script**: `test-setup.js`

```javascript
// Run before tests
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function setupTestDatabase() {
  try {
    // Drop existing test tables
    await prisma.$executeRawUnsafe(`
      DROP SCHEMA IF EXISTS public CASCADE;
      CREATE SCHEMA public;
    `);

    // Run migrations
    const { exec } = require('child_process');
    await new Promise((resolve, reject) => {
      exec('npx prisma migrate deploy', (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    console.log('✓ Test database setup complete');
  } catch (err) {
    console.error('✗ Test database setup failed:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

setupTestDatabase();
```

**Run Before Tests**:
```bash
npm run test:setup && npm test
```

---

## Unit Tests

### Definition
Tests a single function or class in isolation, with external dependencies mocked.

### Structure

```javascript
describe('AuthController.register', () => {
  let prisma;
  let bcrypt;

  beforeEach(() => {
    // Setup before each test
    prisma = require('@prisma/client');
    bcrypt = require('bcrypt');
  });

  afterEach(() => {
    // Cleanup after each test
    jest.clearAllMocks();
  });

  test('should create a new user with hashed password', async () => {
    // Arrange
    const userData = {
      name: 'John Doe',
      email: 'john@example.com',
      password: 'SecurePass123!',
    };

    // Mock dependencies
    jest.spyOn(prisma.user, 'create').mockResolvedValue({
      id: 'uuid-123',
      ...userData,
      password: 'hashed_password',
    });

    jest.spyOn(bcrypt, 'hash').mockResolvedValue('hashed_password');

    // Act
    const result = await registerUser(userData);

    // Assert
    expect(result.id).toBe('uuid-123');
    expect(bcrypt.hash).toHaveBeenCalledWith(userData.password, 10);
    expect(prisma.user.create).toHaveBeenCalled();
  });

  test('should throw error if email already exists', async () => {
    // Arrange
    const userData = {
      name: 'Jane Doe',
      email: 'existing@example.com',
      password: 'SecurePass123!',
    };

    jest.spyOn(prisma.user, 'findUnique').mockResolvedValue({ id: 'uuid-456' });

    // Act & Assert
    await expect(registerUser(userData)).rejects.toThrow('Email already in use');
  });
});
```

### Unit Test Examples

#### Authentication Service

**File**: `src/services/__tests__/authService.test.js`

```javascript
const { registerUser, loginUser } = require('../authService');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

jest.mock('bcrypt');
jest.mock('jsonwebtoken');

const prisma = new PrismaClient();

describe('Auth Service', () => {
  describe('registerUser', () => {
    test('should hash password with 10 rounds', async () => {
      bcrypt.hash.mockResolvedValue('hashed');

      const user = {
        name: 'Test',
        email: 'test@example.com',
        password: 'Pass123!',
      };

      await registerUser(user);

      expect(bcrypt.hash).toHaveBeenCalledWith('Pass123!', 10);
    });

    test('should reject weak passwords', async () => {
      const user = {
        name: 'Test',
        email: 'test@example.com',
        password: '123', // Too short
      };

      await expect(registerUser(user)).rejects.toThrow('Password too weak');
    });

    test('should reject invalid email format', async () => {
      const user = {
        name: 'Test',
        email: 'not-an-email',
        password: 'SecurePass123!',
      };

      await expect(registerUser(user)).rejects.toThrow('Invalid email');
    });
  });

  describe('loginUser', () => {
    test('should return JWT token on successful login', async () => {
      bcrypt.compare.mockResolvedValue(true);
      jwt.sign.mockReturnValue('token-xyz');

      const result = await loginUser('user@example.com', 'password');

      expect(result.token).toBe('token-xyz');
      expect(jwt.sign).toHaveBeenCalled();
    });

    test('should reject invalid credentials', async () => {
      bcrypt.compare.mockResolvedValue(false);

      await expect(
        loginUser('user@example.com', 'wrong-password')
      ).rejects.toThrow('Invalid credentials');
    });
  });
});
```

#### Budget Service

**File**: `src/services/__tests__/budgetService.test.js`

```javascript
const { calculateBudgetProgress } = require('../budgetService');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

describe('Budget Service', () => {
  describe('calculateBudgetProgress', () => {
    test('should calculate remaining budget correctly', async () => {
      const budget = {
        limit: 5000,
        spent: 3200,
      };

      const progress = calculateBudgetProgress(budget);

      expect(progress.remaining).toBe(1800);
      expect(progress.percentUsed).toBe(64);
      expect(progress.status).toBe('yellow');
    });

    test('should return red status when over budget', () => {
      const budget = {
        limit: 5000,
        spent: 5500,
      };

      const progress = calculateBudgetProgress(budget);

      expect(progress.status).toBe('red');
      expect(progress.remaining).toBe(-500);
      expect(progress.percentUsed).toBe(110);
    });

    test('should return green status when under 70%', () => {
      const budget = {
        limit: 5000,
        spent: 3000,
      };

      const progress = calculateBudgetProgress(budget);

      expect(progress.status).toBe('green');
    });

    test('should handle zero spent', () => {
      const budget = {
        limit: 5000,
        spent: 0,
      };

      const progress = calculateBudgetProgress(budget);

      expect(progress.remaining).toBe(5000);
      expect(progress.percentUsed).toBe(0);
    });

    // Edge case: division by zero prevention
    test('should handle zero limit gracefully', () => {
      const budget = {
        limit: 0,
        spent: 100,
      };

      expect(() => calculateBudgetProgress(budget)).toThrow(
        'Budget limit must be greater than 0'
      );
    });
  });

  describe('getSpentAmount', () => {
    test('should sum transaction amounts for category', async () => {
      const userId = 'user-123';
      const categoryId = 'cat-456';
      const month = 8;
      const year = 2026;

      // This would query database
      const spent = await getSpentAmount(userId, categoryId, month, year);

      expect(typeof spent).toBe('number');
      expect(spent).toBeGreaterThanOrEqual(0);
    });

    test('should return 0 if no transactions exist', async () => {
      const userId = 'user-no-trans';
      const categoryId = 'cat-456';

      const spent = await getSpentAmount(userId, categoryId, 8, 2026);

      expect(spent).toBe(0);
    });
  });
});
```

---

## Integration Tests

### Definition
Tests multiple components working together (e.g., controller + service + database).

### Integration Test Example

**File**: `src/__tests__/integration/transactions.integration.test.js`

```javascript
const request = require('supertest');
const app = require('../../app');
const { PrismaClient } = require('@prisma/client');
const jwt = require('jsonwebtoken');

const prisma = new PrismaClient();

describe('Transaction Integration Tests', () => {
  let userId;
  let token;
  let categoryId;

  beforeAll(async () => {
    // Create test user
    const user = await prisma.user.create({
      data: {
        name: 'Test User',
        email: `test-${Date.now()}@example.com`,
        password: 'hashed_password',
        provider: 'LOCAL',
      },
    });

    userId = user.id;

    // Generate JWT token
    token = jwt.sign({ userId }, process.env.JWT_SECRET);

    // Create test category
    const category = await prisma.category.create({
      data: {
        name: 'Food & Dining',
        type: 'EXPENSE',
        userId,
      },
    });

    categoryId = category.id;
  });

  afterAll(async () => {
    // Cleanup
    await prisma.transaction.deleteMany({ where: { userId } });
    await prisma.category.deleteMany({ where: { userId } });
    await prisma.user.delete({ where: { id: userId } });
    await prisma.$disconnect();
  });

  describe('POST /api/transactions', () => {
    test('should create transaction and return 201', async () => {
      const transactionData = {
        amount: 450.50,
        description: 'Lunch at restaurant',
        date: new Date().toISOString(),
        type: 'EXPENSE',
        categoryId,
      };

      const response = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${token}`)
        .send(transactionData);

      expect(response.status).toBe(201);
      expect(response.body.id).toBeDefined();
      expect(response.body.amount).toBe(450.50);
      expect(response.body.description).toBe('Lunch at restaurant');
    });

    test('should reject invalid amount', async () => {
      const response = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          amount: -100,
          description: 'Invalid',
          type: 'EXPENSE',
          categoryId,
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toMatch(/amount/i);
    });

    test('should require authorization', async () => {
      const response = await request(app).post('/api/transactions').send({
        amount: 100,
        description: 'Test',
      });

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/transactions', () => {
    beforeAll(async () => {
      // Create test transactions
      await prisma.transaction.createMany({
        data: [
          {
            userId,
            categoryId,
            amount: 100,
            description: 'Transaction 1',
            date: new Date(),
            type: 'EXPENSE',
          },
          {
            userId,
            categoryId,
            amount: 200,
            description: 'Transaction 2',
            date: new Date(),
            type: 'EXPENSE',
          },
        ],
      });
    });

    test('should list user transactions', async () => {
      const response = await request(app)
        .get('/api/transactions')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data).toBeDefined();
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThanOrEqual(2);
    });

    test('should filter by category', async () => {
      const response = await request(app)
        .get(`/api/transactions?category=${categoryId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.every((t) => t.categoryId === categoryId)).toBe(
        true
      );
    });

    test('should support pagination', async () => {
      const response = await request(app)
        .get('/api/transactions?page=1&limit=1')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.length).toBeLessThanOrEqual(1);
      expect(response.body.pagination).toBeDefined();
      expect(response.body.pagination.page).toBe(1);
      expect(response.body.pagination.limit).toBe(1);
    });
  });

  describe('PUT /api/transactions/:id', () => {
    let transactionId;

    beforeAll(async () => {
      const transaction = await prisma.transaction.create({
        data: {
          userId,
          categoryId,
          amount: 150,
          description: 'Test transaction',
          date: new Date(),
          type: 'EXPENSE',
        },
      });

      transactionId = transaction.id;
    });

    test('should update transaction', async () => {
      const response = await request(app)
        .put(`/api/transactions/${transactionId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          amount: 200,
        });

      expect(response.status).toBe(200);
      expect(response.body.amount).toBe(200);
    });

    test('should prevent updates by other users', async () => {
      // Create another user
      const otherUser = await prisma.user.create({
        data: {
          name: 'Other User',
          email: `other-${Date.now()}@example.com`,
          password: 'hashed_password',
          provider: 'LOCAL',
        },
      });

      const otherToken = jwt.sign(
        { userId: otherUser.id },
        process.env.JWT_SECRET
      );

      const response = await request(app)
        .put(`/api/transactions/${transactionId}`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({
          amount: 999,
        });

      expect(response.status).toBe(403);

      // Cleanup
      await prisma.user.delete({ where: { id: otherUser.id } });
    });
  });

  describe('DELETE /api/transactions/:id', () => {
    let transactionId;

    beforeAll(async () => {
      const transaction = await prisma.transaction.create({
        data: {
          userId,
          categoryId,
          amount: 150,
          description: 'To delete',
          date: new Date(),
          type: 'EXPENSE',
        },
      });

      transactionId = transaction.id;
    });

    test('should delete transaction', async () => {
      const response = await request(app)
        .delete(`/api/transactions/${transactionId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(204);

      // Verify deletion
      const deleted = await prisma.transaction.findUnique({
        where: { id: transactionId },
      });

      expect(deleted).toBeNull();
    });
  });
});
```

---

## End-to-End Tests

### Definition
Tests complete user flows through the application (frontend → backend → database).

### E2E Test Example

**File**: `src/__tests__/e2e/auth.e2e.test.js`

```javascript
const request = require('supertest');
const app = require('../../app');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

describe('Authentication E2E', () => {
  afterEach(async () => {
    // Cleanup test users
    await prisma.user.deleteMany({
      where: { email: { startsWith: 'e2e-test-' } },
    });
  });

  describe('User Registration Flow', () => {
    test('should complete registration and login flow', async () => {
      const email = `e2e-test-${Date.now()}@example.com`;
      const password = 'SecurePass123!';

      // Step 1: Register
      const registerResponse = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'E2E Test User',
          email,
          password,
        });

      expect(registerResponse.status).toBe(201);
      expect(registerResponse.body.token).toBeDefined();

      // Step 2: Login with same credentials
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email,
          password,
        });

      expect(loginResponse.status).toBe(200);
      expect(loginResponse.body.token).toBeDefined();

      // Step 3: Use token to access protected resource
      const protectedResponse = await request(app)
        .get('/api/transactions')
        .set('Authorization', `Bearer ${loginResponse.body.token}`);

      expect(protectedResponse.status).toBe(200);
    });
  });

  describe('Transaction Creation E2E', () => {
    test('should create transaction through full flow', async () => {
      const email = `e2e-test-${Date.now()}@example.com`;
      const password = 'SecurePass123!';

      // Register user
      const registerRes = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          email,
          password,
        });

      const token = registerRes.body.token;
      const userId = registerRes.body.id;

      // Create category
      const categoryRes = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Groceries',
          type: 'EXPENSE',
        });

      const categoryId = categoryRes.body.id;

      // Create transaction
      const transactionRes = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          amount: 500.50,
          description: 'Weekly groceries',
          date: new Date().toISOString(),
          type: 'EXPENSE',
          categoryId,
        });

      expect(transactionRes.status).toBe(201);

      // Verify in database
      const transaction = await prisma.transaction.findUnique({
        where: { id: transactionRes.body.id },
      });

      expect(transaction.userId).toBe(userId);
      expect(transaction.amount).toEqual(500.50);
    });
  });
});
```

---

## API Testing

### Using Supertest

Supertest is an HTTP assertion library for testing Node.js HTTP servers.

**Basic Syntax**:

```javascript
const request = require('supertest');
const app = require('../../app');

describe('API Tests', () => {
  test('GET /api/transactions returns 200', async () => {
    const response = await request(app)
      .get('/api/transactions')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(response.body).toBeDefined();
  });

  test('POST /api/transactions creates transaction', async () => {
    const response = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        amount: 100,
        description: 'Test',
        type: 'EXPENSE',
      })
      .expect(201);

    expect(response.body.id).toBeDefined();
  });
});
```

### Testing Query Parameters

```javascript
test('should filter transactions by category', async () => {
  const response = await request(app)
    .get('/api/transactions')
    .query({ category: categoryId, type: 'EXPENSE' })
    .set('Authorization', `Bearer ${token}`)
    .expect(200);

  expect(response.body.data).toBeDefined();
});
```

### Testing Request Headers

```javascript
test('should require valid JWT', async () => {
  const response = await request(app)
    .get('/api/transactions')
    .set('Authorization', 'Bearer invalid-token')
    .expect(401);

  expect(response.body.error).toMatch(/unauthorized/i);
});
```

### Testing Error Responses

```javascript
test('should return 404 for non-existent transaction', async () => {
  const response = await request(app)
    .get('/api/transactions/non-existent-id')
    .set('Authorization', `Bearer ${token}`)
    .expect(404);

  expect(response.body.error).toBeDefined();
  expect(response.body.code).toBe('NOT_FOUND');
});
```

---

## Database Testing

### Test Database Isolation

Each test should have its own isolated data:

```javascript
describe('Budget Tests', () => {
  let testUserId;
  let testBudgetId;

  beforeEach(async () => {
    // Create test user for this test
    const user = await prisma.user.create({
      data: {
        name: 'Test',
        email: `test-${Date.now()}@example.com`,
        password: 'hashed',
        provider: 'LOCAL',
      },
    });

    testUserId = user.id;
  });

  afterEach(async () => {
    // Clean up after this test
    await prisma.budget.deleteMany({ where: { userId: testUserId } });
    await prisma.user.delete({ where: { id: testUserId } });
  });

  test('should create budget', async () => {
    const budget = await prisma.budget.create({
      data: {
        userId: testUserId,
        limit: 5000,
        month: 8,
        year: 2026,
      },
    });

    expect(budget.id).toBeDefined();
  });
});
```

### Testing Unique Constraints

```javascript
test('should prevent duplicate budgets', async () => {
  const budgetData = {
    userId: testUserId,
    limit: 5000,
    month: 8,
    year: 2026,
  };

  // Create first budget
  await prisma.budget.create({ data: budgetData });

  // Try to create duplicate
  await expect(prisma.budget.create({ data: budgetData })).rejects.toThrow(
    /unique constraint/i
  );
});
```

### Testing Multi-Tenancy

```javascript
test('should not return other users transactions', async () => {
  const user1 = await createTestUser();
  const user2 = await createTestUser();

  // User1 creates transaction
  const transaction = await prisma.transaction.create({
    data: {
      userId: user1.id,
      amount: 100,
      description: 'User1 transaction',
      type: 'EXPENSE',
      date: new Date(),
    },
  });

  // User2 queries should not see user1's transaction
  const user2Transactions = await prisma.transaction.findMany({
    where: { userId: user2.id },
  });

  expect(
    user2Transactions.find((t) => t.id === transaction.id)
  ).toBeUndefined();
});
```

---

## Mocking Strategies

### Mock Groq AI Service

**File**: `src/services/__tests__/groqService.test.js`

```javascript
jest.mock('groq-sdk');
const { Groq } = require('groq-sdk');
const { categorizeExpense } = require('../groqService');

describe('Groq Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should call Groq API with correct prompt', async () => {
    const mockCreate = jest.fn().mockResolvedValue({
      choices: [{ message: { content: 'Food & Dining' } }],
    });

    Groq.prototype.chat.completions.create = mockCreate;

    const result = await categorizeExpense('Bought coffee', [
      'Food & Dining',
      'Transport',
    ]);

    expect(mockCreate).toHaveBeenCalled();
    expect(result).toBe('Food & Dining');
  });

  test('should handle Groq API errors gracefully', async () => {
    const mockError = new Error('API Error');
    mockError.status = 503;

    Groq.prototype.chat.completions.create = jest
      .fn()
      .mockRejectedValue(mockError);

    await expect(
      categorizeExpense('Bought coffee', ['Food & Dining'])
    ).rejects.toThrow();
  });

  test('should retry on rate limit', async () => {
    const mockError = new Error('Rate limited');
    mockError.status = 429;

    const mockCreate = jest
      .fn()
      .mockRejectedValueOnce(mockError)
      .mockResolvedValueOnce({
        choices: [{ message: { content: 'Food & Dining' } }],
      });

    Groq.prototype.chat.completions.create = mockCreate;

    const result = await categorizeExpense('Bought coffee', ['Food & Dining']);

    expect(mockCreate).toHaveBeenCalledTimes(2);
    expect(result).toBe('Food & Dining');
  });
});
```

### Mock SendGrid Email Service

**File**: `src/services/__tests__/emailService.test.js`

```javascript
jest.mock('@sendgrid/mail');
const sgMail = require('@sendgrid/mail');
const { sendTransactionNotification } = require('../emailService');

describe('Email Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    sgMail.send.mockResolvedValue([{ statusCode: 202 }]);
  });

  test('should send email on transaction creation', async () => {
    await sendTransactionNotification('user@example.com', {
      amount: 100,
      description: 'Coffee',
      type: 'EXPENSE',
    });

    expect(sgMail.send).toHaveBeenCalled();
    expect(sgMail.send.mock.calls[0][0]).toMatchObject({
      to: 'user@example.com',
      subject: expect.stringContaining('Transaction'),
    });
  });

  test('should handle email send failures', async () => {
    sgMail.send.mockRejectedValue(new Error('SendGrid error'));

    await expect(
      sendTransactionNotification('user@example.com', {})
    ).rejects.toThrow('SendGrid error');
  });
});
```

### Mock Prisma Database

```javascript
jest.mock('@prisma/client');
const { PrismaClient } = require('@prisma/client');

describe('Database Mock Example', () => {
  test('should mock database calls', async () => {
    const prismaMock = {
      user: {
        create: jest.fn().mockResolvedValue({
          id: 'uuid-123',
          email: 'test@example.com',
        }),
        findUnique: jest.fn().mockResolvedValue({
          id: 'uuid-123',
          email: 'test@example.com',
        }),
      },
    };

    PrismaClient.mockImplementation(() => prismaMock);

    // Use in tests...
  });
});
```

---

## Test Coverage

### Running Coverage

```bash
npm run test:coverage
```

### Coverage Thresholds

**File**: `jest.config.js`

```javascript
module.exports = {
  collectCoverageFrom: ['src/**/*.js', '!src/**/*.test.js'],
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
      statements: 70,
    },
    './src/middleware/auth.js': {
      branches: 100,
      functions: 100,
      lines: 100,
      statements: 100,
    },
    './src/services/budgetService.js': {
      branches: 95,
      functions: 95,
      lines: 95,
      statements: 95,
    },
  },
};
```

### Coverage Reports

HTML report generated in `coverage/lcov-report/index.html`:
- File-by-file coverage breakdown
- Line coverage highlighting
- Branch coverage analysis
- Function coverage metrics

### Coverage Goals by Component

| Component | Goal | Rationale |
|-----------|------|-----------|
| Authentication | 100% | Security critical |
| Authorization | 100% | Data isolation critical |
| Budget Calculations | 95%+ | Financial accuracy |
| Transaction CRUD | 90%+ | Core feature |
| Error Handling | 85%+ | User experience |
| Validators | 100% | Input security |
| Dashboard | 75% | Visualization |
| Utilities | 80% | General reliability |

---

## CI/CD Integration

### GitHub Actions Workflow

**File**: `.github/workflows/test.yml`

```yaml
name: Tests

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

jobs:
  test:
    runs-on: ubuntu-latest

    services:
      postgres:
        image: postgres:14
        env:
          POSTGRES_USER: test
          POSTGRES_PASSWORD: test
          POSTGRES_DB: finance_tracker_test
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
        ports:
          - 5432:5432

    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'

      - name: Install dependencies
        run: npm install

      - name: Setup test database
        run: npm run test:setup
        env:
          DATABASE_URL: postgresql://test:test@localhost:5432/finance_tracker_test

      - name: Run tests
        run: npm test
        env:
          DATABASE_URL: postgresql://test:test@localhost:5432/finance_tracker_test
          JWT_SECRET: test-secret-key
          NODE_ENV: test

      - name: Upload coverage
        uses: codecov/codecov-action@v3
        with:
          files: ./coverage/lcov.info
          fail_ci_if_error: false

      - name: Comment PR with coverage
        if: github.event_name == 'pull_request'
        uses: romeovs/lcov-reporter-action@v0.3.1
        with:
          lcov-file: ./coverage/lcov.info
```

### Pre-commit Hook

**File**: `.husky/pre-commit`

```bash
#!/bin/sh
. "$(dirname "$0")/_/husky.sh"

npm run test:coverage
```

Install Husky:
```bash
npm install husky --save-dev
npx husky install
npx husky add .husky/pre-commit "npm run test:coverage"
```

---

## Common Testing Patterns

### Testing Authentication

```javascript
describe('Protected Routes', () => {
  test('should reject requests without token', async () => {
    const response = await request(app).get('/api/transactions');

    expect(response.status).toBe(401);
  });

  test('should reject invalid token', async () => {
    const response = await request(app)
      .get('/api/transactions')
      .set('Authorization', 'Bearer invalid');

    expect(response.status).toBe(401);
  });

  test('should accept valid token', async () => {
    const response = await request(app)
      .get('/api/transactions')
      .set('Authorization', `Bearer ${validToken}`);

    expect(response.status).toBe(200);
  });
});
```

### Testing Authorization

```javascript
describe('User Data Isolation', () => {
  test('user cannot access another users transactions', async () => {
    const user1Token = await loginUser('user1@example.com');
    const transaction = await createTransaction(user1Token, { amount: 100 });

    const user2Token = await loginUser('user2@example.com');
    const response = await request(app)
      .get(`/api/transactions/${transaction.id}`)
      .set('Authorization', `Bearer ${user2Token}`);

    expect(response.status).toBe(403);
  });
});
```

### Testing Validation

```javascript
describe('Input Validation', () => {
  const validRequest = {
    amount: 100,
    description: 'Test',
    type: 'EXPENSE',
  };

  test.each([
    { amount: -100, error: /positive/ },
    { amount: 0, error: /positive/ },
    { amount: 'abc', error: /number/ },
    { description: '', error: /required/ },
    { type: 'INVALID', error: /invalid.*type/ },
  ])('should reject $error', async (testCase) => {
    const request = { ...validRequest, ...testCase };
    const response = await postTransaction(request);
    expect(response.status).toBe(400);
    expect(response.body.error).toMatch(testCase.error);
  });
});
```

### Testing Edge Cases

```javascript
describe('Edge Cases', () => {
  test('should handle maximum decimal precision', async () => {
    const transaction = await createTransaction({
      amount: 9999999.99, // Maximum for Decimal(12,2)
      description: 'Max amount',
    });

    expect(transaction.amount).toBe(9999999.99);
  });

  test('should handle transactions at midnight', async () => {
    const midnight = new Date();
    midnight.setHours(0, 0, 0, 0);

    const transaction = await createTransaction({
      date: midnight.toISOString(),
    });

    expect(transaction.date).toEqual(midnight);
  });

  test('should handle leap year dates', async () => {
    const leapDate = new Date('2024-02-29');

    const transaction = await createTransaction({
      date: leapDate.toISOString(),
    });

    expect(transaction.date.getDate()).toBe(29);
  });
});
```

---

## Test Examples

### Complete Transaction Test Suite

**File**: `src/__tests__/integration/transactions.complete.test.js`

```javascript
const request = require('supertest');
const app = require('../../app');
const { PrismaClient } = require('@prisma/client');
const jwt = require('jsonwebtoken');

const prisma = new PrismaClient();

describe('Complete Transaction Test Suite', () => {
  let userId;
  let token;
  let categoryId;

  beforeAll(async () => {
    const user = await prisma.user.create({
      data: {
        name: 'Test User',
        email: `test-${Date.now()}@example.com`,
        password: 'hashed',
        provider: 'LOCAL',
      },
    });

    userId = user.id;
    token = jwt.sign({ userId }, process.env.JWT_SECRET);

    const category = await prisma.category.create({
      data: {
        name: 'Food & Dining',
        type: 'EXPENSE',
        userId,
      },
    });

    categoryId = category.id;
  });

  afterAll(async () => {
    await prisma.transaction.deleteMany({ where: { userId } });
    await prisma.category.deleteMany({ where: { userId } });
    await prisma.user.delete({ where: { id: userId } });
    await prisma.$disconnect();
  });

  describe('CRUD Operations', () => {
    let transactionId;

    test('CREATE: should create transaction', async () => {
      const response = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          amount: 450.50,
          description: 'Lunch',
          date: new Date().toISOString(),
          type: 'EXPENSE',
          categoryId,
        });

      expect(response.status).toBe(201);
      expect(response.body.id).toBeDefined();

      transactionId = response.body.id;
    });

    test('READ: should fetch transaction', async () => {
      const response = await request(app)
        .get(`/api/transactions/${transactionId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(transactionId);
    });

    test('UPDATE: should update transaction', async () => {
      const response = await request(app)
        .put(`/api/transactions/${transactionId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ amount: 500 });

      expect(response.status).toBe(200);
      expect(response.body.amount).toBe(500);
    });

    test('DELETE: should delete transaction', async () => {
      const response = await request(app)
        .delete(`/api/transactions/${transactionId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(204);
    });
  });

  describe('Security', () => {
    test('should prevent cross-user access', async () => {
      const otherUser = await prisma.user.create({
        data: {
          name: 'Other',
          email: `other-${Date.now()}@example.com`,
          password: 'hashed',
          provider: 'LOCAL',
        },
      });

      const transaction = await prisma.transaction.create({
        data: {
          userId,
          amount: 100,
          description: 'My transaction',
          date: new Date(),
          type: 'EXPENSE',
        },
      });

      const otherToken = jwt.sign(
        { userId: otherUser.id },
        process.env.JWT_SECRET
      );

      const response = await request(app)
        .get(`/api/transactions/${transaction.id}`)
        .set('Authorization', `Bearer ${otherToken}`);

      expect(response.status).toBe(403);

      await prisma.user.delete({ where: { id: otherUser.id } });
    });
  });

  describe('Filtering & Pagination', () => {
    beforeAll(async () => {
      await prisma.transaction.createMany({
        data: Array.from({ length: 25 }, (_, i) => ({
          userId,
          amount: (i + 1) * 100,
          description: `Transaction ${i + 1}`,
          date: new Date(),
          type: i % 2 === 0 ? 'EXPENSE' : 'INCOME',
          categoryId: i % 2 === 0 ? categoryId : null,
        })),
      });
    });

    test('should support pagination', async () => {
      const page1 = await request(app)
        .get('/api/transactions?page=1&limit=10')
        .set('Authorization', `Bearer ${token}`);

      const page2 = await request(app)
        .get('/api/transactions?page=2&limit=10')
        .set('Authorization', `Bearer ${token}`);

      expect(page1.body.data.length).toBeLessThanOrEqual(10);
      expect(page2.body.data.length).toBeLessThanOrEqual(10);
      expect(page1.body.data[0].id).not.toBe(page2.body.data[0].id);
    });

    test('should filter by type', async () => {
      const response = await request(app)
        .get('/api/transactions?type=EXPENSE')
        .set('Authorization', `Bearer ${token}`);

      expect(
        response.body.data.every((t) => t.type === 'EXPENSE')
      ).toBe(true);
    });

    test('should filter by category', async () => {
      const response = await request(app)
        .get(`/api/transactions?category=${categoryId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(
        response.body.data.every((t) => t.categoryId === categoryId)
      ).toBe(true);
    });

    test('should filter by date range', async () => {
      const startDate = new Date('2026-01-01').toISOString();
      const endDate = new Date('2026-12-31').toISOString();

      const response = await request(app)
        .get(`/api/transactions?startDate=${startDate}&endDate=${endDate}`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
    });
  });
});
```

---

## Summary: Test-Driven Development Workflow

1. **Write Failing Test** (RED)
   ```bash
   npm run test -- --watch
   # Test fails because feature doesn't exist
   ```

2. **Implement Feature** (GREEN)
   ```javascript
   // Add minimal code to pass test
   ```

3. **Run Tests**
   ```bash
   npm test
   # All tests pass
   ```

4. **Refactor Code** (REFACTOR)
   ```javascript
   // Improve code quality, extract functions
   // Tests still pass
   ```

5. **Coverage Check**
   ```bash
   npm run test:coverage
   # Ensure > 80% coverage
   ```

6. **Push to CI/CD**
   ```bash
   git push origin feature-branch
   # GitHub Actions runs full test suite
   # Must pass all tests before merge
   ```

---

**Document Version**: 1.0.0  
**Last Updated**: 2026-08-22  
**Next Review**: 2026-09-22
