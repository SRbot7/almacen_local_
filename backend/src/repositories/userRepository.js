const { query } = require('../config/db');

async function findAll() {
  const sql = 'SELECT id, nombre, email, rol, created_at FROM usuarios ORDER BY id DESC';
  const { rows } = await query(sql);
  return rows;
}

async function findByEmail(email) {
  const { rows } = await query('SELECT * FROM usuarios WHERE email = $1', [email]);
  return rows[0] || null;
}

async function create(data) {
  const sql = `
    INSERT INTO usuarios (nombre, email, rol)
    VALUES ($1, $2, $3)
    RETURNING id, nombre, email, rol, created_at
  `;
  const { rows } = await query(sql, [data.nombre, data.email, data.rol]);
  return rows[0];
}

module.exports = {
  findAll,
  findByEmail,
  create
};
