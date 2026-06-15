const prisma = require('../prisma/client')

const bcrypt = require('bcrypt')

const jwt = require('jsonwebtoken')

exports.register = async (req, res) => {

    try {

        const { name, email, password } = req.body

        if (!name || !email || !password) {

            return res.status(400).json({
                message: "Missing fields"
            })

        }

        const existing = await prisma.user.findUnique({
            where: { email }
        })

        if (existing) {

            return res.status(400).json({
                message: "User already present in the system, please sign in to continue"
            })

        }

        const hashed = await bcrypt.hash(password, 10)

        const user = await prisma.user.create({

            data: {
                name,
                email,
                password: hashed
            }

        })

        // Create default categories
        const defaultCategories = [
          // Income categories
          { name: 'Salary', type: 'INCOME' },
          { name: 'Freelance', type: 'INCOME' },
          { name: 'Dividend', type: 'INCOME' },
          { name: 'Rental Income', type: 'INCOME' },
          { name: 'Bonus', type: 'INCOME' },
          { name: 'Refund', type: 'INCOME' },
          { name: 'Interest', type: 'INCOME' },
          // Expense categories
          { name: 'Food & Dining', type: 'EXPENSE' },
          { name: 'Transportation', type: 'EXPENSE' },
          { name: 'Utilities', type: 'EXPENSE' },
          { name: 'Entertainment', type: 'EXPENSE' },
          { name: 'Healthcare', type: 'EXPENSE' },
          { name: 'Shopping', type: 'EXPENSE' },
          { name: 'Rent', type: 'EXPENSE' },
          { name: 'Subscriptions', type: 'EXPENSE' },
          { name: 'Insurance', type: 'EXPENSE' },
          { name: 'Education', type: 'EXPENSE' },
          { name: 'Clothing', type: 'EXPENSE' },
          { name: 'Groceries', type: 'EXPENSE' },
          { name: 'Phone Bill', type: 'EXPENSE' },
          { name: 'Internet', type: 'EXPENSE' },
          { name: 'Gym', type: 'EXPENSE' }
        ]

        await Promise.all(
          defaultCategories.map(cat =>
            prisma.category.create({
              data: { ...cat, userId: user.id }
            })
          )
        )

        res.status(201).json({
            message: "Registered",
            id: user.id
        })

    }

    catch (err) {

        res.status(500).json({
            message: err.message
        })

    }

}

exports.login = async (req, res) => {

    try {

        const { email, password } = req.body

        const user = await prisma.user.findUnique({
            where: { email }
        })

        if (!user) {

            return res.status(401).json({
                message: "Invalid credentials"
            })

        }

        const match = await bcrypt.compare(
            password,
            user.password
        )

        if (!match) {

            return res.status(401).json({
                message: "Invalid credentials"
            })

        }

        const token = jwt.sign(

            {
                id: user.id
            },

            process.env.JWT_SECRET,

            {
                expiresIn: "7d"
            }

        )

        res.json({
            token
        })

    }

    catch (err) {

        res.status(500).json({
            message: err.message
        })

    }

}