const { pool } = require('../config/db');
const movementRepository = require('../repositories/movementRepository');
const Tesseract = require('tesseract.js');

const ALLOWED_TYPES = ['entrada', 'salida', 'ajuste'];

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : NaN;
}

function validatePayload(payload) {
  const productoId = Number(payload.productoId);
  if (!Number.isInteger(productoId) || productoId <= 0) {
    const error = new Error('productoId invalido.');
    error.statusCode = 400;
    throw error;
  }

  if (!ALLOWED_TYPES.includes(payload.tipo)) {
    const error = new Error('tipo invalido. Usa entrada, salida o ajuste.');
    error.statusCode = 400;
    throw error;
  }

  return productoId;
}

async function list(productoId) {
  return movementRepository.findAll(productoId);
}

async function applyEntrada(client, payload) {
  const productResult = await client.query(
    'SELECT id, codigo, nombre, stock_actual FROM productos WHERE id = $1 FOR UPDATE',
    [payload.productoId]
  );

  if (!productResult.rows.length) {
    const error = new Error('Producto no encontrado para entrada.');
    error.statusCode = 404;
    throw error;
  }

  const cantidad = toNumber(payload.cantidad);
  if (!(cantidad > 0)) {
    const error = new Error('cantidad debe ser mayor a 0.');
    error.statusCode = 400;
    throw error;
  }

  const product = productResult.rows[0];
  const stockAnterior = Number(product.stock_actual);
  const stockNuevo = stockAnterior + cantidad;

  await client.query('UPDATE productos SET stock_actual = $2, updated_at = NOW() WHERE id = $1', [
    payload.productoId,
    stockNuevo
  ]);

  const movementResult = await client.query(
    `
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
    VALUES ($1,'entrada',$2,$3,$4,$5,$6,$7)
    RETURNING *
  `,
    [
      payload.productoId,
      cantidad,
      stockAnterior,
      stockNuevo,
      payload.motivo || null,
      payload.referencia || null,
      payload.usuarioId || null
    ]
  );

  return {
    movimiento: movementResult.rows[0],
    producto: {
      id: product.id,
      codigo: product.codigo,
      nombre: product.nombre
    },
    cantidad
  };
}

async function resolveProductoByToken(client, token) {
  const cleanToken = String(token || '').trim();
  if (!cleanToken) {
    return { status: 'empty' };
  }

  const byCode = await client.query(
    'SELECT id, codigo, nombre FROM productos WHERE LOWER(codigo) = LOWER($1) LIMIT 1',
    [cleanToken]
  );
  if (byCode.rows.length) {
    return { status: 'ok', product: byCode.rows[0], mode: 'codigo' };
  }

  const byName = await client.query(
    'SELECT id, codigo, nombre FROM productos WHERE nombre ILIKE $1 ORDER BY nombre LIMIT 2',
    [`%${cleanToken}%`]
  );
  if (!byName.rows.length) {
    return { status: 'not_found' };
  }
  if (byName.rows.length > 1) {
    return { status: 'ambiguous', candidates: byName.rows };
  }

  return { status: 'ok', product: byName.rows[0], mode: 'nombre' };
}

