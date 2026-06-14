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
                message: "User exists"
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