const prisma =
    require('../prisma/client')

exports.create =
    async (req, res) => {

        try {

            const {

                name,
                amount,
                date

            } = req.body

            const inv =

                await prisma.investment.create({

                    data: {

                        name,

                        amount,

                        date:
                            new Date(date),

                        userId:
                            req.user.id

                    }

                })

            res.json(inv)

        }

        catch (err) {

            res.status(500).json({

                message:
                    err.message

            })

        }

    }

exports.list =
    async (req, res) => {

        try {

            const data =

                await prisma.investment.findMany({

                    where: {

                        userId:
                            req.user.id

                    }

                })

            res.json(data)

        }

        catch (err) {

            res.status(500).json({

                message:
                    err.message

            })

        }

    }