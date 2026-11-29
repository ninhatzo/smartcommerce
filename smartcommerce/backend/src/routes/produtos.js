'use strict';
const router = require('express').Router();
const pool = require('../db');
const { ah, id, text, money, posInt, HttpError, today } = require('../util');

function validarProduto(b) {
  const fornecedores = Array.isArray(b.fornecedor_ids) ? [...new Set(b.fornecedor_ids.map((f) => id(f, 'fornecedor')))] : [];
  return {
    nome: text(b.nome, 'Nome', 100),
    categoria_id: id(b.categoria_id, 'categoria'),
    preco: money(b.preco, 'Preço'),
    custo: money(b.custo, 'Custo'),
    estoque_minimo: posInt(b.estoque_minimo ?? 10, 'Estoque mínimo', 0),
    fornecedores,
  };
}

function tratarFk(e) {
  if (e.code === 'ER_NO_REFERENCED_ROW_2') throw new HttpError(422, 'Categoria ou fornecedor inexistente.');
  if (e.code === 'ER_CHECK_CONSTRAINT_VIOLATED') throw new HttpError(422, 'Valores violam as regras do banco (preço/custo não podem ser negativos).');
  throw e;
}

// Listagem com categoria, estoque, fornecedores e unidades vendidas.
// Fornecedores e vendas são agregados por produto ANTES do JOIN (sem fan-out).
router.get('/', ah(async (req, res) => {
  const where = [];
  const params = [];
  if (req.query.busca) { where.push('p.nome LIKE ?'); params.push(`%${String(req.query.busca).trim()}%`); }
  if (req.query.categoria_id) { where.push('p.categoria_id = ?'); params.push(id(req.query.categoria_id, 'categoria')); }
  const [rows] = await pool.execute(`
    SELECT p.id, p.nome, p.preco, p.custo, p.categoria_id, c.nome AS categoria,
           e.quantidade AS estoque, e.estoque_minimo,
           (e.quantidade <= e.estoque_minimo) AS estoque_critico,
           COALESCE(f.fornecedores, '') AS fornecedores,
           COALESCE(v.unidades, 0) AS unidades_vendidas
    FROM produtos p
    INNER JOIN categorias c ON c.id = p.categoria_id
    LEFT JOIN estoque e ON e.produto_id = p.id
    LEFT JOIN (SELECT pf.produto_id, GROUP_CONCAT(fo.nome ORDER BY fo.nome SEPARATOR ', ') AS fornecedores
               FROM produto_fornecedor pf INNER JOIN fornecedores fo ON fo.id = pf.fornecedor_id
               GROUP BY pf.produto_id) f ON f.produto_id = p.id
    LEFT JOIN (SELECT produto_id, SUM(quantidade) AS unidades FROM itens_pedido GROUP BY produto_id) v
           ON v.produto_id = p.id
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY p.id`, params);
  res.json(rows.map((r) => ({ ...r, estoque_critico: !!r.estoque_critico })));
}));

// Detalhe: dados, fornecedores, estoque e histórico de vendas.
router.get('/:id', ah(async (req, res) => {
  const pid = id(req.params.id);
  const [[p]] = await pool.execute(`
    SELECT p.id, p.nome, p.preco, p.custo, p.categoria_id, c.nome AS categoria,
           e.quantidade AS estoque, e.estoque_minimo
    FROM produtos p
    INNER JOIN categorias c ON c.id = p.categoria_id
    LEFT JOIN estoque e ON e.produto_id = p.id
    WHERE p.id = ?`, [pid]);
  if (!p) throw new HttpError(404, 'Produto não encontrado.');
  const [fornecedores] = await pool.execute(`
    SELECT fo.id, fo.nome FROM produto_fornecedor pf
    INNER JOIN fornecedores fo ON fo.id = pf.fornecedor_id
    WHERE pf.produto_id = ? ORDER BY fo.nome`, [pid]);
  const [vendas] = await pool.execute(`
    SELECT i.pedido_id, ped.data_pedido, cl.nome AS cliente, fu.nome AS vendedor,
           i.quantidade, i.valor_unitario, i.quantidade * i.valor_unitario AS total_item
    FROM itens_pedido i
    INNER JOIN pedidos ped ON ped.id = i.pedido_id
    INNER JOIN clientes cl ON cl.id = ped.cliente_id
    INNER JOIN funcionarios fu ON fu.id = ped.funcionario_id
    WHERE i.produto_id = ?
    ORDER BY ped.data_pedido DESC, i.pedido_id DESC`, [pid]);
  res.json({
    ...p,
    fornecedores,
    fornecedor_ids: fornecedores.map((f) => f.id),
    vendas,
    unidades_vendidas: vendas.reduce((s, v) => s + v.quantidade, 0),
    faturamento: vendas.reduce((s, v) => s + v.total_item, 0),
  });
}));

