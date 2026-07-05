const express = require('express');

const userController = require('../controllers/userController');
const asyncHandler = require('../middlewares/asyncHandler');

const router = express.Router();

router.get('/', asyncHandler(userController.list));
router.post('/', asyncHandler(userController.create));

module.exports = router;
