const userService = require('../services/userService');

async function list(req, res) {
  const items = await userService.list();
  res.json({ ok: true, data: items });
}

async function create(req, res) {
  const item = await userService.create(req.body);
  res.status(201).json({ ok: true, data: item });
}

module.exports = {
  list,
  create
};