// Cadastro: produto + fornecedores + estoque (+ entrada inicial) numa transação.
router.post('/', ah(async (req, res) => {
  const p = validarProduto(req.body);
  const inicial = posInt(req.body.estoque_inicial ?? 0, 'Estoque inicial', 0);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [r] = await conn.execute(
      'INSERT INTO produtos (categoria_id, nome, preco, custo) VALUES (?, ?, ?, ?)',
      [p.categoria_id, p.nome, p.preco, p.custo]);
    for (const fid of p.fornecedores) {
      await conn.execute('INSERT INTO produto_fornecedor (produto_id, fornecedor_id) VALUES (?, ?)', [r.insertId, fid]);
    }
    await conn.execute(
      'INSERT INTO estoque (produto_id, quantidade, estoque_minimo) VALUES (?, ?, ?)',
      [r.insertId, inicial, p.estoque_minimo]);
    if (inicial > 0) {
      await conn.execute(
        `INSERT INTO movimentacoes_estoque (produto_id, pedido_id, data_movimentacao, tipo, quantidade)
         VALUES (?, NULL, ?, 'ENTRADA', ?)`, [r.insertId, today(), inicial]);
    }
    await conn.commit();
    res.status(201).json({ id: r.insertId });
  } catch (e) {
    await conn.rollback();
    tratarFk(e);
  } finally {
    conn.release();
  }
}));

// Edição: dados, lista de fornecedores (substituída) e estoque mínimo.
// O saldo do estoque NÃO é editado aqui: só muda por movimentação (entrada/venda).
router.put('/:id', ah(async (req, res) => {
  const pid = id(req.params.id);
  const p = validarProduto(req.body);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [r] = await conn.execute(
      'UPDATE produtos SET categoria_id = ?, nome = ?, preco = ?, custo = ? WHERE id = ?',
      [p.categoria_id, p.nome, p.preco, p.custo, pid]);
    if (!r.affectedRows) {
      const [[ex]] = await conn.execute('SELECT id FROM produtos WHERE id = ?', [pid]);
      if (!ex) throw new HttpError(404, 'Produto não encontrado.');
    }
    await conn.execute('DELETE FROM produto_fornecedor WHERE produto_id = ?', [pid]);
    for (const fid of p.fornecedores) {
      await conn.execute('INSERT INTO produto_fornecedor (produto_id, fornecedor_id) VALUES (?, ?)', [pid, fid]);
    }
    await conn.execute('UPDATE estoque SET estoque_minimo = ? WHERE produto_id = ?', [p.estoque_minimo, pid]);
    await conn.commit();
    res.json({ id: pid });
  } catch (e) {
    await conn.rollback();
    tratarFk(e);
  } finally {
    conn.release();
  }
}));

// Entrada de estoque (reposição): movimentação + saldo na mesma transação.
router.post('/:id/entrada', ah(async (req, res) => {
  const pid = id(req.params.id);
  const qtd = posInt(req.body.quantidade, 'Quantidade', 1);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[e]] = await conn.execute('SELECT quantidade FROM estoque WHERE produto_id = ? FOR UPDATE', [pid]);
    if (!e) throw new HttpError(404, 'Produto/estoque não encontrado.');
    await conn.execute(
      `INSERT INTO movimentacoes_estoque (produto_id, pedido_id, data_movimentacao, tipo, quantidade)
       VALUES (?, NULL, ?, 'ENTRADA', ?)`, [pid, today(), qtd]);
    await conn.execute('UPDATE estoque SET quantidade = quantidade + ? WHERE produto_id = ?', [qtd, pid]);
    await conn.commit();
    res.json({ produto_id: pid, estoque: e.quantidade + qtd });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}));

// Exclusão: só se o produto nunca foi vendido. Remove estoque, vínculos e
// entradas de estoque do próprio produto na mesma transação.
router.delete('/:id', ah(async (req, res) => {
  const pid = id(req.params.id);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[p]] = await conn.execute('SELECT id FROM produtos WHERE id = ? FOR UPDATE', [pid]);
    if (!p) throw new HttpError(404, 'Produto não encontrado.');
    const [[{ n }]] = await conn.execute('SELECT COUNT(*) AS n FROM itens_pedido WHERE produto_id = ?', [pid]);
    if (n > 0) throw new HttpError(409, `Não é possível excluir: o produto consta em ${n} item(ns) de pedido.`);
    await conn.execute('DELETE FROM movimentacoes_estoque WHERE produto_id = ? AND pedido_id IS NULL', [pid]);
    await conn.execute('DELETE FROM estoque WHERE produto_id = ?', [pid]);
    await conn.execute('DELETE FROM produto_fornecedor WHERE produto_id = ?', [pid]);
    await conn.execute('DELETE FROM produtos WHERE id = ?', [pid]);
    await conn.commit();
    res.status(204).end();
  } catch (e) {
    await conn.rollback();
    if (e.code === 'ER_ROW_IS_REFERENCED_2') throw new HttpError(409, 'Produto referenciado por outros registros e não pode ser excluído.');
    throw e;
  } finally {
    conn.release();
  }
}));

module.exports = router;
