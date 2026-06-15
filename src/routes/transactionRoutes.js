const router = require('express').Router()
const auth = require('../middleware/authMiddleware')
const uploadMiddleware = require('../middleware/uploadMiddleware')
const controller = require('../controllers/transactionController')

router.get('/', auth, controller.list)

// Specific routes first (with file uploads)
router.post('/import-csv', auth, uploadMiddleware.single('csvFile'), controller.importCSV)
router.post('/with-receipt', auth, uploadMiddleware.single('receipt'), controller.createWithReceipt)
router.post('/receipt', auth, uploadMiddleware.single('receipt'), controller.uploadReceipt)

// Generic routes last
router.post('/', auth, controller.create)
router.patch('/:id', auth, controller.update)
router.delete('/:id', auth, controller.delete)

module.exports = router