const router =
    require('express').Router()

const auth =
    require('../middleware/authMiddleware')

const controller =
    require('../controllers/dashboardController')

router.get(
    '/summary',
    auth,
    controller.summary
)

router.get(
    '/monthly',
    auth,
    controller.monthly
)

module.exports = router