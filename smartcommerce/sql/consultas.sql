-- =====================================================================
-- SmartCommerce | consultas.sql | MySQL 8.0.16+
-- 60 consultas numeradas e comentadas (seção 5 da atividade).
--
-- Regras de negócio adotadas (seção 4 do enunciado):
--   faturamento   = SUM(quantidade * valor_unitario)
--   recebimentos  = pagamentos com status 'PAGO'
--   saldo devedor = valor do pedido - pagamentos 'PAGO'
--   lucro bruto   = SUM(quantidade * (valor_unitario - custo_unitario))
--   estoque crítico = estoque.quantidade <= estoque.estoque_minimo
--
-- CUIDADO COM DUPLICAÇÃO (fan-out): o valor de um pedido NÃO pode ser somado
-- depois de juntar itens + pagamentos (ou itens + fornecedores) na mesma
-- consulta, pois cada linha de um lado se repete para cada linha do outro.
-- Por isso, sempre que preciso, cada "lado N" é agregado ANTES do JOIN
-- (tabela derivada ou CTE com GROUP BY pedido_id).
--
-- Uso: USE smartcommerce;  e execute cada consulta separadamente.
-- =====================================================================

USE smartcommerce;

-- =====================================================================
-- A. INNER JOIN
-- =====================================================================

-- 01. Pedidos e nomes dos clientes.
SELECT p.id AS pedido_id, p.data_pedido, c.id AS cliente_id, c.nome AS cliente
FROM pedidos p
INNER JOIN clientes c ON c.id = p.cliente_id
ORDER BY p.id;

-- 02. Produtos e suas categorias.
SELECT pr.id AS produto_id, pr.nome AS produto, ca.nome AS categoria, pr.preco, pr.custo
FROM produtos pr
INNER JOIN categorias ca ON ca.id = pr.categoria_id
ORDER BY ca.nome, pr.nome;

-- 03. Pedidos e funcionários (vendedores) responsáveis.
SELECT p.id AS pedido_id, p.data_pedido, f.id AS funcionario_id, f.nome AS vendedor
FROM pedidos p
INNER JOIN funcionarios f ON f.id = p.funcionario_id
ORDER BY p.id;

-- 04. Produtos e seus fornecedores (N:N via produto_fornecedor).
SELECT pr.id AS produto_id, pr.nome AS produto, fo.id AS fornecedor_id, fo.nome AS fornecedor
FROM produtos pr
INNER JOIN produto_fornecedor pf ON pf.produto_id = pr.id
INNER JOIN fornecedores fo ON fo.id = pf.fornecedor_id
ORDER BY pr.id, fo.id;

-- 05. Pagamentos e dados dos pedidos.
SELECT pg.id AS pagamento_id, pg.status, pg.valor, pg.data_pagamento,
       p.id AS pedido_id, p.data_pedido, p.cliente_id, p.funcionario_id
FROM pagamentos pg
INNER JOIN pedidos p ON p.id = pg.pedido_id
ORDER BY pg.id;

-- 06. Clientes e seus endereços (1:N; clientes 1 a 10 têm dois endereços).
SELECT c.id AS cliente_id, c.nome AS cliente, e.cidade, e.uf, e.logradouro
FROM clientes c
INNER JOIN enderecos e ON e.cliente_id = c.id
ORDER BY c.id, e.id;

-- 07. Itens vendidos com produto, quantidade e valor unitário.
SELECT i.pedido_id, pr.nome AS produto, i.quantidade, i.valor_unitario,
       i.quantidade * i.valor_unitario AS total_item
FROM itens_pedido i
INNER JOIN produtos pr ON pr.id = i.produto_id
ORDER BY i.pedido_id, i.id;

-- 08. Produtos vendidos com categoria e fornecedores.
-- As vendas são agregadas por produto ANTES de juntar fornecedores; assim
-- as unidades do produto não são multiplicadas pelo nº de fornecedores.
SELECT pr.id AS produto_id, pr.nome AS produto, ca.nome AS categoria,
       fo.nome AS fornecedor, v.unidades_vendidas
FROM (SELECT produto_id, SUM(quantidade) AS unidades_vendidas
      FROM itens_pedido
      GROUP BY produto_id) v
INNER JOIN produtos pr ON pr.id = v.produto_id
INNER JOIN categorias ca ON ca.id = pr.categoria_id
INNER JOIN produto_fornecedor pf ON pf.produto_id = pr.id
INNER JOIN fornecedores fo ON fo.id = pf.fornecedor_id
ORDER BY pr.id, fo.id;

-- =====================================================================
-- B. LEFT JOIN
-- =====================================================================

-- 09. Todos os clientes, inclusive os sem pedidos (pedido_id NULL).
SELECT c.id AS cliente_id, c.nome AS cliente, p.id AS pedido_id, p.data_pedido
FROM clientes c
LEFT JOIN pedidos p ON p.cliente_id = c.id
ORDER BY c.id, p.id;

