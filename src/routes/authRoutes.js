const router = require('express').Router()
const passport = require('passport')
const jwt = require('jsonwebtoken')
const { register, login } = require('../controllers/authController')

router.post('/register', register)
router.post('/login', login)

// Step 1: redirect user to Google consent screen
router.get(
  '/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
)

// Step 2: Google redirects back here after user consents
router.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: '/?error=oauth' }),
  (req, res) => {
    // req.user is set by passport GoogleStrategy
    const token = jwt.sign(
      { id: req.user.id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    )
    // Redirect to dashboard; frontend picks up token from query param
    res.redirect(`/dashboard.html?token=${token}`)
  }
)

module.exports = router