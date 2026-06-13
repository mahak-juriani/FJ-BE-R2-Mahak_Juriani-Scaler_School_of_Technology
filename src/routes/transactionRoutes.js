const router =
    require('express').Router()

const auth =
    require('../middleware/authMiddleware')

const controller =
    require(
        '../controllers/transactionController'
    )

const upload =
    require('../middleware/uploadMiddleware')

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



router.post(
    '/receipt',
    auth,
    upload.any(),
    controller.uploadReceipt
)

router.patch(

    '/:id',

    auth,

    controller.update

)
module.exports = router