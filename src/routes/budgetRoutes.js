const router = require('express').Router()
const auth = require('../middleware/authMiddleware')
const controller = require('../controllers/budgetController')

router.post('/', auth, controller.create)
router.post('/overall', auth, controller.createOverall)
router.get('/overall', auth, controller.getOverall)
router.get('/progress', auth, controller.progress)
router.delete('/:id', auth, controller.delete)

module.exports = router