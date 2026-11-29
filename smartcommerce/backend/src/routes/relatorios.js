'use strict';
const router = require('express').Router();
const pool = require('../db');
const { ah, optId, optDate, HttpError, PEDIDOS_FIN, SITUACOES } = require('../util');

// Central de relatórios: 14 relatórios SQL, cada um declarando quais filtros aceita.
// Filtros possíveis: de, ate (período), cliente_id, produto_id, categoria_id,
// fornecedor_id, funcionario_id (vendedor) e situacao (pagamento do pedido).

const TODOS = ['de', 'ate', 'cliente_id', 'produto_id', 'categoria_id', 'fornecedor_id', 'funcionario_id', 'situacao'];

function parseFiltros(q) {
  const f = {
    de: optDate(q.de, 'Data inicial'),
    ate: optDate(q.ate, 'Data final'),
    cliente_id: optId(q.cliente_id, 'cliente'),
    produto_id: optId(q.produto_id, 'produto'),
    categoria_id: optId(q.categoria_id, 'categoria'),
    fornecedor_id: optId(q.fornecedor_id, 'fornecedor'),
    funcionario_id: optId(q.funcionario_id, 'vendedor'),
    situacao: q.situacao || null,
  };
  if (f.situacao && !SITUACOES.includes(f.situacao)) throw new HttpError(400, 'Situação de pagamento inválida.');
  return f;
}

// Condições sobre vw_relatorio_vendas (alias v). Fornecedor e situação usam
// subconsultas IN, que filtram sem multiplicar linhas (nada de JOIN 1:N extra).
function condVendas(f, permitidos) {
  const c = [];
  const p = [];
  const use = (k) => permitidos.includes(k) && f[k] !== null && f[k] !== undefined;
  if (use('de')) { c.push('v.data_pedido >= ?'); p.push(f.de); }
  if (use('ate')) { c.push('v.data_pedido <= ?'); p.push(f.ate); }
  if (use('cliente_id')) { c.push('v.cliente_id = ?'); p.push(f.cliente_id); }
  if (use('produto_id')) { c.push('v.produto_id = ?'); p.push(f.produto_id); }
  if (use('categoria_id')) { c.push('v.categoria_id = ?'); p.push(f.categoria_id); }
  if (use('funcionario_id')) { c.push('v.funcionario_id = ?'); p.push(f.funcionario_id); }
  if (use('fornecedor_id')) {
    c.push('v.produto_id IN (SELECT pf.produto_id FROM produto_fornecedor pf WHERE pf.fornecedor_id = ?)');
    p.push(f.fornecedor_id);
  }
  if (use('situacao')) {
    c.push(`v.pedido_id IN (SELECT s.pedido_id FROM (${PEDIDOS_FIN}) s WHERE s.situacao = ?)`);
    p.push(f.situacao);
  }
  return { where: c.length ? 'WHERE ' + c.join(' AND ') : '', params: p };
}

// Condições sobre PEDIDOS_FIN (alias pf). Produto/categoria/fornecedor viram EXISTS
// nos itens do pedido.
function condPedidos(f, permitidos) {
  const c = [];
  const p = [];
  const use = (k) => permitidos.includes(k) && f[k] !== null && f[k] !== undefined;
  if (use('de')) { c.push('pf.data_pedido >= ?'); p.push(f.de); }
  if (use('ate')) { c.push('pf.data_pedido <= ?'); p.push(f.ate); }
  if (use('cliente_id')) { c.push('pf.cliente_id = ?'); p.push(f.cliente_id); }
  if (use('funcionario_id')) { c.push('pf.funcionario_id = ?'); p.push(f.funcionario_id); }
  if (use('situacao')) { c.push('pf.situacao = ?'); p.push(f.situacao); }
  if (use('produto_id')) {
    c.push('EXISTS (SELECT 1 FROM itens_pedido i WHERE i.pedido_id = pf.pedido_id AND i.produto_id = ?)');
    p.push(f.produto_id);
  }
  if (use('categoria_id')) {
    c.push(`EXISTS (SELECT 1 FROM itens_pedido i INNER JOIN produtos pr ON pr.id = i.produto_id
                    WHERE i.pedido_id = pf.pedido_id AND pr.categoria_id = ?)`);
    p.push(f.categoria_id);
  }
  if (use('fornecedor_id')) {
    c.push(`EXISTS (SELECT 1 FROM itens_pedido i INNER JOIN produto_fornecedor x ON x.produto_id = i.produto_id
                    WHERE i.pedido_id = pf.pedido_id AND x.fornecedor_id = ?)`);
    p.push(f.fornecedor_id);
  }
  return { where: c.length ? 'WHERE ' + c.join(' AND ') : '', params: p };
}

