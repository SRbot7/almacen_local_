require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');

const { testConnection } = require('./config/db');
const productRoutes = require('./routes/productRoutes');
const movementRoutes = require('./routes/movementRoutes');
const userRoutes = require('./routes/userRoutes');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const uploadsPath = path.join(__dirname, '..', '..', 'uploads');
const frontendPath = path.join(__dirname, '..', '..', 'frontend');

app.use('/uploads', express.static(uploadsPath));
app.use(express.static(frontendPath));

app.use('/api/productos', productRoutes);
app.use('/api/movimientos', movementRoutes);
app.use('/api/usuarios', userRoutes);

app.get('/health', (req, res) => {
  res.json({
    ok: true,
    sistema: 'almacen-local',
    fecha: new Date()
  });
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true, modulo: 'api-almacen' });
});

app.use(notFoundHandler);
app.use(errorHandler);

const PORT = process.env.PORT || 3001;

async function start() {
  await testConnection();
  app.listen(PORT, () => {
    console.log(`Servidor iniciado en puerto ${PORT}`);
  });
}

start();