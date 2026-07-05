const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const movementController = require('../controllers/movementController');
const asyncHandler = require('../middlewares/asyncHandler');

const router = express.Router();

const facturaDir = path.join(__dirname, '..', '..', '..', 'uploads', 'facturas');
fs.mkdirSync(facturaDir, { recursive: true });

const facturaUpload = multer({
	storage: multer.diskStorage({
		destination: (req, file, cb) => cb(null, facturaDir),
		filename: (req, file, cb) => {
			const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
			cb(null, `factura-${Date.now()}${ext}`);
		}
	}),
	fileFilter: (req, file, cb) => {
		const ext = path.extname(file.originalname || '').toLowerCase();
		const allowedExt = ['.png', '.jpg', '.jpeg', '.webp', '.bmp', '.tif', '.tiff', '.gif'];
		const isImageMime = file.mimetype.startsWith('image/');
		const hasAllowedExt = allowedExt.includes(ext);

		if (!isImageMime && !hasAllowedExt) {
			cb(new Error('Solo se permiten imagenes para OCR inicial.'));
			return;
		}
		cb(null, true);
	},
	limits: { fileSize: 10 * 1024 * 1024 }
});

router.get('/', asyncHandler(movementController.list));
router.post('/', asyncHandler(movementController.create));
router.post('/entrada-factura', asyncHandler(movementController.createEntradaFactura));
router.post('/ocr-factura', facturaUpload.single('factura'), asyncHandler(movementController.analyzeFacturaOCR));

module.exports = router;