-- 10. Clientes que nunca compraram (esperado: 5 clientes, ids 46 a 50).
SELECT c.id AS cliente_id, c.nome, c.email
FROM clientes c
LEFT JOIN pedidos p ON p.cliente_id = c.id
WHERE p.id IS NULL
ORDER BY c.id;

-- 11. Todos os produtos, inclusive nunca vendidos.
SELECT pr.id AS produto_id, pr.nome AS produto, i.pedido_id, i.quantidade
FROM produtos pr
LEFT JOIN itens_pedido i ON i.produto_id = pr.id
ORDER BY pr.id, i.pedido_id;

-- 12. Produtos nunca vendidos (esperado: 15 produtos).
SELECT pr.id AS produto_id, pr.nome AS produto, pr.preco
FROM produtos pr
LEFT JOIN itens_pedido i ON i.produto_id = pr.id
WHERE i.id IS NULL
ORDER BY pr.id;

-- 13. Funcionários, inclusive sem vendas (COUNT(p.id) conta só pedidos reais).
SELECT f.id AS funcionario_id, f.nome AS vendedor, COUNT(p.id) AS qtd_pedidos
FROM funcionarios f
LEFT JOIN pedidos p ON p.funcionario_id = f.id
GROUP BY f.id, f.nome
ORDER BY f.id;

-- 14. Pedidos sem pagamentos registrados (esperado: 40 pedidos, 161 a 200).
SELECT p.id AS pedido_id, p.data_pedido, p.cliente_id
FROM pedidos p
LEFT JOIN pagamentos pg ON pg.pedido_id = p.id
WHERE pg.id IS NULL
ORDER BY p.id;

-- 15. Categorias, inclusive sem produtos.
SELECT ca.id AS categoria_id, ca.nome AS categoria, COUNT(pr.id) AS qtd_produtos
FROM categorias ca
LEFT JOIN produtos pr ON pr.categoria_id = ca.id
GROUP BY ca.id, ca.nome
ORDER BY ca.id;

-- 16. Fornecedores sem produtos vinculados (esperado: fornecedores 14 e 15).
SELECT fo.id AS fornecedor_id, fo.nome AS fornecedor
FROM fornecedores fo
LEFT JOIN produto_fornecedor pf ON pf.fornecedor_id = fo.id
WHERE pf.produto_id IS NULL
ORDER BY fo.id;

-- =====================================================================
-- C. RIGHT JOIN (tabela "preservada" fica à direita)
-- =====================================================================

-- 17. Todas as categorias e seus produtos.
SELECT ca.id AS categoria_id, ca.nome AS categoria, pr.id AS produto_id, pr.nome AS produto
FROM produtos pr
RIGHT JOIN categorias ca ON ca.id = pr.categoria_id
ORDER BY ca.id, pr.id;

-- 18. Todos os clientes e seus pedidos.
SELECT c.id AS cliente_id, c.nome AS cliente, p.id AS pedido_id, p.data_pedido
FROM pedidos p
RIGHT JOIN clientes c ON c.id = p.cliente_id
ORDER BY c.id, p.id;

-- 19. Todos os funcionários e suas vendas, incluindo os sem vendas.
SELECT f.id AS funcionario_id, f.nome AS vendedor,
       COUNT(p.id) AS qtd_pedidos
FROM pedidos p
RIGHT JOIN funcionarios f ON f.id = p.funcionario_id
GROUP BY f.id, f.nome
ORDER BY f.id;

-- 20. Todos os fornecedores e seus produtos, incluindo os sem vínculo.
SELECT fo.id AS fornecedor_id, fo.nome AS fornecedor, pr.id AS produto_id, pr.nome AS produto
FROM produtos pr
INNER JOIN produto_fornecedor pf ON pf.produto_id = pr.id
RIGHT JOIN fornecedores fo ON fo.id = pf.fornecedor_id
ORDER BY fo.id, pr.id;

-- =====================================================================
-- D. FULL OUTER JOIN (simulado no MySQL)
-- Padrão: (A LEFT JOIN B) UNION ALL (A RIGHT JOIN B WHERE A.chave IS NULL).
-- O filtro "A.chave IS NULL" no segundo bloco evita repetir as linhas que
-- já têm correspondência (e que já vieram do primeiro bloco).
--
-- Por que alguns lados "somente na direita" retornam vazio? Porque as
-- chaves estrangeiras são NOT NULL: não existe pedido sem cliente, item
-- sem produto, pedido sem vendedor nem pagamento sem pedido. O banco
-- impede órfãos nesses sentidos; só o lado "pai" pode ficar sem filhos.
-- =====================================================================

-- 21. Clientes x pedidos. Lado exclusivo de pedidos = vazio (FK obrigatória).
SELECT c.id AS cliente_id, c.nome AS cliente, p.id AS pedido_id,
       'Cliente sem pedido' AS situacao