async function createEntradaFactura(payload) {
  const items = Array.isArray(payload.items) ? payload.items : [];
  if (!items.length) {
    const error = new Error('Debes enviar al menos un item para la factura.');
    error.statusCode = 400;
    throw error;
  }

  const referencia = String(payload.referencia || '').trim();
  const proveedor = String(payload.proveedor || '').trim();
  const motivoBase = `Entrada por factura${proveedor ? ` - ${proveedor}` : ''}`;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const aplicados = [];
    const rechazados = [];

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i] || {};
      const token = item.codigo || item.descripcion || item.query || '';
      const cantidad = toNumber(item.cantidad);

      if (!(cantidad > 0)) {
        rechazados.push({
          linea: i + 1,
          token,
          reason: 'cantidad_invalida'
        });
        continue;
      }

      const resolved = await resolveProductoByToken(client, token);
      if (resolved.status !== 'ok') {
        rechazados.push({
          linea: i + 1,
          token,
          reason: resolved.status,
          candidates: resolved.candidates || []
        });
        continue;
      }

      const applied = await applyEntrada(client, {
        productoId: resolved.product.id,
        cantidad,
        motivo: `${motivoBase} (linea ${i + 1})`,
        referencia,
        usuarioId: payload.usuarioId || null
      });

      aplicados.push({
        linea: i + 1,
        matchBy: resolved.mode,
        token,
        productoId: applied.producto.id,
        codigo: applied.producto.codigo,
        nombre: applied.producto.nombre,
        cantidad: applied.cantidad
      });
    }

    await client.query('COMMIT');
    return {
      referencia,
      proveedor,
      totalRecibidos: items.length,
      totalAplicados: aplicados.length,
      totalRechazados: rechazados.length,
      aplicados,
      rechazados
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

function parseFacturaLinesFromText(text) {
  const rawLines = String(text || '')
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const parsed = [];
  for (const line of rawLines) {
    if (!/^\d{1,3}\s+/.test(line)) {
      continue;
    }

    if (!/\$\d/.test(line)) {
      continue;
    }

    let clean = line
      .replace(/\$[\d,]+\.\d{2}\s+\$[\d,]+\.\d{2}.*/g, '')
      .replace(/\$[\d,]+\.\d{2}.*/g, '')
      .trim();

    const tokens = clean.split(' ').filter(Boolean);
    if (tokens.length < 6) {
      continue;
    }

    const lineaOCR = Number(tokens[0]);
    const codigoProveedor = tokens[1] || '';
    const cantidad = Number(String(tokens[2] || '').replace(',', ''));
    const unidadProveedor = tokens[3] || '';
    const descripcionOCR = tokens.slice(5).join(' ').trim();

    if (!descripcionOCR) {
      continue;
    }

    parsed.push({
      lineaOCR: Number.isFinite(lineaOCR) ? lineaOCR : null,
      codigoProveedor,
      cantidad: Number.isFinite(cantidad) && cantidad > 0 ? cantidad : 1,
      unidadProveedor,
      descripcionOCR
    });
  }

  return parsed;
}

async function analyzeFacturaOCR(payload) {
  if (!payload.filePath) {
    const error = new Error('Archivo de factura requerido para OCR.');
    error.statusCode = 400;
    throw error;
  }

  const ocrResult = await Tesseract.recognize(payload.filePath, 'spa+eng');
  const text = ocrResult.data.text || '';
  const parsedLines = parseFacturaLinesFromText(text);

  const client = await pool.connect();
  try {
    const suggestions = [];
    for (const line of parsedLines) {
      const resolved = await resolveProductoByToken(client, line.descripcionOCR);
      if (resolved.status === 'ok') {
        suggestions.push({
          ...line,
          matchStatus: 'ok',
          sugerenciaCodigo: resolved.product.codigo,
          sugerenciaNombre: resolved.product.nombre,
          productoId: resolved.product.id
        });
      } else {
        suggestions.push({
          ...line,
          matchStatus: resolved.status,
          candidates: resolved.candidates || []
        });
      }
    }

    return {
      totalLineasOCR: parsedLines.length,
      textoPreview: text.slice(0, 1800),
      lineas: suggestions
    };
  } finally {
    client.release();
  }
}

async function create(payload) {
  const productoId = validatePayload(payload);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const productResult = await client.query(
      'SELECT id, stock_actual FROM productos WHERE id = $1 FOR UPDATE',
      [productoId]
    );
    if (!productResult.rows.length) {
      const error = new Error('Producto no encontrado.');
      error.statusCode = 404;
      throw error;
    }

    const product = productResult.rows[0];
    const stockAnterior = Number(product.stock_actual);
    let stockNuevo = stockAnterior;
    let cantidadMovimiento = 0;

    if (payload.tipo === 'entrada' || payload.tipo === 'salida') {
      const cantidad = toNumber(payload.cantidad);
      if (!(cantidad > 0)) {
        const error = new Error('cantidad debe ser mayor a 0.');
        error.statusCode = 400;
        throw error;
      }

      if (payload.tipo === 'entrada') {
        stockNuevo = stockAnterior + cantidad;
      }

      if (payload.tipo === 'salida') {
        if (cantidad > stockAnterior) {
          const error = new Error('Stock insuficiente para salida.');
          error.statusCode = 400;
          throw error;
        }
        stockNuevo = stockAnterior - cantidad;
      }

      cantidadMovimiento = cantidad;
    }

    if (payload.tipo === 'ajuste') {
      const requested = toNumber(payload.stockNuevo);
      if (requested < 0 || Number.isNaN(requested)) {
        const error = new Error('stockNuevo invalido para ajuste.');
        error.statusCode = 400;
        throw error;
      }
      stockNuevo = requested;
      cantidadMovimiento = Math.abs(stockNuevo - stockAnterior);
    }

    await client.query('UPDATE productos SET stock_actual = $2, updated_at = NOW() WHERE id = $1', [
      productoId,
      stockNuevo
    ]);

    const movementResult = await client.query(
      `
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
    `,
      [
        productoId,
        payload.tipo,
        cantidadMovimiento,
        stockAnterior,
        stockNuevo,
        payload.motivo || null,
        payload.referencia || null,
        payload.usuarioId || null
      ]
    );

    await client.query('COMMIT');
    return movementResult.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

module.exports = {
  list,
  create,
  createEntradaFactura,
  analyzeFacturaOCR
};
