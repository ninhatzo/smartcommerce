'use strict';
const router = require('express').Router();
const pool = require('../db');
const { ah, id, text, HttpError, PEDIDOS_FIN } = require('../util');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validarCliente(b) {
  const nome = text(b.nome, 'Nome', 100);
  const email = text(b.email, 'E-mail', 150).toLowerCase();
  if (!EMAIL.test(email)) throw new HttpError(400, 'E-mail inválido.');
  return { nome, email };
}

function validarEndereco(e) {
  const cidade = text(e.cidade, 'Cidade', 80);
  const uf = text(e.uf, 'UF', 2).toUpperCase();
  if (!/^[A-Z]{2}$/.test(uf)) throw new HttpError(400, 'UF deve ter 2 letras.');
  const logradouro = text(e.logradouro, 'Logradouro', 150);
  return { cidade, uf, logradouro };
}

function tratarDuplicado(e) {
  if (e.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'Já existe um cliente com esse e-mail.');
  throw e;
}

// Listagem com total de pedidos e total de compras (agregados antes do JOIN).
router.get('/', ah(async (req, res) => {
  const busca = String(req.query.busca || '').trim();
  const params = [];
  let where = '';
  if (busca) {
    where = 'WHERE c.nome LIKE ? OR c.email LIKE ?';
    params.push(`%${busca}%`, `%${busca}%`);
  }
  const [rows] = await pool.execute(`
    SELECT c.id, c.nome, c.email,
           COALESCE(v.pedidos, 0) AS pedidos,
           COALESCE(v.total_compras, 0) AS total_compras,
           COALESCE(e.enderecos, 0) AS enderecos
    FROM clientes c
    LEFT JOIN (SELECT p.cliente_id, COUNT(DISTINCT p.id) AS pedidos,
                      SUM(i.quantidade * i.valor_unitario) AS total_compras
               FROM pedidos p INNER JOIN itens_pedido i ON i.pedido_id = p.id
               GROUP BY p.cliente_id) v ON v.cliente_id = c.id
    LEFT JOIN (SELECT cliente_id, COUNT(*) AS enderecos FROM enderecos GROUP BY cliente_id) e
           ON e.cliente_id = c.id
    ${where}
    ORDER BY c.id`, params);
  res.json(rows);
}));

// Detalhe: dados, endereços e histórico de compras com situação de pagamento.
router.get('/:id', ah(async (req, res) => {
  const cid = id(req.params.id);
  const [[cliente]] = await pool.execute('SELECT id, nome, email FROM clientes WHERE id = ?', [cid]);
  if (!cliente) throw new HttpError(404, 'Cliente não encontrado.');
  const [enderecos] = await pool.execute(
    'SELECT id, cidade, uf, logradouro FROM enderecos WHERE cliente_id = ? ORDER BY id', [cid]);
  const [historico] = await pool.execute(`
    SELECT f.pedido_id, f.data_pedido, f.qtd_itens, f.total_pedido, f.pago, f.saldo, f.situacao,
           fu.nome AS vendedor
    FROM (${PEDIDOS_FIN}) f
    INNER JOIN funcionarios fu ON fu.id = f.funcionario_id
    WHERE f.cliente_id = ?
    ORDER BY f.data_pedido DESC, f.pedido_id DESC`, [cid]);
  const total_compras = historico.reduce((s, p) => s + p.total_pedido, 0);
  const saldo_devedor = historico.reduce((s, p) => s + p.saldo, 0);
  res.json({ ...cliente, enderecos, historico, total_compras, saldo_devedor });
}));

router.post('/', ah(async (req, res) => {
  const c = validarCliente(req.body);
  const enderecos = Array.isArray(req.body.enderecos) ? req.body.enderecos.map(validarEndereco) : [];
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [r] = await conn.execute('INSERT INTO clientes (nome, email) VALUES (?, ?)', [c.nome, c.email]);
    for (const e of enderecos) {
      await conn.execute(
        'INSERT INTO enderecos (cliente_id, cidade, uf, logradouro) VALUES (?, ?, ?, ?)',
        [r.insertId, e.cidade, e.uf, e.logradouro]);
    }
    await conn.commit();
    res.status(201).json({ id: r.insertId, ...c });
  } catch (e) {
    await conn.rollback();
    tratarDuplicado(e);
  } finally {
    conn.release();
  }
}));

router.put('/:id', ah(async (req, res) => {
  const cid = id(req.params.id);
  const c = validarCliente(req.body);
  try {
    const [r] = await pool.execute('UPDATE clientes SET nome = ?, email = ? WHERE id = ?', [c.nome, c.email, cid]);
    if (!r.affectedRows) throw new HttpError(404, 'Cliente não encontrado.');
    res.json({ id: cid, ...c });
  } catch (e) {
    tratarDuplicado(e);
  }
}));

// Exclusão respeitando a integridade: cliente com pedidos não pode ser excluído.
// Os endereços (dependentes diretos) são removidos junto, na mesma transação.
router.delete('/:id', ah(async (req, res) => {
  const cid = id(req.params.id);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[c]] = await conn.execute('SELECT id FROM clientes WHERE id = ? FOR UPDATE', [cid]);
    if (!c) throw new HttpError(404, 'Cliente não encontrado.');
    const [[{ n }]] = await conn.execute('SELECT COUNT(*) AS n FROM pedidos WHERE cliente_id = ?', [cid]);
    if (n > 0) {
      throw new HttpError(409, `Não é possível excluir: o cliente possui ${n} pedido(s). Clientes com histórico de compras devem ser mantidos.`);
    }
    await conn.execute('DELETE FROM enderecos WHERE cliente_id = ?', [cid]);
    await conn.execute('DELETE FROM clientes WHERE id = ?', [cid]);
    await conn.commit();
    res.status(204).end();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}));

// Endereços do cliente.
router.post('/:id/enderecos', ah(async (req, res) => {
  const cid = id(req.params.id);
  const e = validarEndereco(req.body);
  const [[c]] = await pool.execute('SELECT id FROM clientes WHERE id = ?', [cid]);
  if (!c) throw new HttpError(404, 'Cliente não encontrado.');
  const [r] = await pool.execute(
    'INSERT INTO enderecos (cliente_id, cidade, uf, logradouro) VALUES (?, ?, ?, ?)',
    [cid, e.cidade, e.uf, e.logradouro]);
  res.status(201).json({ id: r.insertId, ...e });
}));

router.put('/:id/enderecos/:eid', ah(async (req, res) => {
  const cid = id(req.params.id);
  const eid = id(req.params.eid, 'endereço');
  const e = validarEndereco(req.body);
  const [r] = await pool.execute(
    'UPDATE enderecos SET cidade = ?, uf = ?, logradouro = ? WHERE id = ? AND cliente_id = ?',
    [e.cidade, e.uf, e.logradouro, eid, cid]);
  if (!r.affectedRows) throw new HttpError(404, 'Endereço não encontrado.');
  res.json({ id: eid, ...e });
}));

router.delete('/:id/enderecos/:eid', ah(async (req, res) => {
  const cid = id(req.params.id);
  const eid = id(req.params.eid, 'endereço');
  const [r] = await pool.execute('DELETE FROM enderecos WHERE id = ? AND cliente_id = ?', [eid, cid]);
  if (!r.affectedRows) throw new HttpError(404, 'Endereço não encontrado.');
  res.status(204).end();
}));

module.exports = router;
