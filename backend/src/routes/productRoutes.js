const express = require('express');

const productController = require('../controllers/productController');
const asyncHandler = require('../middlewares/asyncHandler');
const upload = require('../middlewares/uploadMiddleware');

const router = express.Router();

router.get('/', asyncHandler(productController.list));
router.get('/sugerir-codigo', asyncHandler(productController.suggestCode));
router.get('/:id', asyncHandler(productController.getById));
router.post('/', upload.single('imagen'), asyncHandler(productController.create));
router.put('/:id', upload.single('imagen'), asyncHandler(productController.update));
router.delete('/:id', asyncHandler(productController.remove));

module.exports = router;
