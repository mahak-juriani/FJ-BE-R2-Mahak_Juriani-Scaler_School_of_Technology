const prisma = require('../prisma/client')

exports.summary = async (req, res) => {

    try {

        const tx =
            await prisma.transaction.findMany({

                where: {
                    userId: req.user.id
                }

            })

        let income = 0
        let expense = 0

        tx.forEach(t => {

            const amount = Number(t.amount)

            if (t.type === "INCOME")
                income += amount

            else
                expense += amount

        })

        res.json({

            income,

            expense,

            savings: income - expense,

            totalTransactions: tx.length

        })

    }

    catch (err) {

        res.status(500).json({
            message: err.message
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