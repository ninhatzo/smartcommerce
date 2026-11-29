'use strict';
const router = require('express').Router();
const pool = require('../db');
const {
  ah, id, date, optDate, posInt, money, toCents, today, HttpError, PEDIDOS_FIN, SITUACOES,
} = require('../util');

// Listagem com filtros: período, cliente, vendedor e situação do pagamento.
router.get('/', ah(async (req, res) => {
  const where = [];
  const params = [];
  const q = req.query;
  if (q.de) { where.push('f.data_pedido >= ?'); params.push(date(q.de, 'Data inicial')); }
  if (q.ate) { where.push('f.data_pedido <= ?'); params.push(date(q.ate, 'Data final')); }
  if (q.cliente_id) { where.push('f.cliente_id = ?'); params.push(id(q.cliente_id, 'cliente')); }
  if (q.funcionario_id) { where.push('f.funcionario_id = ?'); params.push(id(q.funcionario_id, 'vendedor')); }
  if (q.situacao) {
    if (!SITUACOES.includes(q.situacao)) throw new HttpError(400, 'Situação de pagamento inválida.');
    where.push('f.situacao = ?'); params.push(q.situacao);
  }
  const [rows] = await pool.execute(`
    SELECT f.pedido_id, f.data_pedido, c.nome AS cliente, fu.nome AS vendedor,
           f.qtd_itens, f.total_pedido, f.pago, f.saldo, f.situacao
    FROM (${PEDIDOS_FIN}) f
    INNER JOIN clientes c ON c.id = f.cliente_id
    INNER JOIN funcionarios fu ON fu.id = f.funcionario_id
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY f.data_pedido DESC, f.pedido_id DESC
    LIMIT 500`, params);
  res.json(rows);
}));

// Detalhes: cabeçalho, itens, pagamentos e movimentações de estoque do pedido.
router.get('/:id', ah(async (req, res) => {
  const pid = id(req.params.id);
  const [[cab]] = await pool.execute(`
    SELECT f.pedido_id, f.data_pedido, f.cliente_id, c.nome AS cliente, f.funcionario_id,
           fu.nome AS vendedor, f.qtd_itens, f.total_pedido, f.pago, f.pendente, f.saldo, f.situacao
    FROM (${PEDIDOS_FIN}) f
    INNER JOIN clientes c ON c.id = f.cliente_id
    INNER JOIN funcionarios fu ON fu.id = f.funcionario_id
    WHERE f.pedido_id = ?`, [pid]);
  if (!cab) throw new HttpError(404, 'Pedido não encontrado.');
  const [itens] = await pool.execute(`
    SELECT i.id, i.produto_id, pr.nome AS produto, ca.nome AS categoria, i.quantidade,
           i.valor_unitario, i.custo_unitario,
           i.quantidade * i.valor_unitario AS total_item,
           i.quantidade * (i.valor_unitario - i.custo_unitario) AS lucro_item
    FROM itens_pedido i
    INNER JOIN produtos pr ON pr.id = i.produto_id
    INNER JOIN categorias ca ON ca.id = pr.categoria_id
    WHERE i.pedido_id = ? ORDER BY i.id`, [pid]);
  const [pagamentos] = await pool.execute(
    'SELECT id, valor, status, data_pagamento FROM pagamentos WHERE pedido_id = ? ORDER BY id', [pid]);
  const [movimentacoes] = await pool.execute(`
    SELECT m.id, m.data_movimentacao, m.tipo, m.quantidade, pr.nome AS produto
    FROM movimentacoes_estoque m INNER JOIN produtos pr ON pr.id = m.produto_id
    WHERE m.pedido_id = ? ORDER BY m.id`, [pid]);
  res.json({ ...cab, itens, pagamentos, movimentacoes });
}));