FROM clientes c
LEFT JOIN pedidos p ON p.cliente_id = c.id
WHERE p.id IS NULL
UNION ALL
SELECT c.id, c.nome, p.id, 'Cliente com pedido'
FROM clientes c
INNER JOIN pedidos p ON p.cliente_id = c.id
UNION ALL
SELECT c.id, c.nome, p.id, 'Pedido sem cliente (impossível por FK)'
FROM clientes c
RIGHT JOIN pedidos p ON p.cliente_id = c.id
WHERE c.id IS NULL;

-- 21b. Versão "clássica" do FULL OUTER JOIN (LEFT + RIGHT com UNION ALL filtrado).
SELECT c.id AS cliente_id, c.nome AS cliente, p.id AS pedido_id
FROM clientes c
LEFT JOIN pedidos p ON p.cliente_id = c.id
UNION ALL
SELECT c.id, c.nome, p.id
FROM clientes c
RIGHT JOIN pedidos p ON p.cliente_id = c.id
WHERE c.id IS NULL;

-- 22. Produtos x itens vendidos (produtos nunca vendidos aparecem com item NULL).
SELECT pr.id AS produto_id, pr.nome AS produto, i.id AS item_id, i.pedido_id
FROM produtos pr
LEFT JOIN itens_pedido i ON i.produto_id = pr.id
UNION ALL
SELECT pr.id, pr.nome, i.id, i.pedido_id
FROM produtos pr
RIGHT JOIN itens_pedido i ON i.produto_id = pr.id
WHERE pr.id IS NULL;

-- 23. Funcionários x pedidos (3 vendedores sem pedidos; nenhum pedido órfão).
SELECT f.id AS funcionario_id, f.nome AS vendedor, p.id AS pedido_id
FROM funcionarios f
LEFT JOIN pedidos p ON p.funcionario_id = f.id
UNION ALL
SELECT f.id, f.nome, p.id
FROM funcionarios f
RIGHT JOIN pedidos p ON p.funcionario_id = f.id
WHERE f.id IS NULL;

-- 24. Pedidos x pagamentos (40 pedidos sem pagamento; nenhum pagamento órfão).
SELECT p.id AS pedido_id, pg.id AS pagamento_id, pg.status, pg.valor
FROM pedidos p
LEFT JOIN pagamentos pg ON pg.pedido_id = p.id
UNION ALL
SELECT p.id, pg.id, pg.status, pg.valor
FROM pedidos p
RIGHT JOIN pagamentos pg ON pg.pedido_id = p.id
WHERE p.id IS NULL;

-- 25. Clientes x clientes_prospectados por e-mail (sem FK entre as tabelas, então
-- aqui os dois lados exclusivos existem).
-- Esperado: 10 em ambas, 40 somente clientes, 10 somente prospectados.
SELECT c.email AS email_cliente, pp.email AS email_prospecto,
       CASE WHEN pp.id IS NULL THEN 'Somente clientes' ELSE 'Em ambas' END AS origem
FROM clientes c
LEFT JOIN clientes_prospectados pp ON pp.email = c.email
UNION ALL
SELECT c.email, pp.email, 'Somente prospectados'
FROM clientes c
RIGHT JOIN clientes_prospectados pp ON pp.email = c.email
WHERE c.id IS NULL
ORDER BY origem, email_cliente, email_prospecto;

-- =====================================================================
-- E. Múltiplos JOINs
-- =====================================================================

-- 26. Pedido, cliente, funcionário, produto, categoria, quantidade e total do item.
SELECT p.id AS pedido_id, p.data_pedido, c.nome AS cliente, f.nome AS vendedor,
       pr.nome AS produto, ca.nome AS categoria, i.quantidade,
       i.quantidade * i.valor_unitario AS total_item
FROM itens_pedido i
INNER JOIN pedidos p ON p.id = i.pedido_id
INNER JOIN clientes c ON c.id = p.cliente_id
INNER JOIN funcionarios f ON f.id = p.funcionario_id
INNER JOIN produtos pr ON pr.id = i.produto_id
INNER JOIN categorias ca ON ca.id = pr.categoria_id
ORDER BY p.id, i.id;

-- 27. Clientes, produtos adquiridos, categorias e fornecedores.
-- DISTINCT: o mesmo cliente pode comprar o mesmo produto em pedidos diferentes.
SELECT DISTINCT c.id AS cliente_id, c.nome AS cliente, pr.nome AS produto,
       ca.nome AS categoria, fo.nome AS fornecedor
FROM clientes c
INNER JOIN pedidos p ON p.cliente_id = c.id
INNER JOIN itens_pedido i ON i.pedido_id = p.id
INNER JOIN produtos pr ON pr.id = i.produto_id
INNER JOIN categorias ca ON ca.id = pr.categoria_id
INNER JOIN produto_fornecedor pf ON pf.produto_id = pr.id
INNER JOIN fornecedores fo ON fo.id = pf.fornecedor_id
ORDER BY c.id, pr.nome, fo.nome;

