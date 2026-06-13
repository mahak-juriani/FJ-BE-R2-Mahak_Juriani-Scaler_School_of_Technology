const express = require('express')
const path = require('path')
const authRoutes = require('./routes/authRoutes')
const categoryRoutes =
    require('./routes/categoryRoutes')

const transactionRoutes =
    require(
        './routes/transactionRoutes'
    )

const dashboardRoutes =
    require('./routes/dashboardRoutes')

const budgetRoutes =
    require('./routes/budgetRoutes')


const passport =
    require('./config/passport')

const profileRoutes =
    require('./routes/profileRoutes')

const investmentRoutes =
    require('./routes/investmentRoutes')


const app = express()

app.use(express.json())
app.use(
    '/uploads',

    express.static(
        path.join(
            __dirname,
            'uploads'
        )
    )
)
app.use(
    express.static(
        path.join(
            __dirname,
            'public'
        )
    )
)
app.use('/api/auth', authRoutes)
app.use(
    '/api/categories',
    categoryRoutes
)
app.use(
    '/api/transactions',
    transactionRoutes
)
app.use(
    '/api/dashboard',
    dashboardRoutes
)

app.use(
    '/api/budgets',
    budgetRoutes
)

app.use(
    passport.initialize()
)


app.use(
    '/api/profile',
    profileRoutes
)

app.use(
    '/api/investments',
    investmentRoutes
)


app.get(
    '/',
    (req, res) => {

        res.sendFile(

            path.join(
                __dirname,
                'public',
                'index.html'

            )

        )

    }
)
module.exports = app