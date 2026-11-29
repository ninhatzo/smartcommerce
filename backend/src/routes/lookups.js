'use strict';
const router = require('express').Router();
const pool = require('../db');
const { ah, text, HttpError } = require('../util');

// Listas auxiliares para os <select> da interface (base pequena: sem paginação).
router.get('/lookups', ah(async (req, res) => {
  const [categorias] = await pool.query('SELECT id, nome FROM categorias ORDER BY nome');
  const [fornecedores] = await pool.query('SELECT id, nome FROM fornecedores ORDER BY nome');
  const [funcionarios] = await pool.query('SELECT id, nome FROM funcionarios ORDER BY nome');
  const [clientes] = await pool.query('SELECT id, nome FROM clientes ORDER BY nome');
  const [produtos] = await pool.query(`
    SELECT p.id, p.nome, p.preco, p.categoria_id, e.quantidade AS estoque
    FROM produtos p LEFT JOIN estoque e ON e.produto_id = p.id
    ORDER BY p.nome`);
  res.json({ categorias, fornecedores, funcionarios, clientes, produtos });
}));

router.post('/categorias', ah(async (req, res) => {
  const nome = text(req.body.nome, 'Nome da categoria', 100);
  try {
    const [r] = await pool.execute('INSERT INTO categorias (nome) VALUES (?)', [nome]);
    res.status(201).json({ id: r.insertId, nome });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'Já existe uma categoria com esse nome.');
    throw e;
  }
}));

router.post('/fornecedores', ah(async (req, res) => {
  const nome = text(req.body.nome, 'Nome do fornecedor', 100);
  const [r] = await pool.execute('INSERT INTO fornecedores (nome) VALUES (?)', [nome]);
  res.status(201).json({ id: r.insertId, nome });
}));

module.exports = router;