-- 28. Pedidos com cliente, vendedor, itens e situação dos pagamentos.
-- Itens e pagamentos são agregados por pedido antes do JOIN (sem fan-out).
SELECT p.id AS pedido_id, p.data_pedido, c.nome AS cliente, f.nome AS vendedor,
       it.qtd_itens, it.total_pedido,
       COALESCE(pg.total_pago, 0) AS total_pago,
       it.total_pedido - COALESCE(pg.total_pago, 0) AS saldo_devedor,
       CASE
         WHEN pg.pedido_id IS NULL THEN 'SEM PAGAMENTO REGISTRADO'
         WHEN pg.total_pago >= it.total_pedido THEN 'QUITADO'
         WHEN pg.total_pago > 0 THEN 'PARCIAL'
         ELSE 'PENDENTE'
       END AS situacao_pagamento
FROM pedidos p
INNER JOIN clientes c ON c.id = p.cliente_id
INNER JOIN funcionarios f ON f.id = p.funcionario_id
INNER JOIN (SELECT pedido_id, SUM(quantidade) AS qtd_itens,
                   SUM(quantidade * valor_unitario) AS total_pedido
            FROM itens_pedido GROUP BY pedido_id) it ON it.pedido_id = p.id
LEFT JOIN (SELECT pedido_id,
                  SUM(CASE WHEN status = 'PAGO' THEN valor ELSE 0 END) AS total_pago
           FROM pagamentos GROUP BY pedido_id) pg ON pg.pedido_id = p.id
ORDER BY p.id;

-- 29. Produtos vendidos por funcionário e categoria.
SELECT f.nome AS vendedor, ca.nome AS categoria,
       COUNT(DISTINCT pr.id) AS produtos_distintos,
       SUM(i.quantidade) AS unidades,
       SUM(i.quantidade * i.valor_unitario) AS faturamento
FROM itens_pedido i
INNER JOIN pedidos p ON p.id = i.pedido_id
INNER JOIN funcionarios f ON f.id = p.funcionario_id
INNER JOIN produtos pr ON pr.id = i.produto_id
INNER JOIN categorias ca ON ca.id = pr.categoria_id
GROUP BY f.id, f.nome, ca.id, ca.nome
ORDER BY f.nome, faturamento DESC;

-- 30. Histórico de compras por cliente, com produtos e pagamentos.
SELECT c.id AS cliente_id, c.nome AS cliente, p.id AS pedido_id, p.data_pedido,
       it.produtos, it.total_pedido,
       COALESCE(pg.total_pago, 0) AS total_pago,
       COALESCE(pg.total_pendente, 0) AS total_pendente
FROM clientes c
INNER JOIN pedidos p ON p.cliente_id = c.id
INNER JOIN (SELECT i.pedido_id,
                   GROUP_CONCAT(pr.nome SEPARATOR ', ') AS produtos,
                   SUM(i.quantidade * i.valor_unitario) AS total_pedido
            FROM itens_pedido i
            INNER JOIN produtos pr ON pr.id = i.produto_id
            GROUP BY i.pedido_id) it ON it.pedido_id = p.id
LEFT JOIN (SELECT pedido_id,
                  SUM(CASE WHEN status = 'PAGO' THEN valor ELSE 0 END) AS total_pago,
                  SUM(CASE WHEN status = 'PENDENTE' THEN valor ELSE 0 END) AS total_pendente
           FROM pagamentos GROUP BY pedido_id) pg ON pg.pedido_id = p.id
ORDER BY c.id, p.data_pedido;

-- 31. Produtos vendidos por categoria e fornecedor.
-- Atenção: produto com 2 fornecedores tem suas unidades atribuídas a cada um;
-- por isso a soma entre fornecedores NÃO é o total da categoria.
SELECT ca.nome AS categoria, fo.nome AS fornecedor,
       COUNT(DISTINCT v.produto_id) AS produtos_vendidos,
       SUM(v.unidades) AS unidades_atribuidas,
       SUM(v.faturamento) AS faturamento_atribuido
FROM (SELECT produto_id, SUM(quantidade) AS unidades,
             SUM(quantidade * valor_unitario) AS faturamento
      FROM itens_pedido GROUP BY produto_id) v
INNER JOIN produtos pr ON pr.id = v.produto_id
INNER JOIN categorias ca ON ca.id = pr.categoria_id
INNER JOIN produto_fornecedor pf ON pf.produto_id = pr.id
INNER JOIN fornecedores fo ON fo.id = pf.fornecedor_id
GROUP BY ca.id, ca.nome, fo.id, fo.nome
ORDER BY ca.nome, faturamento_atribuido DESC;

-- 32. Pedidos de clientes de determinada cidade (troque 'Joinville').
-- Clientes 1 a 10 têm dois endereços (podem repetir a cidade); por isso as
-- cidades são reduzidas a pares DISTINCT (cliente, cidade) antes do JOIN,
-- evitando pedidos duplicados.
SELECT p.id AS pedido_id, p.data_pedido, c.nome AS cliente, ce.cidade,
       it.total_pedido
