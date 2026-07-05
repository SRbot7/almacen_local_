const { query } = require('../config/db');

async function findAll(productoId) {
  if (!productoId) {
    const sql = `
      SELECT
        m.*,
        p.codigo AS producto_codigo,
        p.nombre AS producto_nombre
      FROM movimientos m
      INNER JOIN productos p ON p.id = m.producto_id
      ORDER BY m.id DESC
      LIMIT 200
    `;
    const { rows } = await query(sql);
    return rows;
  }

  const sql = `
    SELECT
      m.*,
      p.codigo AS producto_codigo,
      p.nombre AS producto_nombre
    FROM movimientos m
    INNER JOIN productos p ON p.id = m.producto_id
    WHERE m.producto_id = $1
    ORDER BY m.id DESC
    LIMIT 200
  `;
  const { rows } = await query(sql, [productoId]);
  return rows;
}

async function create(data) {
  const sql = `
    INSERT INTO movimientos (
      producto_id,
      tipo,
      cantidad,
      stock_anterior,
      stock_nuevo,
      motivo,
      referencia,
      usuario_id
    )
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
    RETURNING *
  `;
  const params = [
    data.productoId,
    data.tipo,
    data.cantidad,
    data.stockAnterior,
    data.stockNuevo,
    data.motivo || null,
    data.referencia || null,
    data.usuarioId || null
  ];
  const { rows } = await query(sql, params);
  return rows[0];
}

module.exports = {
  findAll,
  create
};
