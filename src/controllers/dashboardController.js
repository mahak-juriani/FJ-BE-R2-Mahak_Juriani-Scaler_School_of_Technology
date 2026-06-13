const prisma = require('../prisma/client')
const currency =
    require(
        '../services/currencyService'
    )
exports.summary =
    async (
        req,
        res
    ) => {

        try {

            const target =

                req.query.currency
                ||
                'INR'

            const tx =

                await prisma.transaction.findMany({

                    where: {
                        userId:
                            req.user.id
                    }

                })

            let income = 0
            let expense = 0

            for (

                const t

                of tx

            ) {

                const value =

                    await currency.convert(

                        t.amount,

                        t.currency,

                        target

                    )

                if (
                    t.type
                    ===
                    'INCOME'
                )

                    income += value

                else

                    expense += value

            }

            res.json({

                currency:
                    target,

                income:
                    income.toFixed(2),

                expense:
                    expense.toFixed(2),

                savings:
                    (
                        income -
                        expense
                    ).toFixed(2)

            })

        }

        catch (err) {

            res.status(500).json({

                message:
                    err.message

            })

        }

    }

exports.monthly = async (req, res) => {

    const month =
        Number(req.query.month)

    const year =
        Number(req.query.year)

    const start =
        new Date(year, month - 1, 1)

    const end =
        new Date(year, month, 1)

    const tx =
        await prisma.transaction.findMany({

            where: {

                userId: req.user.id,

                date: {

                    gte: start,

                    lt: end

                }

            }

        })

    res.json(tx)

}