const RELATORIOS = [
  {
    id: 'vendas-detalhadas',
    titulo: 'Vendas detalhadas (por item)',
    descricao: 'Uma linha por item vendido, a partir de vw_relatorio_vendas (máx. 1000 linhas).',
    filtros: TODOS,
    build(f) {
      const w = condVendas(f, this.filtros);
      return {
        sql: `SELECT v.pedido_id, v.data_pedido, v.cliente, v.vendedor, v.categoria, v.produto,
                     v.quantidade, v.valor_unitario, v.total_item, v.lucro_item
              FROM vw_relatorio_vendas v ${w.where}
              ORDER BY v.data_pedido, v.pedido_id, v.produto_id LIMIT 1000`,
        params: w.params,
      };
    },
  },
  {
    id: 'faturamento-mensal',
    titulo: 'Faturamento mensal',
    descricao: 'Pedidos, unidades, faturamento, lucro bruto e ticket médio por mês.',
    filtros: TODOS,
    build(f) {
      const w = condVendas(f, this.filtros);
      return {
        sql: `SELECT v.ano_mes AS mes, COUNT(DISTINCT v.pedido_id) AS pedidos, SUM(v.quantidade) AS unidades,
                     SUM(v.total_item) AS faturamento, SUM(v.lucro_item) AS lucro_bruto,
                     ROUND(SUM(v.total_item) / COUNT(DISTINCT v.pedido_id), 2) AS ticket_medio
              FROM vw_relatorio_vendas v ${w.where}
              GROUP BY v.ano_mes ORDER BY v.ano_mes`,
        params: w.params,
      };
    },
  },
  {
    id: 'faturamento-por-categoria',
    titulo: 'Faturamento por categoria',
    descricao: 'Faturamento, lucro bruto e participação de cada categoria no total filtrado.',
    filtros: TODOS,
    build(f) {
      const w = condVendas(f, this.filtros);
      return {
        sql: `SELECT v.categoria, SUM(v.quantidade) AS unidades, SUM(v.total_item) AS faturamento,
                     SUM(v.lucro_item) AS lucro_bruto,
                     ROUND(100 * SUM(v.total_item) / SUM(SUM(v.total_item)) OVER (), 2) AS participacao_pct
              FROM vw_relatorio_vendas v ${w.where}
              GROUP BY v.categoria_id, v.categoria ORDER BY faturamento DESC`,
        params: w.params,
      };
    },
  },
  {
    id: 'faturamento-por-vendedor',
    titulo: 'Faturamento por vendedor',
    descricao: 'Pedidos, clientes atendidos, faturamento e lucro de cada vendedor.',
    filtros: TODOS,
    build(f) {
      const w = condVendas(f, this.filtros);
      return {
        sql: `SELECT v.vendedor, COUNT(DISTINCT v.pedido_id) AS pedidos, COUNT(DISTINCT v.cliente_id) AS clientes,
                     SUM(v.total_item) AS faturamento, SUM(v.lucro_item) AS lucro_bruto
              FROM vw_relatorio_vendas v ${w.where}
              GROUP BY v.funcionario_id, v.vendedor ORDER BY faturamento DESC`,
        params: w.params,
      };
    },
  },
  {
    id: 'produtos-mais-vendidos',
    titulo: 'Produtos mais vendidos',
    descricao: 'Os 20 produtos com mais unidades vendidas no recorte filtrado.',
    filtros: TODOS,
    build(f) {
      const w = condVendas(f, this.filtros);
      return {
        sql: `SELECT v.produto, v.categoria, SUM(v.quantidade) AS unidades, SUM(v.total_item) AS faturamento,
                     SUM(v.lucro_item) AS lucro_bruto
              FROM vw_relatorio_vendas v ${w.where}
              GROUP BY v.produto_id, v.produto, v.categoria
              ORDER BY unidades DESC, v.produto_id LIMIT 20`,
        params: w.params,
      };
    },
  },
  {
    id: 'clientes-que-mais-compraram',
    titulo: 'Clientes que mais compraram',
    descricao: 'Os 20 clientes com maior valor de compras no recorte filtrado.',
    filtros: TODOS,
    build(f) {
      const w = condVendas(f, this.filtros);
      return {
        sql: `SELECT v.cliente, COUNT(DISTINCT v.pedido_id) AS pedidos, SUM(v.quantidade) AS unidades,
                     SUM(v.total_item) AS valor_compras
              FROM vw_relatorio_vendas v ${w.where}
              GROUP BY v.cliente_id, v.cliente
              ORDER BY valor_compras DESC, v.cliente_id LIMIT 20`,
        params: w.params,
      };
    },
  },
  {
    id: 'margem-por-produto',
    titulo: 'Margem de lucro por produto',
    descricao: 'Margem % calculada com o custo histórico gravado em cada item vendido.',
    filtros: TODOS,
    build(f) {
      const w = condVendas(f, this.filtros);
      return {
        sql: `SELECT v.produto, v.categoria, SUM(v.total_item) AS receita, SUM(v.lucro_item) AS lucro_bruto,
                     ROUND(100 * SUM(v.lucro_item) / SUM(v.total_item), 2) AS margem_pct
              FROM vw_relatorio_vendas v ${w.where}
              GROUP BY v.produto_id, v.produto, v.categoria
              ORDER BY margem_pct DESC, lucro_bruto DESC`,
        params: w.params,
      };
    },
  },
  {
    id: 'pedidos-situacao-pagamento',
    titulo: 'Pedidos e situação do pagamento',
    descricao: 'Total, valor pago, saldo e situação (QUITADO, PARCIAL, PENDENTE, SEM_PAGAMENTO) de cada pedido.',
    filtros: TODOS,
    build(f) {
      const w = condPedidos(f, this.filtros);
      return {
        sql: `SELECT pf.pedido_id, pf.data_pedido, c.nome AS cliente, fu.nome AS vendedor,
                     pf.total_pedido, pf.pago, pf.saldo, pf.situacao
              FROM (${PEDIDOS_FIN}) pf
              INNER JOIN clientes c ON c.id = pf.cliente_id
              INNER JOIN funcionarios fu ON fu.id = pf.funcionario_id
              ${w.where}
              ORDER BY pf.data_pedido, pf.pedido_id`,
        params: w.params,
      };
    },
  },
  {
    id: 'saldo-devedor-por-cliente',
    titulo: 'Saldo devedor por cliente',
    descricao: 'Valor dos pedidos menos pagamentos PAGO. Pedidos sem pagamento registrado contam como dívida integral.',
    filtros: ['de', 'ate', 'cliente_id', 'funcionario_id'],
    build(f) {
      const w = condPedidos(f, this.filtros);
      return {
        sql: `SELECT c.nome AS cliente, COUNT(*) AS pedidos_em_aberto, SUM(pf.total_pedido) AS total_pedidos,
                     SUM(pf.pago) AS total_pago, SUM(pf.saldo) AS saldo_devedor
              FROM (${PEDIDOS_FIN}) pf
              INNER JOIN clientes c ON c.id = pf.cliente_id
              ${w.where ? w.where + ' AND pf.saldo > 0' : 'WHERE pf.saldo > 0'}
              GROUP BY c.id, c.nome
              ORDER BY saldo_devedor DESC`,
        params: w.params,
      };
    },
  },
  {
    id: 'pagamentos-pendentes',
    titulo: 'Pagamentos pendentes (parcelas)',
    descricao: 'Parcelas com status PENDENTE, a partir de vw_pagamentos_pendentes.',
    filtros: ['de', 'ate', 'cliente_id', 'funcionario_id'],
    build(f) {
      const c = [];
      const p = [];
      if (f.de) { c.push('pp.data_pedido >= ?'); p.push(f.de); }
      if (f.ate) { c.push('pp.data_pedido <= ?'); p.push(f.ate); }
      if (f.cliente_id) { c.push('pp.cliente_id = ?'); p.push(f.cliente_id); }
      if (f.funcionario_id) { c.push('ped.funcionario_id = ?'); p.push(f.funcionario_id); }
      return {
        sql: `SELECT pp.pagamento_id, pp.pedido_id, pp.data_pedido, pp.cliente, fu.nome AS vendedor, pp.valor_pendente
              FROM vw_pagamentos_pendentes pp
              INNER JOIN pedidos ped ON ped.id = pp.pedido_id
              INNER JOIN funcionarios fu ON fu.id = ped.funcionario_id
              ${c.length ? 'WHERE ' + c.join(' AND ') : ''}
              ORDER BY pp.data_pedido, pp.pagamento_id`,
        params: p,
      };
    },
  },
  {
    id: 'estoque-critico',
    titulo: 'Estoque crítico',
    descricao: 'Produtos com quantidade menor ou igual ao estoque mínimo (vw_estoque_critico).',
    filtros: ['produto_id', 'categoria_id', 'fornecedor_id'],
    build(f) {
      const c = [];
      const p = [];
      if (f.produto_id) { c.push('v.produto_id = ?'); p.push(f.produto_id); }
      if (f.categoria_id) { c.push('pr.categoria_id = ?'); p.push(f.categoria_id); }
      if (f.fornecedor_id) {
        c.push('v.produto_id IN (SELECT pf.produto_id FROM produto_fornecedor pf WHERE pf.fornecedor_id = ?)');
        p.push(f.fornecedor_id);
      }
      return {
        sql: `SELECT v.produto_id, v.produto, v.categoria, v.quantidade, v.estoque_minimo, v.falta_para_minimo
              FROM vw_estoque_critico v
              INNER JOIN produtos pr ON pr.id = v.produto_id
              ${c.length ? 'WHERE ' + c.join(' AND ') : ''}
              ORDER BY v.quantidade, v.produto_id`,
        params: p,
      };
    },
  },
  {
    id: 'vendas-por-fornecedor',
    titulo: 'Vendas por fornecedor',
    descricao: 'Unidades e faturamento atribuídos a cada fornecedor. Produto com 2 fornecedores conta para ambos (não some as linhas).',
    filtros: TODOS,
    build(f) {
      // Vendas agregadas por produto (filtros de venda), depois ligadas aos fornecedores.
      const w = condVendas(f, TODOS.filter((k) => k !== 'fornecedor_id'));
      const params = [...w.params];
      let externo = '';
      if (f.fornecedor_id) { externo = 'WHERE fo.id = ?'; params.push(f.fornecedor_id); }
      return {
        sql: `SELECT fo.nome AS fornecedor, COUNT(DISTINCT x.produto_id) AS produtos_vendidos,
                     SUM(x.unidades) AS unidades, SUM(x.faturamento) AS faturamento
              FROM (SELECT v.produto_id, SUM(v.quantidade) AS unidades, SUM(v.total_item) AS faturamento
                    FROM vw_relatorio_vendas v ${w.where}
                    GROUP BY v.produto_id) x
              INNER JOIN produto_fornecedor pf ON pf.produto_id = x.produto_id
              INNER JOIN fornecedores fo ON fo.id = pf.fornecedor_id
              ${externo}
              GROUP BY fo.id, fo.nome ORDER BY faturamento DESC`,
        params,
      };
    },
  },
  {
    id: 'clientes-inativos',
    titulo: 'Clientes inativos',
    descricao: 'Clientes sem nenhuma compra (vw_clientes_inativos).',
    filtros: [],
    build() {
      return { sql: 'SELECT cliente_id, nome, email FROM vw_clientes_inativos ORDER BY cliente_id', params: [] };
    },
  },
  {
    id: 'produtos-nunca-vendidos',
    titulo: 'Produtos nunca vendidos',
    descricao: 'Produtos sem nenhum item de pedido (NOT EXISTS), com estoque atual.',
    filtros: ['categoria_id', 'fornecedor_id'],
    build(f) {
      const c = ['NOT EXISTS (SELECT 1 FROM itens_pedido i WHERE i.produto_id = pr.id)'];
      const p = [];
      if (f.categoria_id) { c.push('pr.categoria_id = ?'); p.push(f.categoria_id); }
      if (f.fornecedor_id) {
        c.push('pr.id IN (SELECT pf.produto_id FROM produto_fornecedor pf WHERE pf.fornecedor_id = ?)');
        p.push(f.fornecedor_id);
      }
      return {
        sql: `SELECT pr.id AS produto_id, pr.nome AS produto, ca.nome AS categoria, pr.preco, e.quantidade AS estoque
              FROM produtos pr
              INNER JOIN categorias ca ON ca.id = pr.categoria_id
              LEFT JOIN estoque e ON e.produto_id = pr.id
              WHERE ${c.join(' AND ')}
              ORDER BY pr.id`,
        params: p,
      };
    },
  },
];

router.get('/', (req, res) => {
  res.json(RELATORIOS.map(({ id, titulo, descricao, filtros }) => ({ id, titulo, descricao, filtros })));
});

router.get('/:rid', ah(async (req, res) => {
  const rel = RELATORIOS.find((r) => r.id === req.params.rid);
  if (!rel) throw new HttpError(404, 'Relatório não encontrado.');
  const f = parseFiltros(req.query);
  const { sql, params } = rel.build(f);
  const [rows] = await pool.execute(sql, params);
  res.json({ id: rel.id, titulo: rel.titulo, descricao: rel.descricao, filtros: rel.filtros, rows });
}));

module.exports = router;
