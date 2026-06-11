const router=
require('express').Router()

const auth=
require('../middleware/authMiddleware')

const controller=
require(
'../controllers/transactionController'
)

router.post(
'/',
auth,
controller.create
)

router.get(
'/',
auth,
controller.list
)

router.delete(
'/:id',
auth,
controller.delete
)

module.exports=router