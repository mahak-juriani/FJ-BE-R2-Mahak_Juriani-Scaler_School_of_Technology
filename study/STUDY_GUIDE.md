# Complete System Design Study Guide

> Master index and learning path for Finance Tracker's complete system design documentation.

---

## Quick Navigation

| Document | Focus | Duration | Best For |
|----------|-------|----------|----------|
| **SYSTEM_DESIGN.md** | Complete overview + interview Q&A | 3-4 hours | First-time learners, interview prep |
| **ARCHITECTURE_DESIGN.md** | Components, layers, data flows | 2 hours | Understanding "how it works together" |
| **DATABASE_DESIGN.md** | Schema, queries, indexing, scaling | 2.5 hours | Data modeling interviews |
| **API_DESIGN.md** | REST endpoints, auth, error handling | 2 hours | API design interviews |
| **SECURITY_AND_INTERVIEWS.md** | Security patterns + 10 Q&A with answers | 3 hours | Security-focused interviews + practice |

**Total time to read all documents**: ~12-13 hours

---

## Learning Path (Recommended Order)

### Day 1: Foundations (4-5 hours)

1. **Start**: SYSTEM_DESIGN.md (sections 1-4)
   - [ ] System Overview (15 min)
   - [ ] Functional Requirements (30 min)
   - [ ] Non-Functional Requirements (30 min)
   - [ ] System Constraints (20 min)
   
   **Outcome**: Understand what the app does and its constraints

2. **Architecture**: ARCHITECTURE_DESIGN.md (sections 1-3)
   - [ ] System Components (20 min)
   - [ ] Layered Architecture (20 min)
   - [ ] Component Interactions (20 min)
   
   **Outcome**: Know how components talk to each other

3. **Database**: DATABASE_DESIGN.md (sections 1-2)
   - [ ] Schema Overview (15 min)
   - [ ] Entity-Relationship Diagram (15 min)
   
   **Outcome**: Visualize data model

### Day 2: Deep Dives (4-5 hours)

4. **Database Deep Dive**: DATABASE_DESIGN.md (sections 3-5)
   - [ ] Table Specifications (1 hour)
   - [ ] Constraints & Relationships (30 min)
   - [ ] Indexing Strategy (30 min)
   - [ ] Query Optimization (30 min)
   
   **Outcome**: Understand every table and why it's designed that way

5. **API Design**: API_DESIGN.md (sections 1-4)
   - [ ] API Principles (15 min)
   - [ ] Authentication (30 min)
   - [ ] Error Handling (20 min)
   - [ ] Endpoint Specifications (1 hour)
   
   **Outcome**: Know the complete REST API

6. **Security**: SECURITY_AND_INTERVIEWS.md (section 1)
   - [ ] Security Architecture (1 hour)
   
   **Outcome**: Understand security at every layer

### Day 3: Interview Practice (3-4 hours)

7. **Common Questions**: SECURITY_AND_INTERVIEWS.md (section 2)
   - [ ] Q1: Design the app from scratch (20 min)
   - [ ] Q2: Database schema design (15 min)
   - [ ] Q3: Multi-tenancy security (15 min)
   - [ ] Q4: Concurrent updates (15 min)
   - [ ] Q5: AI integration (15 min)
   
   **Outcome**: Practice responding to common questions

8. **Technical Deep Dives**: SECURITY_AND_INTERVIEWS.md (section 3)
   - [ ] Q6: Scalability (15 min)
   - [ ] Q7: Error handling (15 min)
   - [ ] Q8: N+1 problem (10 min)
   - [ ] Q9: Pagination (10 min)
   
   **Outcome**: Handle difficult technical questions

9. **Behavioral**: SECURITY_AND_INTERVIEWS.md (section 4)
   - [ ] Q10: Conflict resolution (20 min)
   
   **Outcome**: Show problem-solving skills

---

## Key Concepts to Memorize

### Architecture (5 min)

```
Frontend (HTML/CSS/JS)
    ↓ HTTPS + JWT
API Server (Express.js)
    ↓ Prisma ORM
Database (PostgreSQL)
    ↓
External: Groq AI, SendGrid, Google OAuth
```

### Database Design (10 min)