FROM (SELECT DISTINCT cliente_id, cidade
      FROM enderecos
      WHERE cidade = 'Joinville') ce
INNER JOIN clientes c ON c.id = ce.cliente_id
INNER JOIN pedidos p ON p.cliente_id = c.id
INNER JOIN (SELECT pedido_id, SUM(quantidade * valor_unitario) AS total_pedido
            FROM itens_pedido GROUP BY pedido_id) it ON it.pedido_id = p.id
ORDER BY p.id;

-- 33. Pedidos com produtos, estoque atual e funcionário responsável.
SELECT p.id AS pedido_id, p.data_pedido, f.nome AS vendedor, pr.nome AS produto,
       i.quantidade, e.quantidade AS estoque_atual, e.estoque_minimo,
       CASE WHEN e.quantidade <= e.estoque_minimo THEN 'CRÍTICO' ELSE 'OK' END AS situacao_estoque
FROM itens_pedido i
INNER JOIN pedidos p ON p.id = i.pedido_id
INNER JOIN funcionarios f ON f.id = p.funcionario_id
INNER JOIN produtos pr ON pr.id = i.produto_id
INNER JOIN estoque e ON e.produto_id = pr.id
ORDER BY p.id, i.id;

-- 34. Fornecedores associados aos 10 produtos mais vendidos (em unidades).
-- Desempate pelo id do produto para o Top 10 ser determinístico.
SELECT t.posicao, t.produto_id, pr.nome AS produto, t.unidades, fo.nome AS fornecedor
FROM (SELECT produto_id, SUM(quantidade) AS unidades,
             ROW_NUMBER() OVER (ORDER BY SUM(quantidade) DESC, produto_id) AS posicao
      FROM itens_pedido
      GROUP BY produto_id) t
INNER JOIN produtos pr ON pr.id = t.produto_id
INNER JOIN produto_fornecedor pf ON pf.produto_id = pr.id
INNER JOIN fornecedores fo ON fo.id = pf.fornecedor_id
WHERE t.posicao <= 10
ORDER BY t.posicao, fo.id;

-- 35. Relatório gerencial consolidado (6 tabelas): vendedor x categoria.
SELECT f.nome AS vendedor, ca.nome AS categoria,
       COUNT(DISTINCT p.id) AS pedidos,
       COUNT(DISTINCT c.id) AS clientes_atendidos,
       SUM(i.quantidade) AS unidades,
       SUM(i.quantidade * i.valor_unitario) AS faturamento,
       SUM(i.quantidade * (i.valor_unitario - i.custo_unitario)) AS lucro_bruto,
       ROUND(100 * SUM(i.quantidade * (i.valor_unitario - i.custo_unitario))
                 / SUM(i.quantidade * i.valor_unitario), 2) AS margem_pct
FROM funcionarios f
INNER JOIN pedidos p ON p.funcionario_id = f.id
INNER JOIN clientes c ON c.id = p.cliente_id
INNER JOIN itens_pedido i ON i.pedido_id = p.id
INNER JOIN produtos pr ON pr.id = i.produto_id
INNER JOIN categorias ca ON ca.id = pr.categoria_id
GROUP BY f.id, f.nome, ca.id, ca.nome
ORDER BY f.nome, faturamento DESC;

-- =====================================================================
-- F. JOINs e agregações
-- =====================================================================

-- 36. Total de pedidos por cliente (LEFT JOIN mantém quem tem 0).
SELECT c.id AS cliente_id, c.nome AS cliente, COUNT(p.id) AS total_pedidos
FROM clientes c
LEFT JOIN pedidos p ON p.cliente_id = c.id
GROUP BY c.id, c.nome
ORDER BY total_pedidos DESC, c.id;

-- 37. Valor total gasto por cliente (itens somados; pedidos contados DISTINCT).
SELECT c.id AS cliente_id, c.nome AS cliente,
       COUNT(DISTINCT p.id) AS pedidos,
       COALESCE(SUM(i.quantidade * i.valor_unitario), 0) AS valor_total_compras
FROM clientes c
LEFT JOIN pedidos p ON p.cliente_id = c.id
LEFT JOIN itens_pedido i ON i.pedido_id = p.id
GROUP BY c.id, c.nome
ORDER BY valor_total_compras DESC, c.id;

-- 38. Os 10 clientes que mais compraram em valor.
SELECT c.id AS cliente_id, c.nome AS cliente,
       SUM(i.quantidade * i.valor_unitario) AS valor_total_compras
FROM clientes c
INNER JOIN pedidos p ON p.cliente_id = c.id
INNER JOIN itens_pedido i ON i.pedido_id = p.id
GROUP BY c.id, c.nome
ORDER BY valor_total_compras DESC, c.id
LIMIT 10;

