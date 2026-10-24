const express = require('express');
const router = express.Router();
const { upload } = require('../config/cloudinary');
const { protect, admin } = require('../middlewares/authMiddleware');

// @route   POST /api/upload
// @desc    Upload a single image (stored as optimized WebP)
router.post('/', protect, admin, (req, res) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ message: err.message || 'Upload failed' });
    }
    if (!req.file) {
      return res.status(400).json({ message: 'No image provided' });
    }

    // req.file.path is the Cloudinary secure_url of the optimized .webp image
    res.json({
      message: 'Image uploaded successfully',
      imageUrl: req.file.path,
      publicId: req.file.filename,
    });
  });
});

module.exports = router;
