-- Add googleId column to User
ALTER TABLE "User" ADD COLUMN "googleId" TEXT;

-- Add unique constraint on googleId
CREATE UNIQUE INDEX "User_googleId_key" ON "User"("googleId");

-- Add type column to RecurringExpense
ALTER TABLE "RecurringExpense" ADD COLUMN "type" "TransactionType" NOT NULL DEFAULT 'EXPENSE';

-- Add unique constraint on Budget
CREATE UNIQUE INDEX "Budget_userId_categoryId_month_year_key" ON "Budget"("userId", "categoryId", "month", "year");
