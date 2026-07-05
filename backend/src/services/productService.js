const productRepository = require('../repositories/productRepository');

const ALLOWED_UNITS = ['pz', 'caja', 'cubeta', 'galon', 'kg', 'metros', 'bulto 25 kg', 'bulto 50 kg'];
const CATEGORY_CODE_MAP = {
  consumible: 'CN',
  herramienta: 'HR',
  epp: 'EP',
  lubricante: 'LB',
  electrico: 'EL',
  neumatico: 'NE',
  refaccion: 'RF',
  limpieza: 'LP'
};

const AREA_CODE_MAP = {
  MTTO: 'MTTO',
  LIMPIEZA: 'LIM',
  ALMACEN: 'ALM',
  OPERACIONES: 'OPE',
  SEGURIDAD: 'SEG'
};

function toNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function validateProductPayload(data) {
  if (!data.codigo || !data.nombre) {
    const error = new Error('codigo y nombre son obligatorios.');
    error.statusCode = 400;
    throw error;
  }

  if (!data.unidad || !ALLOWED_UNITS.includes(String(data.unidad).trim().toLowerCase())) {
    const error = new Error(`unidad invalida. Usa: ${ALLOWED_UNITS.join(', ')}`);
    error.statusCode = 400;
    throw error;
  }
}

function resolvePrefix(area, categoria) {
  const areaCode = AREA_CODE_MAP[String(area || '').trim().toUpperCase()] || 'GEN';
  const categoryCode = CATEGORY_CODE_MAP[String(categoria || '').trim().toLowerCase()] || 'OT';
  return `${areaCode}-${categoryCode}-`;
}

async function list(search) {
  return productRepository.findAll(search);
}

async function getById(id) {
  const product = await productRepository.findById(id);
  if (!product) {
    const error = new Error('Producto no encontrado.');
    error.statusCode = 404;
    throw error;
  }
  return product;
}

async function create(payload) {
  validateProductPayload(payload);

  const existing = await productRepository.findByCode(payload.codigo);
  if (existing) {
    const error = new Error('Ya existe un producto con ese codigo.');
    error.statusCode = 409;
    throw error;
  }

  return productRepository.create({
    ...payload,
    unidad: String(payload.unidad).trim().toLowerCase(),
    stockActual: toNumber(payload.stockActual, 0),
    stockMinimo: toNumber(payload.stockMinimo, 0),
    stockDeseado: toNumber(payload.stockDeseado, 0)
  });
}

async function update(id, payload) {
  validateProductPayload(payload);

  const current = await getById(id);
  if (current.codigo !== payload.codigo) {
    const existing = await productRepository.findByCode(payload.codigo);
    if (existing) {
      const error = new Error('Ya existe un producto con ese codigo.');
      error.statusCode = 409;
      throw error;
    }
  }

  const updated = await productRepository.update(id, {
    ...payload,
    unidad: String(payload.unidad).trim().toLowerCase(),
    stockActual: toNumber(payload.stockActual, 0),
    stockMinimo: toNumber(payload.stockMinimo, 0),
    stockDeseado: toNumber(payload.stockDeseado, 0)
  });

  return updated;
}

async function remove(id) {
  await getById(id);
  const deleted = await productRepository.deleteById(id);
  return deleted;
}

async function suggestNextCode(area, categoria) {
  if (!area || !categoria) {
    const error = new Error('area y categoria son obligatorios para sugerir codigo.');
    error.statusCode = 400;
    throw error;
  }

  const prefix = resolvePrefix(area, categoria);
  const existingCodes = await productRepository.findCodesByPrefix(prefix);

  let maxSeq = 0;
  for (const code of existingCodes) {
    const match = String(code).match(/-(\d+)$/);
    if (!match) {
      continue;
    }
    const seq = Number(match[1]);
    if (Number.isFinite(seq) && seq > maxSeq) {
      maxSeq = seq;
    }
  }

  const next = String(maxSeq + 1).padStart(3, '0');
  return `${prefix}${next}`;
}

module.exports = {
  list,
  getById,
  create,
  update,
  remove,
  suggestNextCode
};
