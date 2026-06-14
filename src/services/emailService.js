const sgMail =
    require(
        '@sendgrid/mail'
    )

sgMail.setApiKey(
    process.env
        .SENDGRID_API_KEY
)

exports.send =

    async (

        to,

        subject,

        text,

        html

    ) => {

        try {

            const response =

                await sgMail.send({

                    to,

                    from:
                        process.env
                            .EMAIL_FROM,

                    subject,

                    text,

                    html

                })

            console.log(

                'EMAIL STATUS',

                response[0]
                    .statusCode

            )

        }

        catch (err) {

            console.log(
                'EMAIL ERROR'
            )

            console.log(

                err.response?.body

                ||

                err.message

            )

        }

    }