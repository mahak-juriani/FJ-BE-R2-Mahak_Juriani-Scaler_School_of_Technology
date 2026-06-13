const router = require('express').Router()

const {

    register,

    login

} = require('../controllers/authController')
const passport =
    require('passport')
router.post('/register', register)

router.post('/login', login)

router.get(

    '/google',

    passport.authenticate(

        'google',

        {

            scope: [
                'profile',
                'email'
            ]

        }

    )

)

router.get(

    '/google/callback',

    passport.authenticate(

        'google',

        {

            session: false

        }

    ),

    (req, res) => {

        const jwt =
            require('jsonwebtoken')

        router.get(

            '/google/callback',

            passport.authenticate(

                'google',

                {

                    session: false,

                    failureRedirect: '/'

                }

            ),

            (req, res) => {

                res.send(`
                <script>

                localStorage.setItem(

                'token',

                'google-login'

                )

                window.location='/dashboard.html'

                </script>
                `)

            }
        )
    }

)

module.exports = router