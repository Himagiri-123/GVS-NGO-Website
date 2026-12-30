const { protect, admin } = require('../middlewares/authMiddleware');
const express = require('express');
const router = express.Router();
const { getChikkiStocks, addChikkiStock, updateChikkiStock, deleteChikkiStock } = require('../controllers/chikkiStockController');

router.use(protect);
router.route('/').get(getChikkiStocks).post(addChikkiStock);
router.route('/:id').put(updateChikkiStock).delete(deleteChikkiStock);

module.exports = router;