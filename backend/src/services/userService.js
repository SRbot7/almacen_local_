const userRepository = require('../repositories/userRepository');

const ALLOWED_ROLES = [
  'ADMIN',
  'SUPERVISOR',
  'ALMACENISTA',
  'MANTENIMIENTO',
  'LIMPIEZA',
  'CONSULTA'
];

async function list() {
  return userRepository.findAll();
}

async function create(payload) {
  if (!payload.nombre || !payload.email || !payload.rol) {
    const error = new Error('nombre, email y rol son obligatorios.');
    error.statusCode = 400;
    throw error;
  }

  if (!ALLOWED_ROLES.includes(payload.rol)) {
    const error = new Error('Rol invalido.');
    error.statusCode = 400;
    throw error;
  }

  const existing = await userRepository.findByEmail(payload.email);
  if (existing) {
    const error = new Error('Ya existe un usuario con ese email.');
    error.statusCode = 409;
    throw error;
  }

  return userRepository.create(payload);
}

module.exports = {
  list,
  create
};
