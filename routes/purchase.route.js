const express = require('express')
const router = express.Router()
const controller = require('../controllers/purchase.controller')

router.get('/',controller.getAllPurchases)
router.get('/:id',controller.getPurchaseById)
router.post('/',controller.createPurchase)
// router.delete('/:id',controller.deletePurchase)

module.exports = router