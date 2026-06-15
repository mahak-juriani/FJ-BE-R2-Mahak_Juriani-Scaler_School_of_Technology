const router = require('express').Router()
const auth = require('../middleware/authMiddleware')
const controller = require('../controllers/aiController')

router.post('/categorize-expense', auth, controller.categorizeExpense)
router.post('/detect-category-and-type', auth, controller.detectCategoryAndType)
router.get('/budget-recommendations', auth, controller.budgetRecommendations)
router.get('/financial-insights', auth, controller.financialInsights)

module.exports = router
