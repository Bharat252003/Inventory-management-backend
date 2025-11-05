const express = require('express')
const router = express.Router()
const controller = require('../controllers/stock.controller')

router.get('/', controller.getAllStock)
router.get('/:id', controller.getStockByProductId)
router.get('/:id/history', controller.getProductTransactionHistory)
router.post('/', controller.createOrUpdateStock)

module.exports = router