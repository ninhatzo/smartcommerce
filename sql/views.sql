-- =====================================================================
-- SmartCommerce | views.sql | MySQL 8.0.16+
-- Seis views obrigatórias (seção 6). A aplicação web consome estas views.
-- Execute após schema.sql e seed.sql.
-- =====================================================================

USE smartcommerce;

-- ---------------------------------------------------------------------
-- 1. vw_relatorio_vendas
-- Granularidade: 1 linha por ITEM de pedido (base para filtros por período,
-- cliente, produto, categoria e vendedor). Não contém pagamentos nem
-- fornecedores, justamente para não multiplicar valores.
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_relatorio_vendas AS
SELECT p.id AS pedido_id,
       p.data_pedido,
       DATE_FORMAT(p.data_pedido, '%Y-%m') AS ano_mes,
       c.id AS cliente_id,
       c.nome AS cliente,
       f.id AS funcionario_id,
       f.nome AS vendedor,
       ca.id AS categoria_id,
       ca.nome AS categoria,
       pr.id AS produto_id,
       pr.nome AS produto,
       i.quantidade,
       i.valor_unitario,
       i.custo_unitario,
       i.quantidade * i.valor_unitario AS total_item,
       i.quantidade * (i.valor_unitario - i.custo_unitario) AS lucro_item
FROM itens_pedido i
INNER JOIN pedidos p ON p.id = i.pedido_id
INNER JOIN clientes c ON c.id = p.cliente_id
INNER JOIN funcionarios f ON f.id = p.funcionario_id
INNER JOIN produtos pr ON pr.id = i.produto_id
INNER JOIN categorias ca ON ca.id = pr.categoria_id;

-- ---------------------------------------------------------------------
-- 2. vw_clientes_inativos
-- Inativo = cliente sem compras na base (nenhum pedido).
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_clientes_inativos AS
SELECT c.id AS cliente_id, c.nome, c.email
FROM clientes c
LEFT JOIN pedidos p ON p.cliente_id = c.id
WHERE p.id IS NULL;

-- ---------------------------------------------------------------------
-- 3. vw_produtos_mais_vendidos
-- Produtos com ao menos uma venda, com posição por unidades (RANK) e
-- por faturamento. Consulte com ORDER BY posicao_unidades LIMIT N.
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_produtos_mais_vendidos AS
SELECT RANK() OVER (ORDER BY SUM(i.quantidade) DESC) AS posicao_unidades,
       pr.id AS produto_id,
       pr.nome AS produto,
       ca.nome AS categoria,
       SUM(i.quantidade) AS unidades_vendidas,
       SUM(i.quantidade * i.valor_unitario) AS faturamento,
       SUM(i.quantidade * (i.valor_unitario - i.custo_unitario)) AS lucro_bruto
FROM produtos pr
INNER JOIN categorias ca ON ca.id = pr.categoria_id
INNER JOIN itens_pedido i ON i.produto_id = pr.id
GROUP BY pr.id, pr.nome, ca.nome;

-- ---------------------------------------------------------------------
-- 4. vw_estoque_critico
-- Estoque crítico = quantidade <= estoque_minimo (regra do enunciado).
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_estoque_critico AS
SELECT pr.id AS produto_id,
       pr.nome AS produto,
       ca.nome AS categoria,
       e.quantidade,
       e.estoque_minimo,
       e.estoque_minimo - e.quantidade AS falta_para_minimo
FROM estoque e
INNER JOIN produtos pr ON pr.id = e.produto_id
INNER JOIN categorias ca ON ca.id = pr.categoria_id
WHERE e.quantidade <= e.estoque_minimo;

-- ---------------------------------------------------------------------
-- 5. vw_pagamentos_pendentes
-- Registros de pagamento com status PENDENTE (parcelas a receber), com
-- cliente e pedido. Pedidos sem nenhum pagamento registrado NÃO aparecem
-- aqui (não há linha em pagamentos); o saldo devedor completo está na
-- consulta 49 e no KPI "saldo devedor" do dashboard.
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_pagamentos_pendentes AS
SELECT pg.id AS pagamento_id,
       pg.pedido_id,
       p.data_pedido,
       c.id AS cliente_id,
       c.nome AS cliente,
       pg.valor AS valor_pendente
FROM pagamentos pg
INNER JOIN pedidos p ON p.id = pg.pedido_id
INNER JOIN clientes c ON c.id = p.cliente_id
WHERE pg.status = 'PENDENTE';

-- ---------------------------------------------------------------------
-- 6. vw_desempenho_vendedores
-- Todos os vendedores (inclusive sem vendas), com pedidos, clientes
-- atendidos, unidades, faturamento, lucro, ticket médio e posição.
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_desempenho_vendedores AS
SELECT RANK() OVER (ORDER BY COALESCE(SUM(i.quantidade * i.valor_unitario), 0) DESC) AS posicao,
       f.id AS funcionario_id,
       f.nome AS vendedor,
       COUNT(DISTINCT p.id) AS pedidos,
       COUNT(DISTINCT p.cliente_id) AS clientes_atendidos,
       COALESCE(SUM(i.quantidade), 0) AS unidades,
       COALESCE(SUM(i.quantidade * i.valor_unitario), 0) AS faturamento,
       COALESCE(SUM(i.quantidade * (i.valor_unitario - i.custo_unitario)), 0) AS lucro_bruto,
       ROUND(COALESCE(SUM(i.quantidade * i.valor_unitario), 0)
             / NULLIF(COUNT(DISTINCT p.id), 0), 2) AS ticket_medio
FROM funcionarios f
LEFT JOIN pedidos p ON p.funcionario_id = f.id
LEFT JOIN itens_pedido i ON i.pedido_id = p.id
GROUP BY f.id, f.nome;
