const router = require('express').Router()
const auth = require('../middleware/authMiddleware')
const controller = require('../controllers/reportController')

router.get('/monthly', auth, controller.monthly)
router.get('/summary', auth, controller.summary)

module.exports = router
