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

        res.json({

            message:
                'Google Login Success',

            user: req.user

        })

    }

)

module.exports = router