const movementService = require('../services/movementService');

async function list(req, res) {
  const items = await movementService.list(req.query.productoId);
  res.json({ ok: true, data: items });
}

async function create(req, res) {
  const item = await movementService.create(req.body);
  res.status(201).json({ ok: true, data: item });
}

async function createEntradaFactura(req, res) {
  const result = await movementService.createEntradaFactura(req.body);
  res.status(201).json({ ok: true, data: result });
}

async function analyzeFacturaOCR(req, res) {
  if (!req.file) {
    return res.status(400).json({ ok: false, message: 'Debes adjuntar una imagen de factura.' });
  }

  const result = await movementService.analyzeFacturaOCR({
    filePath: req.file.path
  });

  res.json({ ok: true, data: result });
}

module.exports = {
  list,
  create,
  createEntradaFactura,
  analyzeFacturaOCR
};
