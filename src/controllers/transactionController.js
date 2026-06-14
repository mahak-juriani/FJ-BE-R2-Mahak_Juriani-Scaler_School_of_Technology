const prisma = require('../prisma/client')
const budget =
    require(
        '../services/budgetService'
    )
exports.create = async (req, res) => {
    console.log(req.body)
    try {

        const {
            amount,
            description,
            date,
            type,
            currency,
            categoryId
        } = req.body

        if (categoryId) {

            const category =
                await prisma.category.findUnique({
                    where: { id: categoryId }
                })

            if (!category) {

                return res.status(400).json({
                    message: "Invalid category"
                })

            }

        }

        const tx =
            await prisma.transaction.create({

                data: {
                    amount,
                    description,
                    date: new Date(date),
                    type,
                    currency,
                    categoryId,
                    userId: req.user.id
                }

            })

        console.log('TRANSACTION CREATED')

        await budget.check(
            req.user.id,
            categoryId
        )

        console.log('BUDGET CHECK DONE')

        res.status(201).json(tx)

        await budget.check(

            req.user.id,

            categoryId

        )

    }

    catch (err) {

        res.status(500).json({
            message: err.message
        })

    }

}

console.log(
'TRANSACTION CREATED'
)
console.log('transaction list')
exports.list =
    async (req, res) => {

        const data =

            await prisma.transaction.findMany({

                where: {

                    userId: req.user.id

                },

                include: {

                    category: true

                },

                orderBy: {

                    date: 'desc'

                }

            })

        res.json(data)

    }

console.log('transaction delete')
exports.delete =
    async (req, res) => {

        await prisma.transaction.delete({

            where: {

                id: req.params.id

            }

        })

        res.json({

            message: "Deleted"

        })

    }
console.log(
    'UPLOAD RECEIPT'
)
exports.uploadReceipt = async (req, res) => {

    try {

        const file =
            req.files?.[0]

        if (!file) {

            return res.status(400).json({
                message: "No receipt uploaded"
            })

        }

        const tx =
            await prisma.transaction.update({

                where: {
                    id: req.body.transactionId
                },

                data: {

                    receiptUrl:
                        `/uploads/${file.filename}`

                }

            })

        res.json({

            message: "Receipt uploaded",

            receiptUrl:
                tx.receiptUrl

        })

    }

    catch (err) {

        res.status(500).json({
            message: err.message
        })

    }

}
console.log(
    'update'
)
exports.update =
    async (req, res) => {

        try {

            const {

                amount,

                description,

                date,

                type,

                currency,

                categoryId

            } = req.body

            const tx =

                await prisma.transaction.update({

                    where: {
                        id: req.params.id
                    },

                    data: {

                        amount,

                        description,

                        date:
                            date
                                ?
                                new Date(date)
                                :
                                undefined,

                        type,

                        currency,

                        categoryId

                    }

                })

            res.json(tx)

        }

        catch (err) {

            res.status(500).json({

                message:
                    err.message

            })

        }

    }