```
Core entities:
- User (auth, preferences)
- Transaction (income/expense)
- Category (taxonomy)
- Budget (limits) ← categoryId can be NULL!
- RecurringExpense (subscriptions)
- Investment (portfolio)

Key insight: Budget.categoryId IS NULL = overall budget
             Budget.categoryId IS NOT NULL = category budget
```

### API Design (5 min)

```
RESTful endpoints:
- GET /api/transactions (list with pagination)
- POST /api/transactions (create, with AI categorization)
- PUT /api/transactions/:id (update)
- DELETE /api/transactions/:id (delete)
- GET /api/budgets (list)
- POST /api/budgets (create/upsert)
- GET /api/ai/budget-recommendations (AI)

Authentication: JWT tokens in Authorization header
Authorization: Every query filters by userId
```

### Security (5 min)

```
Layers:
1. Authentication: bcrypt passwords, JWT tokens
2. Authorization: userId filtering (every query!)
3. Input validation: SQL injection prevention (Prisma)
4. Data protection: HTTPS only, rate limiting
5. Monitoring: Logging, alerting

Remember: Defense in depth (multiple layers)
```

### Scalability (5 min)

```
Phases:
- 10K users: Single instance works
- 100K users: Multiple instances (load balanced)
- 1M users: Redis cache (90% query reduction)
- 1M+ users: Read replicas, archive old data
```

---

## Interview Question Cheat Sheet

### Q1: Design the App

**Key Points**:
1. Clarify scale (10K? 1M? 1B?)
2. Define entities (User, Transaction, Category, Budget)
3. Design DB (PostgreSQL, UUID IDs, DECIMAL precision)
4. API (REST, JWT, pagination)
5. Scalability (stateless servers, caching, indexing)
6. Security (multi-tenancy, input validation, HTTPS)

**Time**: 25-30 minutes

---

### Q2: Nullable categoryId in Budget

**Key Points**:
1. Two budget types: category-specific + overall
2. Use single table with nullable categoryId
3. NULL = overall budget
4. NOT NULL = category budget
5. UNIQUE constraint prevents duplicates

**Time**: 10-15 minutes

---

### Q3: Multi-Tenancy Security

**Key Points**:
1. Every query filters by userId
2. Multiple defense layers:
   - Auth middleware validates JWT
   - Application code passes userId
   - Database constraints enforce
3. Error handling: 404 for both "not found" and "not yours"

**Time**: 10-15 minutes

---

### Q4: Concurrent Budget Updates

**Key Points**:
1. PostgreSQL MVCC handles concurrency
2. Let both transactions succeed
3. Both trigger alerts (OK to send multiple)
4. Budget exceeded is detected, user gets warning
5. No locking needed (would hurt scalability)

**Time**: 10-15 minutes

---

### Q5: AI Integration (Groq)

**Key Points**:
1. Synchronous: wait for AI response (50-200ms)
2. If timeout: accept uncategorized
3. Multi-level matching: exact → partial → fuzzy
4. Graceful degradation: user can categorize manually

**Time**: 15 minutes

---

### Q6: Scalability to 1M Users

**Key Points**:
1. Phase 1-2: Horizontal scaling (multiple instances)
2. Phase 3: Caching (Redis, 90% query reduction)
3. Phase 4: Database optimization (indexes, pagination)
4. Phase 5: Read replicas (analytics)
5. Advanced: Archive old data, sharding

**Time**: 20 minutes

---

### Q7: AI Service Down

**Key Points**:
1. Graceful degradation: accept uncategorized
2. User can categorize manually later
3. AI service recovers: categorization resumes
4. Frontend experience degrades, not breaks

**Time**: 15 minutes

---

### Q8: N+1 Query Problem

**Key Points**:
1. Problem: 1 query + N queries for relations
2. Solution 1: JOIN (SQL level)
3. Solution 2: Eager loading (Prisma include)
4. Solution 3: Batch loading
5. Best practice: Use include for simple cases

**Time**: 10 minutes

---

### Q9: Pagination at Scale

**Key Points**:
1. OFFSET is slow for large pages
2. Solution: Cursor-based pagination
3. No OFFSET needed, index efficient
4. Constant time regardless of page number

**Time**: 10 minutes

---

### Q10: Conflict Resolution

**Key Points**:
1. Reproduce the issue
2. Investigate: logs, code, data types
3. Find root cause
4. Fix: make multiple passes if needed
5. Test edge cases
6. Deploy and monitor

**Time**: 30 minutes

---

