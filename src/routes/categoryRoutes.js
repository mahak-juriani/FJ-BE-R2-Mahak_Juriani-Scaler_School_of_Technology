const router=require('express').Router()

const auth=require(
'../middleware/authMiddleware'
)

const controller=
require(
'../controllers/categoryController'
)

router.post(
'/',
auth,
controller.create
)

router.get(
'/',
auth,
controller.getAll
)

router.delete(
'/:id',
auth,
controller.remove
)

module.exports=router