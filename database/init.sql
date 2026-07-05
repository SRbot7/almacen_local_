CREATE TABLE IF NOT EXISTS usuarios (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  rol VARCHAR(30) NOT NULL CHECK (rol IN (
    'ADMIN',
    'SUPERVISOR',
    'ALMACENISTA',
    'MANTENIMIENTO',
    'LIMPIEZA',
    'CONSULTA'
  )),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS productos (
  id SERIAL PRIMARY KEY,
  codigo VARCHAR(50) NOT NULL UNIQUE,
  nombre VARCHAR(180) NOT NULL,
  categoria VARCHAR(120),
  area VARCHAR(120),
  unidad VARCHAR(50),
  ubicacion VARCHAR(120),
  stock_actual NUMERIC(12, 2) NOT NULL DEFAULT 0,
  stock_minimo NUMERIC(12, 2) NOT NULL DEFAULT 0,
  stock_deseado NUMERIC(12, 2) NOT NULL DEFAULT 0,
  imagen_url TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT ck_stock_actual CHECK (stock_actual >= 0),
  CONSTRAINT ck_stock_minimo CHECK (stock_minimo >= 0),
  CONSTRAINT ck_stock_deseado CHECK (stock_deseado >= 0)
);

ALTER TABLE productos
ADD COLUMN IF NOT EXISTS stock_deseado NUMERIC(12, 2) NOT NULL DEFAULT 0;

ALTER TABLE productos
DROP CONSTRAINT IF EXISTS ck_stock_deseado;

ALTER TABLE productos
ADD CONSTRAINT ck_stock_deseado CHECK (stock_deseado >= 0);

CREATE TABLE IF NOT EXISTS movimientos (
  id SERIAL PRIMARY KEY,
  producto_id INTEGER NOT NULL REFERENCES productos(id) ON DELETE RESTRICT,
  tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('entrada', 'salida', 'ajuste')),
  cantidad NUMERIC(12, 2) NOT NULL,
  stock_anterior NUMERIC(12, 2) NOT NULL,
  stock_nuevo NUMERIC(12, 2) NOT NULL,
  motivo TEXT,
  referencia VARCHAR(120),
  usuario_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT ck_movimiento_cantidad CHECK (cantidad >= 0)
);

CREATE INDEX IF NOT EXISTS idx_movimientos_producto_id ON movimientos(producto_id);
CREATE INDEX IF NOT EXISTS idx_movimientos_created_at ON movimientos(created_at);

INSERT INTO usuarios (nombre, email, rol)
VALUES ('Admin Local', 'admin@local.test', 'ADMIN')
ON CONFLICT (email) DO NOTHING;