-- 39. Os 10 produtos mais vendidos em unidades.
SELECT pr.id AS produto_id, pr.nome AS produto, SUM(i.quantidade) AS unidades_vendidas
FROM produtos pr
INNER JOIN itens_pedido i ON i.produto_id = pr.id
GROUP BY pr.id, pr.nome
ORDER BY unidades_vendidas DESC, pr.id
LIMIT 10;

-- 40. Faturamento mensal.
SELECT DATE_FORMAT(p.data_pedido, '%Y-%m') AS mes,
       COUNT(DISTINCT p.id) AS pedidos,
       SUM(i.quantidade * i.valor_unitario) AS faturamento
FROM pedidos p
INNER JOIN itens_pedido i ON i.pedido_id = p.id
GROUP BY DATE_FORMAT(p.data_pedido, '%Y-%m')
ORDER BY mes;

-- 41. Faturamento por funcionário (LEFT JOIN: vendedores sem vendas = 0).
SELECT f.id AS funcionario_id, f.nome AS vendedor,
       COUNT(DISTINCT p.id) AS pedidos,
       COALESCE(SUM(i.quantidade * i.valor_unitario), 0) AS faturamento
FROM funcionarios f
LEFT JOIN pedidos p ON p.funcionario_id = f.id
LEFT JOIN itens_pedido i ON i.pedido_id = p.id
GROUP BY f.id, f.nome
ORDER BY faturamento DESC, f.id;

-- 42. Faturamento por categoria.
SELECT ca.id AS categoria_id, ca.nome AS categoria,
       SUM(i.quantidade) AS unidades,
       SUM(i.quantidade * i.valor_unitario) AS faturamento
FROM categorias ca
INNER JOIN produtos pr ON pr.categoria_id = ca.id
INNER JOIN itens_pedido i ON i.produto_id = pr.id
GROUP BY ca.id, ca.nome
ORDER BY faturamento DESC;

-- 43. Ticket médio dos pedidos (média do valor de cada pedido) + MIN/MAX.
SELECT COUNT(*) AS pedidos,
       ROUND(AVG(t.total_pedido), 2) AS ticket_medio,
       MIN(t.total_pedido) AS menor_pedido,
       MAX(t.total_pedido) AS maior_pedido
FROM (SELECT pedido_id, SUM(quantidade * valor_unitario) AS total_pedido
      FROM itens_pedido GROUP BY pedido_id) t;

-- 44. Clientes com MAIS de cinco pedidos.
-- Resultado esperado: vazio. O máximo na base é 5 pedidos por cliente
-- (use a consulta 44b para ver a distribuição).
SELECT c.id AS cliente_id, c.nome AS cliente, COUNT(p.id) AS total_pedidos
FROM clientes c
INNER JOIN pedidos p ON p.cliente_id = c.id
GROUP BY c.id, c.nome
HAVING COUNT(p.id) > 5
ORDER BY total_pedidos DESC;

-- 44b. Distribuição de clientes por quantidade de pedidos (evidência da 44).
SELECT qtd_pedidos, COUNT(*) AS clientes
FROM (SELECT c.id, COUNT(p.id) AS qtd_pedidos
      FROM clientes c
      LEFT JOIN pedidos p ON p.cliente_id = c.id
      GROUP BY c.id) x
GROUP BY qtd_pedidos
ORDER BY qtd_pedidos DESC;

-- 45. Produtos com mais de vinte unidades vendidas.
SELECT pr.id AS produto_id, pr.nome AS produto, SUM(i.quantidade) AS unidades_vendidas
FROM produtos pr
INNER JOIN itens_pedido i ON i.produto_id = pr.id
GROUP BY pr.id, pr.nome
HAVING SUM(i.quantidade) > 20
ORDER BY unidades_vendidas DESC, pr.id;

-- 46. Margem de lucro percentual por produto, usando o custo HISTÓRICO do item
-- (custo_unitario de itens_pedido), e não o custo atual do cadastro.
SELECT pr.id AS produto_id, pr.nome AS produto,
       SUM(i.quantidade * i.valor_unitario) AS receita,
       SUM(i.quantidade * i.custo_unitario) AS custo_total,
       SUM(i.quantidade * (i.valor_unitario - i.custo_unitario)) AS lucro_bruto,
       ROUND(100 * SUM(i.quantidade * (i.valor_unitario - i.custo_unitario))
                 / SUM(i.quantidade * i.valor_unitario), 2) AS margem_pct
FROM produtos pr
INNER JOIN itens_pedido i ON i.produto_id = pr.id
GROUP BY pr.id, pr.nome
ORDER BY margem_pct DESC, lucro_bruto DESC;

-- 47. Categoria de maior lucro bruto.
SELECT ca.nome AS categoria,
       SUM(i.quantidade * (i.valor_unitario - i.custo_unitario)) AS lucro_bruto
FROM categorias ca
INNER JOIN produtos pr ON pr.categoria_id = ca.id
INNER JOIN itens_pedido i ON i.produto_id = pr.id
GROUP BY ca.id, ca.nome
ORDER BY lucro_bruto DESC
LIMIT 1;

