'use strict';
const router = require('express').Router();
const pool = require('../db');
const { ah, PEDIDOS_FIN } = require('../util');

// KPIs e séries dos gráficos. Tudo vem das views e de agregações SQL.
router.get('/', ah(async (req, res) => {
  const [[k]] = await pool.query(`
    SELECT
      (SELECT COUNT(*) FROM clientes) AS clientes,
      (SELECT COUNT(*) FROM produtos) AS produtos,
      (SELECT COUNT(*) FROM pedidos) AS pedidos,
      (SELECT COUNT(DISTINCT pedido_id) FROM vw_relatorio_vendas) AS pedidos_com_venda,
      (SELECT COALESCE(SUM(total_item), 0) FROM vw_relatorio_vendas) AS faturamento,
      (SELECT COALESCE(SUM(lucro_item), 0) FROM vw_relatorio_vendas) AS lucro_bruto,
      (SELECT COALESCE(SUM(valor_pendente), 0) FROM vw_pagamentos_pendentes) AS pagamentos_pendentes_valor,
      (SELECT COUNT(*) FROM vw_pagamentos_pendentes) AS pagamentos_pendentes_qtd,
      (SELECT COALESCE(SUM(saldo), 0) FROM (${PEDIDOS_FIN}) x) AS saldo_devedor,
      (SELECT COUNT(*) FROM vw_estoque_critico) AS estoque_critico,
      (SELECT COUNT(*) FROM vw_clientes_inativos) AS clientes_inativos`);

  k.ticket_medio = k.pedidos_com_venda ? Math.round((k.faturamento / k.pedidos_com_venda) * 100) / 100 : 0;

  const [mensal] = await pool.query(`
    SELECT ano_mes, SUM(total_item) AS faturamento, COUNT(DISTINCT pedido_id) AS pedidos
    FROM vw_relatorio_vendas GROUP BY ano_mes ORDER BY ano_mes`);

  const [topProdutos] = await pool.query(`
    SELECT produto, unidades_vendidas
    FROM vw_produtos_mais_vendidos
    ORDER BY posicao_unidades, produto_id LIMIT 10`);

  const [categorias] = await pool.query(`
    SELECT categoria, SUM(total_item) AS faturamento
    FROM vw_relatorio_vendas GROUP BY categoria_id, categoria ORDER BY faturamento DESC`);

  const [vendedores] = await pool.query(`
    SELECT posicao, vendedor, faturamento, pedidos
    FROM vw_desempenho_vendedores ORDER BY posicao, funcionario_id`);

  res.json({ kpis: k, mensal, topProdutos, categorias, vendedores });
}));

module.exports = router;
