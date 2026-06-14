const prisma =
    require('../prisma/client')

const email =
    require('./emailService')

exports.checkBudget =

    async (

        userId,

        categoryId

    ) => {

        console.log(
            'CHECK START'
        )

        const budget =

            await prisma.budget.findFirst({

                where: {

                    userId,

                    categoryId

                }

            })

        if (
            !budget
        ) {

            console.log(
                'NO BUDGET'
            )

            return

        }

        const tx =

            await prisma.transaction.findMany({

                where: {

                    userId,

                    categoryId,

                    type:
                        'EXPENSE'

                }

            })

        const spent =

            tx.reduce(

                (
                    sum,
                    t
                ) =>

                    sum +

                    Number(
                        t.amount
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
                budget.limit
            )

        ) {

            console.log(
                'OVER LIMIT'
            )

            await email.send(

                user.email,

                'Budget Limit Exceeded',

                `Spent ₹${spent}`,

                `

<h2>

Budget Alert

</h2>

<p>

Category:
<b>

${budget.category?.name}

</b>

</p>

<p>

Limit:
₹${budget.limit}

</p>

<p>

Spent:
₹${spent}

</p>

<p>

You crossed your monthly limit.

</p>

`

            )

        }

        console.log(
            'BUDGET CHECK DONE'
        )

    }