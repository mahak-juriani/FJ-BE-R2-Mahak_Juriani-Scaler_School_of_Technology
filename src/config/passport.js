const passport = require('passport')

const GoogleStrategy =
    require(
        'passport-google-oauth20'
    ).Strategy

const prisma =
    require('../prisma/client')

passport.use(

    new GoogleStrategy(

        {

            clientID:
                process.env.GOOGLE_CLIENT_ID,

            clientSecret:
                process.env.GOOGLE_CLIENT_SECRET,

            callbackURL:
                process.env.GOOGLE_CALLBACK_URL

        },

        async (
            accessToken,
            refreshToken,
            profile,
            done
        ) => {

            try {

                let user =

                    await prisma.user.findUnique({

                        where: {

                            email:
                                profile.emails[0].value

                        }

                    })

                if (!user) {

                    user =

                        await prisma.user.create({

                            data: {

                                name:
                                    profile.displayName,

                                email:
                                    profile.emails[0].value,

                                provider:
                                    'GOOGLE'

                            }

                        })

                }

                done(
                    null,
                    user
                )

            }

            catch (err) {

                done(err)

            }

        }

    )

)

module.exports =
    passport