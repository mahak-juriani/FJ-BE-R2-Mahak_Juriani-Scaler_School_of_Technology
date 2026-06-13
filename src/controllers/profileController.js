const prisma =
    require('../prisma/client')

exports.get =
    async (req, res) => {

        const user =

            await prisma.user.findUnique({

                where: {
                    id: req.user.id
                },

                select: {

                    id: true,

                    name: true,

                    email: true,

                    currency: true

                }

            })

        res.json(user)

    }

exports.update =
    async (req, res) => {

        try {

            const user =

                await prisma.user.update({

                    where: {
                        id: req.user.id
                    },

                    data: req.body

                })

            res.json(user)

        }

        catch (err) {

            res.status(500).json({

                message:
                    err.message

            })

        }

    }