## Practice Exercise

### Exercise 1: Design from Scratch (30 min)

Without looking at documents, design the app:
1. What entities do you need?
2. How would you store amounts (decimal precision)?
3. How to handle both category and overall budgets?
4. How to authenticate users?
5. How to scale to 1M users?

Then check against SYSTEM_DESIGN.md sections 1-4.

---

### Exercise 2: Draw Architecture Diagram (15 min)

Draw the component architecture:
1. Frontend
2. API Server
3. Database
4. External services
5. Deployment infrastructure

Compare with ARCHITECTURE_DESIGN.md.

---

### Exercise 3: Query Optimization (20 min)

Write optimal queries for:
1. List user's transactions (paginated)
2. Calculate spending by category
3. Calculate budget progress
4. Get recent 10 transactions

Compare with DATABASE_DESIGN.md section 5.

---

### Exercise 4: API Endpoint Design (20 min)

Design endpoints for:
1. Create transaction
2. List transactions (with filters)
3. Get budget progress
4. AI categorization

Compare with API_DESIGN.md section 4.

---

### Exercise 5: Security Audit (30 min)

Identify security issues in code:
1. What if userId filter missing from query?
2. What if JWT secret in code?
3. What if passwords stored as plaintext?
4. What if no rate limiting?

Compare with SECURITY_AND_INTERVIEWS.md section 1.

---

## Common Mistakes to Avoid

### Architecture Mistakes

❌ **Synchronous database operations for every request**
✓ Make budget checks async (non-blocking)

❌ **No pagination**
✓ Max 25-100 items per page

❌ **All data in one query**
✓ Break into separate queries, client combines

### Database Mistakes

❌ **Using float for money**
✓ Use DECIMAL(12, 2)

❌ **Forgetting userId filter**
✓ Every query must filter by userId

❌ **Over-indexing**
✓ Only index columns used in WHERE/ORDER BY

### API Mistakes

❌ **Exposing internal errors to users**
✓ Log internally, return generic message

❌ **No authentication**
✓ JWT on every request

❌ **Inconsistent response formats**
✓ Standardize: { data, pagination, error }

### Security Mistakes

❌ **Passwords in plaintext**
✓ Use bcrypt (10 salt rounds)

❌ **JWT secret in code**
✓ Use environment variables

❌ **No HTTPS**
✓ Force HTTPS in production

---

## Interview Strategies

### Before the Interview

1. **Read these documents** (12-13 hours)
2. **Practice the exercises** (2-3 hours)
3. **Draw diagrams** on paper (practice spatial reasoning)
4. **Explain out loud** (practice communication)
5. **Time yourself** (practice pacing)

### During the Interview

1. **Clarify requirements first** (5 min)
   - Scale? Features? Multi-device?
   - Assume if not specified

2. **Define entities** (5 min)
   - List core objects (User, Transaction, etc.)
   - Relationships (1:M, M:M)

3. **Design database** (5 min)
   - Schema overview
   - Key design decisions

4. **API design** (5 min)
   - Main endpoints
   - Auth approach

5. **Scalability** (5 min)
   - Current approach
   - Growth strategy

6. **Security** (5 min)
   - Multi-tenancy
   - Input validation

**Total: 30 minutes for basic design**

Then interviewer asks follow-up questions (deep dives into one area).

### Communication Tips

✓ **Think out loud**
   - "I'm considering X because Y"
   - Interviewer can help/correct

✓ **Draw diagrams**
   - Pictures > words
   - Easier to discuss

✓ **Discuss tradeoffs**
   - "Option A is simpler but scales to 100K users"
   - "Option B is complex but scales to 1M users"
   - Shows maturity

✓ **Ask clarifying questions**
   - Never assume
   - Shows thoughtfulness

✗ **Don't memorize**
   - Interviewers value reasoning > recitation
   - "I don't remember exact latency but here's how I'd measure it"

---

## Explanation Templates

### "Why use DECIMAL not float?"

> "Floating-point arithmetic has precision issues. 0.1 + 0.2 = 0.30000000000000004 in JavaScript. For financial data, we need exact precision. DECIMAL(12,2) stores amounts to exactly 2 decimal places. Additionally, the database enforces precision, not the application layer, so precision is guaranteed regardless of programming language or implementation details."

### "Why nullable categoryId in Budget?"

