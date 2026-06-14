const router = require('express').Router()
const auth = require('../middleware/authMiddleware')
const upload = require('../middleware/uploadMiddleware')
const controller = require('../controllers/transactionController')

router.get('/', auth, controller.list)
router.post('/', auth, controller.create)
router.patch('/:id', auth, controller.update)
router.delete('/:id', auth, controller.delete)

// Receipt upload: single file, field name "receipt"
router.post('/receipt', auth, upload.single('receipt'), controller.uploadReceipt)

module.exports = router