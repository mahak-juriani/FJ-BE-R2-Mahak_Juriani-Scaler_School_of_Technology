# How to Use SDD & TDD Docs with Claude
## Complete Guide to Effective AI-Assisted Development

**Version**: 1.0.0  
**Created**: 2026-08-22  
**Purpose**: Teach you how to work with Claude using design documentation

---

## Table of Contents

1. [Overview](#overview)
2. [Document Structure](#document-structure)
3. [How to Present Docs to Claude](#how-to-present-docs-to-claude)
4. [Prompt Patterns](#prompt-patterns)
5. [Claude Capabilities](#claude-capabilities)
6. [Real-World Examples](#real-world-examples)
7. [Best Practices](#best-practices)
8. [Anti-Patterns](#anti-patterns)
9. [Troubleshooting](#troubleshooting)

---

## Overview

### What Are SDD & TDD Docs?

**Systems Design Document (SDD)**
- Architecture overview
- Component descriptions
- Database schemas
- API specifications
- Security architecture
- Deployment strategy

**Purpose**: Answer "HOW does the system work?"

**Test-Driven Development (TDD) Guide**
- Testing philosophy
- Test setup & configuration
- Unit test patterns
- Integration test patterns
- Test coverage goals
- Mocking strategies

**Purpose**: Answer "HOW do we ensure quality?"

### Why Use Them with Claude?

```
Without Good Docs:
├─ Claude guesses about architecture
├─ Inconsistent implementation style
├─ Duplicated code patterns
└─ Quality varies by prompt

With Good Docs:
├─ Claude understands your system
├─ Consistent with existing patterns
├─ Follows your design principles
├─ Higher code quality
└─ Faster feature development
```

### Claude's Superpower

Claude can:
- **Read** your design docs (up to ~200k tokens)
- **Understand** your architecture and patterns
- **Implement** features consistently with your system
- **Write tests** following your TDD approach
- **Explain** decisions and trade-offs
- **Refactor** code maintaining your patterns

Claude cannot:
- ❌ Learn from implicit/tribal knowledge
- ❌ Guess your security requirements
- ❌ Know your testing standards without documentation
- ❌ Remember context from previous conversations
- ❌ Access your live database or servers

---

## Document Structure

### Your Documentation Set

```
Finance Tracker Project/
├─ SYSTEMS_DESIGN_DOCUMENT.md (85KB)
│  ├─ Architecture overview
│  ├─ Component descriptions
│  ├─ Database design
│  ├─ API specifications
│  ├─ Security architecture
│  └─ Deployment guide
│
├─ TEST_DRIVEN_DEVELOPMENT_GUIDE.md (120KB)
│  ├─ TDD philosophy
│  ├─ Test setup
│  ├─ Unit test patterns
│  ├─ Integration test patterns
│  ├─ API testing
│  ├─ Mocking strategies
│  └─ Test examples
│
├─ TECH_STACK_DECISIONS.md (60KB)
│  ├─ Current stack rationale
│  ├─ Alternatives analysis
│  ├─ Scalability assessment
│  └─ Upgrade path
│
└─ HOW_TO_USE_DOCS_WITH_CLAUDE.md (this file)
   ├─ How to present docs
   ├─ Prompt patterns
   └─ Best practices
```

### How to Organize Docs

**For Maximum Claude Efficiency**:

1. **Keep docs in project root**
   ```
   finance-tracker-vs/
   ├─ SDD.md
   ├─ TDD.md
   ├─ TECH_STACK.md
   ├─ src/
   ├─ prisma/
   └─ package.json
   ```

2. **Name docs clearly**
   - `SDD.md` (not `design.md`)
   - `TDD.md` (not `testing.md`)
   - `TECH_STACK.md` (not `decisions.md`)

3. **Include table of contents**
   - Makes searching easier
   - Claude can reference sections

4. **Use consistent formatting**
   - Code blocks with language labels
   - Clear section headers (H2, H3)
   - Examples throughout

---

## How to Present Docs to Claude

### Method 1: Direct File Paste (Recommended for Small Files)

**When**: TDD guide or single component description  
**Token Cost**: 1-2k tokens per document  
**Setup Time**: 1 minute

```markdown
I'm working on a Finance Tracker app. Here's my TDD guide:

[Paste entire TDD.md content]

Now, can you write unit tests for the budget calculation service?
```

**Advantages**:
- Claude sees entire document
- Can cross-reference any section
- No file loading overhead

**Disadvantages**:
- Large files take conversation tokens
- Long pastes can be overwhelming

---

### Method 2: Upload via Claude Code Interface (Best for Large Docs)

**When**: Full SDD with architecture and API specs  
**Token Cost**: Minimal (cached)  
**Setup Time**: 30 seconds

**Steps**:
1. Open Claude Code (web or app)
2. Click "Upload Files" or drag files
3. Add `SDD.md` and `TDD.md`
4. Claude loads them as project context
5. Reference them in prompts

```markdown
You have access to my SDD and TDD documents.

Based on the architecture in SDD.md section "Components: 
Transaction Management", implement the update transaction endpoint.

Use the patterns from TDD.md section "Integration Tests".
```

**Advantages**:
- Large documents cached efficiently
- Claude refers to sections precisely
- Cleaner conversations
- Can share docs across sessions

**Disadvantages**:
- Requires file upload interface
- Need to manage file versions

---

### Method 3: Reference + Snippet Approach (Best for Updates)

**When**: Working on existing features, referencing specific sections  
**Token Cost**: 500-1k tokens (snippets only)  
**Setup Time**: 5 minutes

```markdown
I'm improving the authentication system. Here's the relevant 
section from my SDD:

---
## Authentication Component

**Purpose**: Secure user identity verification

**Mechanisms**:
1. Email/Password Auth
   - bcrypt hashing (10 salt rounds)
   - Brute-force resistant

[Include 10-15 lines relevant to your change]
---

Can you add rate limiting to the login endpoint?
```

**Advantages**:
- Minimal token usage
- Focused on specific problem
- Maintains conversation context

**Disadvantages**:
- Risk missing related requirements
- Need to manually copy relevant sections

---

### Method 4: Git Repository + Conversation (Best for Complex Work)

**When**: Multi-part feature requiring full codebase understanding  
**Token Cost**: 3-5k tokens initial, then cached  
**Setup Time**: 2 minutes

```markdown
I have a GitHub repo at: github.com/mahak-juriani/finance-tracker-vs

Here's my Systems Design Document [paste SDD excerpt]
Here's my TDD Guide [paste TDD excerpt]

My architecture uses:
- Express.js + Prisma
- PostgreSQL with Decimal precision
- Groq for AI categorization

Can you:
1. Review the current transaction creation flow
2. Identify any missing test coverage
3. Suggest improvements to error handling
```

**Advantages**:
- Can analyze actual code
- Full context + design documents
- Best for comprehensive reviews

**Disadvantages**:
- Higher token usage
- More complex setup

---

## Prompt Patterns

### Pattern 1: "Implement Feature Based on Design"

**Use When**: Building new features

```markdown
I want to add budget alerts. Based on my SDD and TDD:

SDD Reference: Section "Components: Budget Management"
- Budgets have a limit property
- Status colors: green (≤70%), yellow (70-100%), red (>100%)

TDD Reference: Section "Integration Test Example"
- Use supertest for API testing
- Create test user, token, category
- Assert status codes and response bodies

Please:
1. Design the database schema (new table or fields)
2. Create the API endpoint (POST /api/budgets/:id/alerts)
3. Write integration tests following my TDD patterns
4. Ensure multi-tenancy (userId filtering)
```

**Claude Will**:
- Reference your design docs
- Follow your testing patterns
- Match your architecture
- Use your code style

---

### Pattern 2: "Code Review Against Design"

**Use When**: Reviewing code quality

```markdown
I wrote this transaction creation handler. Does it match my 
system design?

[Paste 30-40 lines of code]

Check against:
1. SDD: Section "Multi-Tenancy Security" - every query has userId
2. TDD: Section "Error Handling" - proper error responses
3. SDD: Section "Design Principles: Financial Accuracy" - 
   Decimal handling

What's missing? What needs improvement?
```

**Claude Will**:
- Identify deviations from design
- Suggest fixes with rationale
- Provide improved code samples

---

### Pattern 3: "Refactor to Match Design"

**Use When**: Improving existing code

```markdown
I have this budget calculation function that has duplicated code:

[Paste function]

My SDD says:
- Section "Design Patterns": Use Service Locator pattern
- Section "Core Components: Budget Management": 
  Calculation logic in BudgetService

Refactor this to:
1. Follow my service pattern
2. Add proper error handling (from TDD guide)
3. Add unit tests
```

**Claude Will**:
- Restructure code to match patterns
- Add appropriate tests
- Maintain functionality

---

### Pattern 4: "Explain Design Decisions"

**Use When**: Learning your own system

```markdown
I wrote this in my SDD, but I'm not sure why I made this choice:

"We use Decimal(12,2) for all money fields instead of JavaScript 
numbers."

Can you explain:
1. Why this matters for finance
2. How it affects my code
3. Where to watch for problems
4. How to test it (from TDD guide)
```

**Claude Will**:
- Explain rationale clearly
- Give concrete examples
- Suggest related improvements

---

### Pattern 5: "Design New Feature"

**Use When**: Planning a complex feature

```markdown
I want to add CSV import capability. My system design says:

SDD Reference:
- Section "Components: Dashboard & Analytics"
- Mentions "CSV import" with "AI categorization for bulk imports"

Questions for you:
1. What database changes needed?
2. How does it fit my architecture?
3. Where do Groq calls happen (from SDD AI Integration)?
4. What tests do I write (from TDD)?
5. Error cases to handle?

Use my existing patterns and design principles.
```

**Claude Will**:
- Design feature consistently with your system
- Suggest database schema changes
- Write implementation plan
- Outline test strategy

---

## Claude Capabilities

### Things Claude Excels At (With Good Docs)

```
✓ Writing code matching your patterns
  └─ "Follow the patterns in SDD section X"

✓ Writing comprehensive tests
  └─ "Use patterns from TDD guide section Y"

✓ Reviewing code against specifications
  └─ "Does this match SDD requirements?"

✓ Refactoring code to match architecture
  └─ "Restructure to follow service pattern"

✓ Explaining design decisions
  └─ "Why did we choose PostgreSQL?"

✓ Implementing API endpoints consistently
  └─ "Follow the API spec in SDD"

✓ Writing error handling consistently
  └─ "Match error patterns from TDD"

✓ Multi-part feature implementation
  └─ "Implement feature across all layers"
```

### Things to NOT Expect Claude to Do

```
✗ Remember context from previous sessions
  └─ Always re-share your docs

✗ Access your live database or servers
  └─ Can't debug against real data

✗ Know unwritten tribal knowledge
  └─ Document everything important

✗ Read files from your computer
  └─ Copy-paste code or docs

✗ Understand your business goals
  └─ Explain business context explicitly

✗ Make architecture decisions without input
  └─ Ask "A or B?" rather than "What should we use?"
```

---

## Real-World Examples

### Example 1: Adding Budget Alerts Feature

**Your Prompt**:
```markdown
I want to add budget alerts - notify users when they're over 70% 
of their budget.

My design says (from SDD):
- Budget has status: green (≤70%), yellow (70-100%), red (>100%)
- Three services handle AI, budgets, and email

I want to:
1. Create a new budget_alerts table
2. Add an alert endpoint
3. Send email when status changes
4. Write tests

Please:
- Follow my SDD architecture (Components: Budget Management)
- Follow my TDD patterns (Email Service Mock)
- Ensure multi-tenancy (every query has userId)
```

**What Claude Does**:
1. References SDD for budget design
2. Looks at TDD for email service mocking
3. Checks SDD for multi-tenancy pattern
4. Implements endpoint following your style
5. Writes integration tests with your patterns
6. Mocks email service following TDD guide
7. Adds error handling consistently

**Result**: Feature implementation that feels native to your codebase

---

### Example 2: Performance Optimization

**Your Prompt**:
```markdown
Dashboard is slow - takes 3+ seconds to load. What's wrong?

From SDD:
- Section "Dashboard & Analytics": 4 aggregation queries
- Section "Database Design: Indexes Strategy": Lists required indexes

Current implementation:
[Paste dashboard controller code - 50 lines]

Issues:
1. Are indexes missing?
2. Are queries inefficient?
3. Should we cache?

Check against:
- SDD performance targets (< 500ms)
- SDD scalability strategies (database indexing section)
```

**What Claude Does**:
1. Analyzes queries against SDD index strategy
2. Identifies missing indexes
3. Suggests caching strategy from SDD
4. Writes migration to add indexes
5. Implements caching with Prisma
6. Adds tests for performance

**Result**: Dashboard now loads in < 500ms, matches SDD targets

---

### Example 3: Security Audit

**Your Prompt**:
```markdown
Audit my auth controller for security issues.

My SDD says (Section "Security Architecture"):
- JWT tokens with 7-day expiration
- bcrypt 10 rounds
- Multi-tenancy enforcement (userId on every query)
- Rate limiting on login
- No plain text credentials stored

Here's my auth controller:
[Paste 60 lines of code]

Check:
1. Are we following all security requirements?
2. Any vulnerabilities I missed?
3. How should I test this? (from TDD)
```

**What Claude Does**:
1. Compares code against SDD security requirements
2. Identifies deviations
3. Suggests fixes with explanations
4. References TDD for test patterns
5. Adds missing security headers
6. Writes comprehensive security tests

**Result**: Hardened authentication matching your design

---

## Best Practices

### 1. Share Relevant Context First

**❌ Bad**:
```
Write a test for the budget service.
```

**✓ Good**:
```
Write a unit test for BudgetService.calculateBudgetProgress() 
following my TDD guide (section "Unit Tests") and matching the 
pattern in my test examples (section "Unit Test Examples").

Budget rules (from SDD):
- Green: ≤70% of limit
- Yellow: 70-100%
- Red: > 100%

Test these cases: [list cases]
```

### 2. Reference Specific Sections

**❌ Bad**:
```
Follow my design for authentication.
```

**✓ Good**:
```
Follow my SDD section "Component: Authentication System" 
and TDD section "Testing Authentication" patterns.
```

### 3. Show Your Current Code

**❌ Bad**:
```
Implement the transaction creation endpoint.
```

**✓ Good**:
```
Implement the transaction creation endpoint. Here's my current 
attempt:

[Paste code]

Issues I see:
1. [Problem]
2. [Problem]

According to my SDD section "Design Principles: Multi-Tenancy 
Enforcement", every query must have userId filtering.
```

### 4. Ask Clarifying Questions

**❌ Bad**:
```
Add error handling.
```

**✓ Good**:
```
Add error handling. What should happen when:
1. Groq API fails (from SDD: graceful degradation)?
2. Invalid category ID?
3. Database connection fails?

Follow my error patterns from SDD section "Error Handling & 
Recovery".
```

### 5. Explain Your Constraints

**✓ Good**:
```
I'm using:
- Vanilla JavaScript (no React)
- Decimal(12,2) for money
- Groq AI (not GPT-4)
- PostgreSQL (not MongoDB)

Why: [Brief explanation or reference to TECH_STACK.md]

Build within these constraints.
```

### 6. Verify Understanding First

**✓ Good**:
```
Before you implement, confirm:
1. Have you read the SDD section "Architecture"?
2. Do you understand the multi-tenancy model?
3. Are you familiar with the Groq integration (SDD section)?

Ask me if anything is unclear.
```

---

## Anti-Patterns

### ❌ Anti-Pattern 1: Vague Requirements

**Bad**:
```
Make the app faster.
```

**Better**:
```
Dashboard loads in 3s (SDD target: <500ms). 
I suspect [specific issue]. 
Can you investigate [specific area]?
```

---

### ❌ Anti-Pattern 2: Missing Design Context

**Bad**:
```
Write a test for transactions.
```

**Better**:
```
Write an integration test for POST /api/transactions following:
- SDD section "API Specification: Create Transaction"
- TDD section "Integration Test Example"
- Must verify multi-tenancy (userId filtering)
- Must verify Decimal precision
```

---

### ❌ Anti-Pattern 3: Asking Claude to Remember

**Bad**:
```
[Previous conversation]
User: "Use the patterns I mentioned before"
Claude: "I don't remember previous sessions"
User: "Oh, I forgot to add context"
```

**Better**:
```
Always include:
- Relevant SDD sections
- Relevant TDD sections
- Current code samples
- Specific constraints
```

---

### ❌ Anti-Pattern 4: Ignoring Testing in Implementation

**Bad**:
```
Write the feature.
[I'll test later...]
```

**Better**:
```
Implement with tests from the start:
1. Write test (TDD step 1)
2. Implement feature (step 2)
3. Refactor (step 3)

Follow TDD guide section "The TDD Cycle".
```

---

### ❌ Anti-Pattern 5: Over-Specifying Implementation

**Bad**:
```
Use exactly these variable names, this function structure, 
these comments...
```

**Better**:
```
Match my architectural patterns (SDD section X) but use your 
best judgment for implementation details.
```

---

## Troubleshooting

### Problem 1: Claude Ignores Your Design

**Symptom**: Claude writes code that doesn't match your patterns

**Causes**:
- Didn't paste SDD/TDD docs
- Referenced docs but didn't share them
- Asked vague question without context
- Used different terminology than docs

**Solution**:
```markdown
You didn't follow my design. Let me share it again:

[Paste relevant SDD section]
[Paste relevant TDD section]

Now, please reimplement following:
1. The architecture described in SDD
2. The patterns shown in TDD examples
3. The security requirements from SDD
```

---

### Problem 2: Claude's Code Doesn't Compile

**Symptom**: Generated code has syntax errors

**Causes**:
- Didn't show Claude your imports/dependencies
- Didn't show Claude your error handling pattern
- Used new features Claude isn't familiar with
- Syntax error in Claude's understanding

**Solution**:
```markdown
The generated code has errors. Here's what I'm using:

Imports:
[Show your import pattern]

Error handling:
[Show your error pattern]

Dependencies from package.json:
[List key packages]

Now please regenerate the code.
```

---

### Problem 3: Claude Forgets to Test

**Symptom**: Claude implements features without tests

**Causes**:
- Didn't emphasize TDD guide
- Didn't ask for tests explicitly
- Assumed you'd write tests separately

**Solution**:
```markdown
Always include tests. Reference your TDD guide:

"From my TDD guide section 'Test Setup': 
I use Jest + Supertest. Here's my test file structure: [example]

Please implement:
1. Feature code
2. Tests following this pattern
3. Both together"
```

---

### Problem 4: Multi-Tenancy Not Enforced

**Symptom**: Generated queries missing `userId` filter

**Causes**:
- Didn't emphasize multi-tenancy in docs
- Didn't show Claude existing patterns
- Assumed Claude understood requirement

**Solution**:
```markdown
CRITICAL: Every database query must filter by userId.

From my SDD section "Multi-Tenancy Security":
"Every query must include: where: { userId: req.user.id }"

Show me your implementation with userId filtering highlighted.
```

---

### Problem 5: Wrong Error Handling

**Symptom**: Generated code doesn't handle errors properly

**Causes**:
- Didn't share error handling section
- Didn't show example error responses
- Didn't mention specific error cases

**Solution**:
```markdown
Check the "Error Handling & Recovery" section in my SDD:

Error response format:
[Show example]

This feature should handle:
1. [Specific error case]
2. [Specific error case]
3. [Specific error case]

Regenerate with proper error handling.
```

---

## Summary: Working with Claude

### The Right Way

```
1. Share Your Docs
   └─> Paste SDD.md, TDD.md, or relevant sections

2. Be Specific
   └─> Reference exact sections and patterns

3. Show Your Code
   └─> Let Claude see current implementation

4. Explain Constraints
   └─> What tech, security, performance requirements?

5. Ask for Tests
   └─> Always ask for tests alongside code

6. Verify Results
   └─> Check code matches your design

7. Iterate
   └─> Refine until it matches your vision
```

### What Claude Does Best

```
With Your Documentation:

✓ Implement features matching your architecture
✓ Write tests following your patterns
✓ Review code against your design
✓ Explain your own decisions back to you
✓ Catch violations of your principles
✓ Suggest improvements consistently
✓ Maintain code quality across features
```

### What You Do

```
With Claude's Help:

✓ Define architecture and design (SDD)
✓ Define testing strategy (TDD)
✓ Make business decisions (what features)
✓ Review Claude's work (quality gates)
✓ Maintain documentation (keep SDD/TDD updated)
✓ Test on real database/users
✓ Deploy to production
```

---

## Quick Reference

### Before Each Claude Session

```markdown
Checklist:
☐ Have my SDD ready to paste/reference
☐ Have my TDD guide ready
☐ Have relevant code samples ready
☐ Specify exact section references
☐ List my tech stack
☐ Explain business context
☐ Mention critical constraints
☐ Ask for tests explicitly
```

### After Each Claude Session

```markdown
Verification:
☐ Code matches SDD architecture
☐ Tests follow TDD patterns
☐ Every query has userId (multi-tenancy)
☐ Error handling is comprehensive
☐ Security principles are honored
☐ Code review passes
☐ Tests pass locally
☐ Ready to commit
```

---

**Document Version**: 1.0.0  
**Last Updated**: 2026-08-22  
**Questions?** Reference the section that applies to your use case
