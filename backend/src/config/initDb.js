require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || ''
};

const dbName = process.env.DB_NAME || 'almacen_local';

function validateDatabaseName(name) {
  const safe = /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name);
  if (!safe) {
    throw new Error('DB_NAME invalido. Usa solo letras, numeros y guion bajo.');
  }
}

async function ensureDatabaseExists() {
  validateDatabaseName(dbName);

  const client = new Client({ ...dbConfig, database: 'postgres' });
  await client.connect();

  try {
    const existsResult = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);

    if (existsResult.rowCount === 0) {
      await client.query(`CREATE DATABASE ${dbName}`);
      console.log(`Base creada: ${dbName}`);
    } else {
      console.log(`Base existente: ${dbName}`);
    }
  } finally {
    await client.end();
  }
}

async function runInitScript() {
  const sqlPath = path.join(__dirname, '..', '..', '..', 'database', 'init.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');

  const client = new Client({ ...dbConfig, database: dbName });
  await client.connect();

  try {
    await client.query(sql);
    console.log('Esquema aplicado correctamente.');
  } finally {
    await client.end();
  }
}

async function main() {
  try {
    await ensureDatabaseExists();
    await runInitScript();
    console.log('Inicializacion de base local completada.');
  } catch (error) {
    console.error('Error inicializando base local.');
    console.error(`host=${dbConfig.host} port=${dbConfig.port} user=${dbConfig.user} db=${dbName}`);
    console.error(error && error.message ? error.message : 'Sin mensaje de error');
    if (error && error.code) {
      console.error(`codigo=${error.code}`);
    }
    process.exitCode = 1;
  }
}

main();
