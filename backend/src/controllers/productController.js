const productService = require('../services/productService');

function buildImageUrl(req, file) {
  if (!file) {
    return null;
  }
  return `${req.protocol}://${req.get('host')}/uploads/productos/${file.filename}`;
}

async function list(req, res) {
  const items = await productService.list(req.query.q || '');
  res.json({ ok: true, data: items });
}

async function getById(req, res) {
  const item = await productService.getById(Number(req.params.id));
  res.json({ ok: true, data: item });
}

async function create(req, res) {
  const imagenUrl = buildImageUrl(req, req.file);
  const item = await productService.create({ ...req.body, imagenUrl });
  res.status(201).json({ ok: true, data: item });
}

async function update(req, res) {
  const current = await productService.getById(Number(req.params.id));
  const imagenUrl = req.file ? buildImageUrl(req, req.file) : current.imagen_url;

  const item = await productService.update(Number(req.params.id), {
    ...req.body,
    imagenUrl
  });

  res.json({ ok: true, data: item });
}

async function remove(req, res) {
  const deleted = await productService.remove(Number(req.params.id));
  res.json({ ok: true, data: deleted });
}

async function suggestCode(req, res) {
  const codigo = await productService.suggestNextCode(req.query.area, req.query.categoria);
  res.json({ ok: true, data: { codigo } });
}

module.exports = {
  list,
  getById,
  create,
  update,
  remove,
  suggestCode
};
