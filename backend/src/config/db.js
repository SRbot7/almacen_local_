const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'almacen_local'
});

async function query(text, params) {
  return pool.query(text, params);
}

async function testConnection() {
  try {
    await pool.query('SELECT NOW()');
    console.log('Conexion a PostgreSQL OK');
  } catch (error) {
    console.error('No se pudo conectar a PostgreSQL. Revisa .env y la base local.');
    console.error(error.message);
  }
}

module.exports = {
  pool,
  query,
  testConnection
};
