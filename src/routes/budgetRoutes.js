const router=
require('express').Router()

const auth=
require('../middleware/authMiddleware')

const controller=
require('../controllers/budgetController')

router.post(
'/',
auth,
controller.create
)

router.get(
'/progress',
auth,
controller.progress
)

module.exports=router