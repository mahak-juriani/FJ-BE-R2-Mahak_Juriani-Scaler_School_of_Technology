const router = require('express').Router()
const auth = require('../middleware/authMiddleware')
const upload = require('../middleware/uploadMiddleware')
const controller = require('../controllers/transactionController')

router.get('/', auth, controller.list)
router.post('/', auth, controller.create)
router.patch('/:id', auth, controller.update)
router.delete('/:id', auth, controller.delete)

// Create transaction + upload receipt in one step
router.post('/with-receipt', auth, upload.single('receipt'), controller.createWithReceipt)

// Legacy: attach receipt to existing transaction
router.post('/receipt', auth, upload.single('receipt'), controller.uploadReceipt)

module.exports = router