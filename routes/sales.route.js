const express = require('express')
const router = express.Router()
const controller = require('../controllers/sales.controller')

router.get('/',controller.getAllSales)
router.get('/:id',controller.getSalesById)
router.post('/',controller.createSales)
// router.delete('/:id',controller.deletePurchase)

module.exports = router