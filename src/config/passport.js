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