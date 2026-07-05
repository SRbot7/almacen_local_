const { query } = require('../config/db');

async function findAll(search = '') {
  if (!search) {
    const sql = `
      SELECT *
      FROM productos
      ORDER BY id DESC
    `;
    const { rows } = await query(sql);
    return rows;
  }

  const sql = `
    SELECT *
    FROM productos
    WHERE codigo ILIKE $1 OR nombre ILIKE $1 OR categoria ILIKE $1
    ORDER BY id DESC
  `;
  const { rows } = await query(sql, [`%${search}%`]);
  return rows;
}

async function findById(id) {
  const { rows } = await query('SELECT * FROM productos WHERE id = $1', [id]);
  return rows[0] || null;
}

async function findByCode(codigo) {
  const { rows } = await query('SELECT * FROM productos WHERE codigo = $1', [codigo]);
  return rows[0] || null;
}

async function findCodesByPrefix(prefix) {
  const sql = 'SELECT codigo FROM productos WHERE codigo ILIKE $1';
  const { rows } = await query(sql, [`${prefix}%`]);
  return rows.map((row) => row.codigo);
}

async function create(data) {
  const sql = `
    INSERT INTO productos (
      codigo,
      nombre,
      categoria,
      area,
      unidad,
      ubicacion,
      stock_actual,
      stock_minimo,
      stock_deseado,
      imagen_url
    )
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
    RETURNING *
  `;
  const params = [
    data.codigo,
    data.nombre,
    data.categoria || null,
    data.area || null,
    data.unidad || null,
    data.ubicacion || null,
    data.stockActual,
    data.stockMinimo,
    data.stockDeseado,
    data.imagenUrl || null
  ];
  const { rows } = await query(sql, params);
  return rows[0];
}

async function update(id, data) {
  const sql = `
    UPDATE productos
    SET
      codigo = $2,
      nombre = $3,
      categoria = $4,
      area = $5,
      unidad = $6,
      ubicacion = $7,
      stock_actual = $8,
      stock_minimo = $9,
      stock_deseado = $10,
      imagen_url = $11,
      updated_at = NOW()
    WHERE id = $1
    RETURNING *
  `;
  const params = [
    id,
    data.codigo,
    data.nombre,
    data.categoria || null,
    data.area || null,
    data.unidad || null,
    data.ubicacion || null,
    data.stockActual,
    data.stockMinimo,
    data.stockDeseado,
    data.imagenUrl || null
  ];
  const { rows } = await query(sql, params);
  return rows[0] || null;
}

async function deleteById(id) {
  const sql = 'DELETE FROM productos WHERE id = $1 RETURNING id';
  const { rows } = await query(sql, [id]);
  return rows[0] || null;
}

module.exports = {
  findAll,
  findById,
  findByCode,
  findCodesByPrefix,
  create,
  update,
  deleteById
};
