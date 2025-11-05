const express = require('express');
const router = express.Router();
const controller = require('../controllers/report.controller');

router.get('/profit', controller.getProfitLoss);
router.get('/dashboard', controller.getDashboardStats);

module.exports = router;
