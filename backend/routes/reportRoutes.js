const { protect, admin } = require('../middlewares/authMiddleware');
const express = require('express');
const router = express.Router();
const { submitReport, getReports, updateReport, deleteReport } = require('../controllers/reportController');

router.post('/', protect, submitReport); 
router.get('/', getReports);    
router.put('/:id', protect, updateReport); 
router.delete('/:id', protect, deleteReport); 

module.exports = router;