-- 48. Participação percentual de cada categoria no faturamento total.
SELECT ca.nome AS categoria,
       SUM(i.quantidade * i.valor_unitario) AS faturamento,
       ROUND(100 * SUM(i.quantidade * i.valor_unitario) / tot.total, 2) AS participacao_pct
FROM categorias ca
INNER JOIN produtos pr ON pr.categoria_id = ca.id
INNER JOIN itens_pedido i ON i.produto_id = pr.id
CROSS JOIN (SELECT SUM(quantidade * valor_unitario) AS total FROM itens_pedido) tot
GROUP BY ca.id, ca.nome, tot.total
ORDER BY faturamento DESC;

-- 49. Clientes com saldo devedor (valor do pedido - pagamentos PAGO).
-- Pedidos SEM nenhum pagamento registrado (161 a 200) entram como dívida
-- integral, pois pago = 0. Valores calculados por pedido antes de agrupar
-- por cliente (evita multiplicar o total pelo nº de parcelas).
SELECT c.id AS cliente_id, c.nome AS cliente,
       SUM(t.total_pedido) AS total_comprado,
       SUM(COALESCE(pg.total_pago, 0)) AS total_pago,
       SUM(t.total_pedido - COALESCE(pg.total_pago, 0)) AS saldo_devedor
FROM clientes c
INNER JOIN pedidos p ON p.cliente_id = c.id
INNER JOIN (SELECT pedido_id, SUM(quantidade * valor_unitario) AS total_pedido
            FROM itens_pedido GROUP BY pedido_id) t ON t.pedido_id = p.id
LEFT JOIN (SELECT pedido_id,
                  SUM(CASE WHEN status = 'PAGO' THEN valor ELSE 0 END) AS total_pago
           FROM pagamentos GROUP BY pedido_id) pg ON pg.pedido_id = p.id
GROUP BY c.id, c.nome
HAVING SUM(t.total_pedido - COALESCE(pg.total_pago, 0)) > 0
ORDER BY saldo_devedor DESC;

-- 50. Ranking de vendedores por faturamento (sem função de janela: posição =
-- 1 + quantos vendedores faturaram mais; a 57 refaz com RANK()).
WITH fat AS (
  SELECT f.id, f.nome,
         COALESCE(SUM(i.quantidade * i.valor_unitario), 0) AS faturamento
  FROM funcionarios f
  LEFT JOIN pedidos p ON p.funcionario_id = f.id
  LEFT JOIN itens_pedido i ON i.pedido_id = p.id
  GROUP BY f.id, f.nome
)
SELECT (SELECT COUNT(*) + 1 FROM fat b WHERE b.faturamento > a.faturamento) AS posicao,
       a.nome AS vendedor, a.faturamento
FROM fat a
ORDER BY posicao, a.id;

-- =====================================================================
-- G. Consultas avançadas
-- =====================================================================

-- 51. SELF JOIN: pares distintos de produtos da mesma categoria
-- (p1.id < p2.id elimina pares invertidos e o produto com ele mesmo).
SELECT ca.nome AS categoria, p1.id AS produto_a, p1.nome AS nome_a,
       p2.id AS produto_b, p2.nome AS nome_b
FROM produtos p1
INNER JOIN produtos p2 ON p2.categoria_id = p1.categoria_id AND p1.id < p2.id
INNER JOIN categorias ca ON ca.id = p1.categoria_id
ORDER BY ca.nome, p1.id, p2.id;

-- 52. CROSS JOIN: todas as combinações funcionário x categoria (15 x 10 = 150),
-- com o faturamento de cada combinação (0 quando o vendedor nunca vendeu).
SELECT f.nome AS vendedor, ca.nome AS categoria,
       COALESCE(v.faturamento, 0) AS faturamento
FROM funcionarios f
CROSS JOIN categorias ca
LEFT JOIN (SELECT p.funcionario_id, pr.categoria_id,
                  SUM(i.quantidade * i.valor_unitario) AS faturamento
           FROM pedidos p
           INNER JOIN itens_pedido i ON i.pedido_id = p.id
           INNER JOIN produtos pr ON pr.id = i.produto_id
           GROUP BY p.funcionario_id, pr.categoria_id) v
       ON v.funcionario_id = f.id AND v.categoria_id = ca.id
ORDER BY f.id, ca.id;

-- 53. Subconsulta: produtos com preço acima da média do catálogo.
SELECT id AS produto_id, nome AS produto, preco
FROM produtos
WHERE preco > (SELECT AVG(preco) FROM produtos)
ORDER BY preco DESC;

-- 54. EXISTS: clientes com pelo menos uma compra.
SELECT c.id AS cliente_id, c.nome
FROM clientes c
WHERE EXISTS (SELECT 1 FROM pedidos p WHERE p.cliente_id = c.id)
ORDER BY c.id;

