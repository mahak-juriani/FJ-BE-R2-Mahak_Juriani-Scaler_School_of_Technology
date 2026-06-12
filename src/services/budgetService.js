const prisma =
    require('../prisma/client')

const email =
    require('./emailService')

exports.check =
    async (
        userId,
        categoryId
    ) => {

        console.log('CHECK START')

        const budget =
            await prisma.budget.findFirst({

                where: {
                    userId,
                    categoryId
                },

                include: {
                    category: true
                }

            })

        const tx =
            await prisma.transaction.findMany({

                where: {

                    userId,

                    categoryId,

                    type: 'EXPENSE'

                }

            })

        const spent =

            tx.reduce(

                (a, b) =>

                    a +

                    Number(
                        b.amount
                    ),

                0

            )

        console.log(
            'SPENT',
            spent
        )

        console.log(
            'LIMIT',
            budget.limit
        )

        if (

            spent >

            Number(
                budget.limit)

        ) {

            console.log(
                'OVER LIMIT'
            )

            const user =

                await prisma.user.findUnique({

                    where: {
                        id: userId
                    }

                })

            console.log(
                'SENDING EMAIL'
            )

            const exceededBy =
                spent -
                Number(
                    budget.limit
                )

            await email.send(

                user.email,

                '⚠️ Budget Alert',

                `
                Hello ${user.name || 'User'},

                You exceeded your budget for:

                ${budget.category.name}

                Budget:
                ₹${budget.limit}

                Spent:
                ₹${spent}

                Over Budget:
                ₹${exceededBy}

                Open the dashboard to review spending.

                — Personal Finance Tracker
                `

            )

        }

    }