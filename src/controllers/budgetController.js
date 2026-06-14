const prisma =
    require('../prisma/client')



exports.create =
    async (req, res) => {

        try {

            const {

                categoryId,

                limit,

                month,

                year

            } = req.body

            console.log(req.body)

            let category =

                await prisma.category.findFirst({

                    where: {

                        name:
                            categoryId

                    }

                })

            if (!category) {

                category =

                    await prisma.category.create({

                        data: {

                            name:
                                categoryId

                        }

                    })

            }

            const budget =

                await prisma.budget.create({

                    data: {

                        limit,

                        month,

                        year,

                        categoryId:
                            category.id,

                        category: {

                            connect: {

                                id:
                                    category.id

                            }

                        },

                        user: {

                            connect: {

                                id:
                                    req.user.id

                            }

                        }

                    }

                })

            res
                .status(201)
                .json(budget)

        }

        catch (err) {

            console.log(err)

            res
                .status(500)
                .json({

                    message:
                        err.message

                })

        }

    }

exports.progress =

    async (req, res) => {

        const budgets =

            await prisma.budget.findMany({

                where: {

                    userId:
                        req.user.id

                },

                include: {

                    category: true

                }

            })

        res.json(
            budgets
        )

    }