> "We have two budget types: category-specific (e.g., 'Food: ₹5000') and overall ('Total: ₹30000'). Instead of two separate tables with duplicate logic, we use a single Budget table with nullable categoryId. If categoryId is NULL, it's an overall budget. If set, it's a category budget. The UNIQUE constraint prevents duplicates for (userId, categoryId, month, year). This design is more flexible and reduces code duplication."

### "How do you prevent user A seeing user B's data?"

> "We use defense in depth. First, JWT authentication verifies the user's identity. Second, every database query filters by userId from the JWT payload. This happens at the application layer—we never query without the userId filter. Third, the database enforces foreign key constraints. Finally, our error responses don't leak information ('Not found' for both 'doesn't exist' and 'not yours'). This multi-layer approach ensures even if one layer has a bug, others prevent data leakage."

---

## Final Checklist

Before your interview, verify you understand:

### Functional Understanding
- [ ] What the app does (finance tracking + AI)
- [ ] Main features (transactions, budgets, insights)
- [ ] User flows (login → add transaction → see budget)

### Technical Understanding
- [ ] Database schema (6 tables, relationships)
- [ ] API design (RESTful endpoints)
- [ ] Authentication (JWT tokens)
- [ ] Authorization (userId filtering)

### Scalability Understanding
- [ ] Current architecture (single instance)
- [ ] Scale to 100K (multiple instances)
- [ ] Scale to 1M (caching + optimization)
- [ ] Data volume handling (pagination, indexing)

### Security Understanding
- [ ] Password security (bcrypt)
- [ ] Token security (JWT)
- [ ] Data isolation (userId filtering)
- [ ] Input validation (SQL injection prevention)
- [ ] API security (CORS, rate limiting)

### Interview Understanding
- [ ] How to approach "design from scratch"
- [ ] How to explain tradeoffs
- [ ] How to handle follow-up questions
- [ ] How to communicate clearly
- [ ] How to manage time (30 min design, then deep dives)

---

## Practice Interview (Simulate Real Interview)

**Setup**:
- Find quiet space (no distractions)
- Paper + pen for drawing
- Set 30-minute timer
- Ask friend to play interviewer
- OR record yourself and watch back

**Scenario**: 
"Design a personal finance tracking app with the following:
- Users can log transactions (income/expense)
- Users set budgets
- System recommends budgets based on history
- Multi-user SaaS (scale to 1M users)
- Real-time categorization would be nice to have
- You have 30 minutes to design, then I'll ask follow-ups"

**After timer**:
- How did you pace? (Should hit all 6 sections by 30 min)
- How clear was your explanation?
- What questions stumped you?
- Review this guide for the areas you struggled

---

## Resources by Question Type

| Question Type | Document | Section |
|---|---|---|
| Architecture | ARCHITECTURE_DESIGN.md | Entire |
| Database | DATABASE_DESIGN.md | Entire |
| API | API_DESIGN.md | Entire |
| Security | SECURITY_AND_INTERVIEWS.md | Section 1 |
| Scalability | SYSTEM_DESIGN.md | Scalability |
| Concurrency | SECURITY_AND_INTERVIEWS.md | Q4 |
| Error Handling | SECURITY_AND_INTERVIEWS.md | Q7 |
| Performance | DATABASE_DESIGN.md | Section 5 |
| Auth | API_DESIGN.md | Section 2 |
| Real-world Problem | SECURITY_AND_INTERVIEWS.md | Q10 |

---

## Estimated Time Investments

| Activity | Time | ROI |
|----------|------|-----|
| Read all documents | 12-13h | Very High (complete understanding) |
| Practice exercises | 2-3h | High (apply knowledge) |
| Practice interviews | 3-4h | Very High (simulate real interview) |
| Review & memorize | 2-3h | Medium (quick references) |
| **Total** | **20-23h** | **Excellent interview prep** |

---

## Good Luck! 🎯

**Remember**: This system was built incrementally by a real person. It has real design decisions, real tradeoffs, and real constraints. Your ability to understand, explain, and improve it shows you're ready for senior engineering roles.

**Key Mindset**:
- There are no perfect designs, only tradeoffs
- Scalability is about starting simple and optimizing when needed
- Security is everyone's responsibility
- Good engineers ask "why?" before building

Good luck with your interviews! 🚀

---

**Document Version**: 1.0  
**Last Updated**: 2024-01-15