-- 55. NOT EXISTS: produtos nunca vendidos.
SELECT pr.id AS produto_id, pr.nome AS produto
FROM produtos pr
WHERE NOT EXISTS (SELECT 1 FROM itens_pedido i WHERE i.produto_id = pr.id)
ORDER BY pr.id;

-- 56. CTE: faturamento mensal.
WITH faturamento_mensal AS (
  SELECT DATE_FORMAT(p.data_pedido, '%Y-%m') AS mes,
         SUM(i.quantidade * i.valor_unitario) AS faturamento
  FROM pedidos p
  INNER JOIN itens_pedido i ON i.pedido_id = p.id
  GROUP BY DATE_FORMAT(p.data_pedido, '%Y-%m')
)
SELECT mes, faturamento
FROM faturamento_mensal
ORDER BY mes;

-- 57. Função de janela: classificar vendedores por faturamento
-- (RANK deixa buracos após empates; DENSE_RANK não).
WITH fat AS (
  SELECT f.id, f.nome,
         COALESCE(SUM(i.quantidade * i.valor_unitario), 0) AS faturamento
  FROM funcionarios f
  LEFT JOIN pedidos p ON p.funcionario_id = f.id
  LEFT JOIN itens_pedido i ON i.pedido_id = p.id
  GROUP BY f.id, f.nome
)
SELECT RANK() OVER (ORDER BY faturamento DESC) AS posicao,
       DENSE_RANK() OVER (ORDER BY faturamento DESC) AS posicao_densa,
       nome AS vendedor, faturamento
FROM fat
ORDER BY posicao, id;

-- 58. Produto mais vendido (unidades) de cada categoria.
-- RANK() = 1 mantém todos os produtos empatados na liderança.
WITH vendas AS (
  SELECT pr.categoria_id, pr.id AS produto_id, pr.nome AS produto,
         SUM(i.quantidade) AS unidades
  FROM produtos pr
  INNER JOIN itens_pedido i ON i.produto_id = pr.id
  GROUP BY pr.categoria_id, pr.id, pr.nome
),
ranking AS (
  SELECT v.*, RANK() OVER (PARTITION BY v.categoria_id ORDER BY v.unidades DESC) AS rk
  FROM vendas v
)
SELECT ca.nome AS categoria, r.produto_id, r.produto, r.unidades
FROM ranking r
INNER JOIN categorias ca ON ca.id = r.categoria_id
WHERE r.rk = 1
ORDER BY ca.nome, r.produto_id;

-- 59. Faturamento acumulado por mês.
WITH mensal AS (
  SELECT DATE_FORMAT(p.data_pedido, '%Y-%m') AS mes,
         SUM(i.quantidade * i.valor_unitario) AS faturamento
  FROM pedidos p
  INNER JOIN itens_pedido i ON i.pedido_id = p.id
  GROUP BY DATE_FORMAT(p.data_pedido, '%Y-%m')
)
SELECT mes, faturamento,
       SUM(faturamento) OVER (ORDER BY mes ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS faturamento_acumulado
FROM mensal
ORDER BY mes;

-- 60. Análise comercial (6 tabelas: funcionarios, pedidos, clientes,
-- itens_pedido, produtos, categorias) com 4 conceitos avançados:
--   CTE + subconsulta escalar (total geral) + RANK() OVER + SUM()/AVG() OVER.
-- Para cada categoria: ranking dos vendedores, participação do vendedor na
-- categoria e na empresa, e comparação com a média dos vendedores da categoria.
WITH base AS (
  SELECT ca.id AS categoria_id, ca.nome AS categoria,
         f.id AS funcionario_id, f.nome AS vendedor,
         COUNT(DISTINCT p.id) AS pedidos,
         COUNT(DISTINCT c.id) AS clientes,
         SUM(i.quantidade * i.valor_unitario) AS faturamento,
         SUM(i.quantidade * (i.valor_unitario - i.custo_unitario)) AS lucro_bruto
  FROM funcionarios f
  INNER JOIN pedidos p ON p.funcionario_id = f.id
  INNER JOIN clientes c ON c.id = p.cliente_id
  INNER JOIN itens_pedido i ON i.pedido_id = p.id
  INNER JOIN produtos pr ON pr.id = i.produto_id
  INNER JOIN categorias ca ON ca.id = pr.categoria_id
  GROUP BY ca.id, ca.nome, f.id, f.nome
)
SELECT categoria, vendedor, pedidos, clientes, faturamento, lucro_bruto,
       RANK() OVER (PARTITION BY categoria_id ORDER BY faturamento DESC) AS posicao_na_categoria,
       ROUND(100 * faturamento / SUM(faturamento) OVER (PARTITION BY categoria_id), 2) AS pct_da_categoria,
       ROUND(100 * faturamento / (SELECT SUM(quantidade * valor_unitario) FROM itens_pedido), 2) AS pct_da_empresa,
       ROUND(faturamento - AVG(faturamento) OVER (PARTITION BY categoria_id), 2) AS diferenca_para_media_categoria
FROM base
ORDER BY categoria, posicao_na_categoria, vendedor;
