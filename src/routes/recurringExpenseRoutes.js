const router = require('express').Router()
const auth = require('../middleware/authMiddleware')
const controller = require('../controllers/recurringExpenseController')

router.get('/', auth, controller.list)
router.post('/', auth, controller.create)
router.patch('/:id', auth, controller.update)
router.delete('/:id', auth, controller.delete)

module.exports = router
