const passport = require('passport')
const GoogleStrategy = require('passport-google-oauth20').Strategy
const prisma = require('../prisma/client')

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails[0].value
        const googleId = profile.id

        // Try to find by googleId first, fall back to email
        let user = await prisma.user.findFirst({
          where: {
            OR: [{ googleId }, { email }]
          }
        })

        if (!user) {
          // New user — create
          user = await prisma.user.create({
            data: {
              name: profile.displayName,
              email,
              googleId,
              provider: 'GOOGLE'
            }
          })

          // Create default categories
          const defaultCategories = [
            { name: 'Salary', type: 'INCOME' },
            { name: 'Freelance', type: 'INCOME' },
            { name: 'Dividend', type: 'INCOME' },
            { name: 'Rental Income', type: 'INCOME' },
            { name: 'Bonus', type: 'INCOME' },
            { name: 'Refund', type: 'INCOME' },
            { name: 'Interest', type: 'INCOME' },
            { name: 'Food & Dining', type: 'EXPENSE' },
            { name: 'Transportation', type: 'EXPENSE' },
            { name: 'Utilities', type: 'EXPENSE' },
            { name: 'Entertainment', type: 'EXPENSE' },
            { name: 'Healthcare', type: 'EXPENSE' },
            { name: 'Shopping', type: 'EXPENSE' },
            { name: 'Rent', type: 'EXPENSE' },
            { name: 'Subscriptions', type: 'EXPENSE' },
            { name: 'Insurance', type: 'EXPENSE' },
            { name: 'Education', type: 'EXPENSE' },
            { name: 'Clothing', type: 'EXPENSE' },
            { name: 'Groceries', type: 'EXPENSE' },
            { name: 'Phone Bill', type: 'EXPENSE' },
            { name: 'Internet', type: 'EXPENSE' },
            { name: 'Gym', type: 'EXPENSE' }
          ]

          await Promise.all(
            defaultCategories.map(cat =>
              prisma.category.create({
                data: { ...cat, userId: user.id }
              })
            )
          )
        } else if (!user.googleId) {
          // Existing email user linking their Google account
          user = await prisma.user.update({
            where: { id: user.id },
            data: { googleId, provider: 'GOOGLE' }
          })
        }

        done(null, user)
      } catch (err) {
        done(err)
      }
    }
  )
)

module.exports = passport