// Criação do pedido. TRANSAÇÃO ÚNICA: pedido + itens + pagamentos + saídas de
// estoque + baixa do saldo. Qualquer falha desfaz tudo (rollback).
// Preço e custo são lidos do banco (o cliente HTTP não os informa) e gravados
// no item como valor histórico.
router.post('/', ah(async (req, res) => {
  const b = req.body;
  const clienteId = id(b.cliente_id, 'cliente');
  const funcionarioId = id(b.funcionario_id, 'vendedor');
  const dataPedido = b.data_pedido ? date(b.data_pedido, 'Data do pedido') : today();

  if (!Array.isArray(b.itens) || b.itens.length === 0) throw new HttpError(400, 'Inclua ao menos um produto no pedido.');
  // O mesmo produto repetido é somado (UNIQUE pedido_id+produto_id no banco).
  const porProduto = new Map();
  for (const it of b.itens) {
    const pid = id(it.produto_id, 'produto');
    porProduto.set(pid, (porProduto.get(pid) || 0) + posInt(it.quantidade, 'Quantidade', 1));
  }
  const pagamentosIn = Array.isArray(b.pagamentos) ? b.pagamentos.map((p) => {
    const status = p.status === 'PAGO' ? 'PAGO' : p.status === 'PENDENTE' ? 'PENDENTE' : null;
    if (!status) throw new HttpError(400, 'Status do pagamento deve ser PAGO ou PENDENTE.');
    const valor = money(p.valor, 'Valor do pagamento');
    if (valor <= 0) throw new HttpError(400, 'Valor do pagamento deve ser maior que zero.');
    return { status, valor, data: status === 'PAGO' ? (optDate(p.data_pagamento, 'Data do pagamento') || dataPedido) : null };
  }) : [];

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[cli]] = await conn.execute('SELECT id FROM clientes WHERE id = ?', [clienteId]);
    if (!cli) throw new HttpError(422, 'Cliente inexistente.');
    const [[fun]] = await conn.execute('SELECT id FROM funcionarios WHERE id = ?', [funcionarioId]);
    if (!fun) throw new HttpError(422, 'Vendedor inexistente.');

    // Trava as linhas de produto/estoque em ordem crescente de id (evita deadlock).
    const ids = [...porProduto.keys()].sort((a, c) => a - c);
    const [prods] = await conn.query(
      `SELECT p.id, p.nome, p.preco, p.custo, e.quantidade AS estoque
       FROM produtos p INNER JOIN estoque e ON e.produto_id = p.id
       WHERE p.id IN (?) ORDER BY p.id FOR UPDATE`, [ids]);
    if (prods.length !== ids.length) throw new HttpError(422, 'Algum produto informado não existe ou não tem estoque cadastrado.');

    let totalCents = 0;
    for (const p of prods) {
      const qtd = porProduto.get(p.id);
      if (qtd > p.estoque) {
        throw new HttpError(422, `Estoque insuficiente para "${p.nome}": disponível ${p.estoque}, solicitado ${qtd}.`);
      }
      totalCents += toCents(p.preco) * qtd;
    }

    if (pagamentosIn.length) {
      const soma = pagamentosIn.reduce((s, p) => s + toCents(p.valor), 0);
      if (soma !== totalCents) {
        throw new HttpError(422, `A soma dos pagamentos (R$ ${(soma / 100).toFixed(2)}) deve ser igual ao total do pedido (R$ ${(totalCents / 100).toFixed(2)}).`);
      }
    }

    const [ped] = await conn.execute(
      'INSERT INTO pedidos (cliente_id, funcionario_id, data_pedido) VALUES (?, ?, ?)',
      [clienteId, funcionarioId, dataPedido]);
    const pedidoId = ped.insertId;

    for (const p of prods) {
      const qtd = porProduto.get(p.id);
      await conn.execute(
        `INSERT INTO itens_pedido (pedido_id, produto_id, quantidade, valor_unitario, custo_unitario)
         VALUES (?, ?, ?, ?, ?)`, [pedidoId, p.id, qtd, p.preco, p.custo]);
      await conn.execute(
        `INSERT INTO movimentacoes_estoque (produto_id, pedido_id, data_movimentacao, tipo, quantidade)
         VALUES (?, ?, ?, 'SAIDA', ?)`, [p.id, pedidoId, dataPedido, qtd]);
      await conn.execute('UPDATE estoque SET quantidade = quantidade - ? WHERE produto_id = ?', [qtd, p.id]);
    }

    for (const pg of pagamentosIn) {
      await conn.execute(
        'INSERT INTO pagamentos (pedido_id, data_pagamento, valor, status) VALUES (?, ?, ?, ?)',
        [pedidoId, pg.data, pg.valor, pg.status]);
    }

    await conn.commit();
    res.status(201).json({ id: pedidoId, total: totalCents / 100 });
  } catch (e) {
    await conn.rollback();
    if (e.code === 'ER_NO_REFERENCED_ROW_2') throw new HttpError(422, 'Cliente, vendedor ou produto inexistente.');
    if (e.code === 'ER_CHECK_CONSTRAINT_VIOLATED') throw new HttpError(422, 'Dados violam uma regra do banco (ex.: estoque negativo).');
    throw e;
  } finally {
    conn.release();
  }
}));

// Baixa de uma parcela pendente: PENDENTE -> PAGO com data.
router.patch('/:id/pagamentos/:pgid/pagar', ah(async (req, res) => {
  const pid = id(req.params.id);
  const pgid = id(req.params.pgid, 'pagamento');
  const data = req.body && req.body.data_pagamento ? date(req.body.data_pagamento, 'Data do pagamento') : today();
  const [r] = await pool.execute(
    `UPDATE pagamentos SET status = 'PAGO', data_pagamento = ?
     WHERE id = ? AND pedido_id = ? AND status = 'PENDENTE'`, [data, pgid, pid]);
  if (!r.affectedRows) throw new HttpError(409, 'Pagamento não encontrado ou já está pago.');
  res.json({ id: pgid, status: 'PAGO', data_pagamento: data });
}));

module.exports = router;
