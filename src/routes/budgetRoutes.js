const router = require('express').Router()
const auth = require('../middleware/authMiddleware')
const controller = require('../controllers/budgetController')

// Must be before /:id routes to avoid conflicts
router.get('/progress', auth, controller.progress)
router.get('/overall', auth, controller.getOverall)

router.post('/', auth, controller.create)
router.post('/overall', auth, controller.createOverall)

router.delete('/:id', auth, controller.delete)

module.exports = router