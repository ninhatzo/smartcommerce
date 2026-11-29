# SmartCommerce — Evidências das consultas

Resultado de cada uma das 60 consultas de `sql/consultas.sql` (mais as de apoio 21b e 44b) sobre a base `seed.sql`: número de linhas retornadas e amostra das primeiras linhas.

Contagens-chave da base (para conferência): 50 clientes (5 sem pedido), 100 produtos (15 nunca vendidos), 15 funcionários (3 sem vendas), 15 fornecedores (2 sem produtos), 200 pedidos (40 sem pagamento), 500 itens, faturamento total R$ 1.091.182,00, 20 produtos com estoque crítico.

## 01. Pedidos e nomes dos clientes.

**Linhas retornadas: 200**

| pedido_id | data_pedido | cliente_id | cliente |
|---|---|---|---|
| 1 | 2026-01-01 | 1 | Cliente 01 |
| 2 | 2026-01-02 | 2 | Cliente 02 |
| 3 | 2026-01-03 | 3 | Cliente 03 |
| 4 | 2026-01-04 | 4 | Cliente 04 |
| 5 | 2026-01-05 | 5 | Cliente 05 |

_… e mais 195 linha(s)._

## 02. Produtos e suas categorias.

**Linhas retornadas: 100**

| produto_id | produto | categoria | preco | custo |
|---|---|---|---|---|
| 7 | Acessórios - Modelo 007 | Acessórios | 315 | 204.75 |
| 16 | Acessórios - Modelo 016 | Acessórios | 221 | 143.65 |
| 25 | Acessórios - Modelo 025 | Acessórios | 1360 | 884 |
| 34 | Acessórios - Modelo 034 | Acessórios | 356 | 231.40 |
| 43 | Acessórios - Modelo 043 | Acessórios | 219 | 142.35 |

_… e mais 95 linha(s)._

## 03. Pedidos e funcionários (vendedores) responsáveis.

**Linhas retornadas: 200**

| pedido_id | data_pedido | funcionario_id | vendedor |
|---|---|---|---|
| 1 | 2026-01-01 | 1 | Vendedor 01 |
| 2 | 2026-01-02 | 2 | Vendedor 02 |
| 3 | 2026-01-03 | 3 | Vendedor 03 |
| 4 | 2026-01-04 | 4 | Vendedor 04 |
| 5 | 2026-01-05 | 5 | Vendedor 05 |

_… e mais 195 linha(s)._

## 04. Produtos e seus fornecedores (N:N via produto_fornecedor).

**Linhas retornadas: 120**

| produto_id | produto | fornecedor_id | fornecedor |
|---|---|---|---|
| 1 | Informática - Modelo 001 | 1 | Fornecedor 01 |
| 1 | Informática - Modelo 001 | 5 | Fornecedor 05 |
| 2 | Telefonia - Modelo 002 | 2 | Fornecedor 02 |
| 2 | Telefonia - Modelo 002 | 6 | Fornecedor 06 |
| 3 | Áudio - Modelo 003 | 3 | Fornecedor 03 |

_… e mais 115 linha(s)._

## 05. Pagamentos e dados dos pedidos.

**Linhas retornadas: 180**

| pagamento_id | status | valor | data_pagamento | pedido_id | data_pedido | cliente_id | funcionario_id |
|---|---|---|---|---|---|---|---|
| 1 | PAGO | 2376 | 2026-01-02 | 1 | 2026-01-01 | 1 | 1 |
| 2 | PAGO | 2376 | 2026-01-02 | 1 | 2026-01-01 | 1 | 1 |
| 3 | PAGO | 6659 | 2026-01-03 | 2 | 2026-01-02 | 2 | 2 |
| 4 | PAGO | 6659 | 2026-01-03 | 2 | 2026-01-02 | 2 | 2 |
| 5 | PAGO | 4485 | 2026-01-04 | 3 | 2026-01-03 | 3 | 3 |

_… e mais 175 linha(s)._

## 06. Clientes e seus endereços (1:N; clientes 1 a 10 têm dois endereços).

**Linhas retornadas: 60**

| cliente_id | cliente | cidade | uf | logradouro |
|---|---|---|---|---|
| 1 | Cliente 01 | Joinville | SC | Rua Exemplo, 10 |
| 1 | Cliente 01 | Joinville | SC | Rua Exemplo, 510 |
| 2 | Cliente 02 | Jaraguá do Sul | SC | Rua Exemplo, 20 |
| 2 | Cliente 02 | Jaraguá do Sul | SC | Rua Exemplo, 520 |
| 3 | Cliente 03 | Itajaí | SC | Rua Exemplo, 30 |

_… e mais 55 linha(s)._

## 07. Itens vendidos com produto, quantidade e valor unitário.

**Linhas retornadas: 500**

| pedido_id | produto | quantidade | valor_unitario | total_item |
|---|---|---|---|---|
| 1 | Redes - Modelo 042 | 1 | 239 | 239 |
| 1 | Casa - Modelo 008 | 3 | 239 | 717 |
| 1 | Áudio - Modelo 030 | 4 | 949 | 3796 |
| 2 | Casa - Modelo 035 | 5 | 1459 | 7295 |
| 2 | Ferramentas - Modelo 009 | 3 | 1415 | 4245 |

_… e mais 495 linha(s)._

## 08. Produtos vendidos com categoria e fornecedores.

**Linhas retornadas: 105**

| produto_id | produto | categoria | fornecedor | unidades_vendidas |
|---|---|---|---|---|
| 1 | Informática - Modelo 001 | Informática | Fornecedor 01 | 18 |
| 1 | Informática - Modelo 001 | Informática | Fornecedor 05 | 18 |
| 2 | Telefonia - Modelo 002 | Telefonia | Fornecedor 02 | 13 |
| 2 | Telefonia - Modelo 002 | Telefonia | Fornecedor 06 | 13 |
| 3 | Áudio - Modelo 003 | Áudio | Fornecedor 03 | 11 |

_… e mais 100 linha(s)._

## 09. Todos os clientes, inclusive os sem pedidos (pedido_id NULL).

**Linhas retornadas: 205**

| cliente_id | cliente | pedido_id | data_pedido |
|---|---|---|---|
| 1 | Cliente 01 | 1 | 2026-01-01 |
| 1 | Cliente 01 | 46 | 2026-02-15 |
| 1 | Cliente 01 | 91 | 2026-04-01 |
| 1 | Cliente 01 | 136 | 2026-05-16 |
| 1 | Cliente 01 | 181 | 2026-06-30 |

_… e mais 200 linha(s)._

## 10. Clientes que nunca compraram (esperado: 5 clientes, ids 46 a 50).

**Linhas retornadas: 5**

| cliente_id | nome | email |
|---|---|---|
| 46 | Cliente 46 | cliente46@example.com |
| 47 | Cliente 47 | cliente47@example.com |
| 48 | Cliente 48 | cliente48@example.com |
| 49 | Cliente 49 | cliente49@example.com |
| 50 | Cliente 50 | cliente50@example.com |

## 11. Todos os produtos, inclusive nunca vendidos.

**Linhas retornadas: 515**

| produto_id | produto | pedido_id | quantidade |
|---|---|---|---|
| 1 | Informática - Modelo 001 | 13 | 4 |
| 1 | Informática - Modelo 001 | 32 | 4 |
| 1 | Informática - Modelo 001 | 50 | 3 |
| 1 | Informática - Modelo 001 | 148 | 4 |
| 1 | Informática - Modelo 001 | 185 | 3 |

_… e mais 510 linha(s)._

## 12. Produtos nunca vendidos (esperado: 15 produtos).

**Linhas retornadas: 15**

| produto_id | produto | preco |
|---|---|---|
| 86 | Games - Modelo 086 | 176 |
| 87 | Redes - Modelo 087 | 1277 |
| 88 | Acessórios - Modelo 088 | 1330 |
| 89 | Casa - Modelo 089 | 380 |
| 90 | Ferramentas - Modelo 090 | 1123 |

_… e mais 10 linha(s)._

## 13. Funcionários, inclusive sem vendas (COUNT(p.id) conta só pedidos reais).

**Linhas retornadas: 15**

| funcionario_id | vendedor | qtd_pedidos |
|---|---|---|
| 1 | Vendedor 01 | 17 |
| 2 | Vendedor 02 | 17 |
| 3 | Vendedor 03 | 17 |
| 4 | Vendedor 04 | 17 |
| 5 | Vendedor 05 | 17 |

_… e mais 10 linha(s)._

## 14. Pedidos sem pagamentos registrados (esperado: 40 pedidos, 161 a 200).

**Linhas retornadas: 40**

| pedido_id | data_pedido | cliente_id |
|---|---|---|
| 161 | 2026-06-10 | 26 |
| 162 | 2026-06-11 | 27 |
| 163 | 2026-06-12 | 28 |
| 164 | 2026-06-13 | 29 |
| 165 | 2026-06-14 | 30 |

_… e mais 35 linha(s)._

## 15. Categorias, inclusive sem produtos.

**Linhas retornadas: 10**

| categoria_id | categoria | qtd_produtos |
|---|---|---|
| 1 | Informática | 12 |
| 2 | Telefonia | 11 |
| 3 | Áudio | 11 |
| 4 | Escritório | 11 |
| 5 | Games | 11 |

_… e mais 5 linha(s)._

## 16. Fornecedores sem produtos vinculados (esperado: fornecedores 14 e 15).

**Linhas retornadas: 2**

| fornecedor_id | fornecedor |
|---|---|
| 14 | Fornecedor 14 |
| 15 | Fornecedor 15 |

## 17. Todas as categorias e seus produtos.

**Linhas retornadas: 101**

| categoria_id | categoria | produto_id | produto |
|---|---|---|---|
| 1 | Informática | 1 | Informática - Modelo 001 |
| 1 | Informática | 10 | Informática - Modelo 010 |
| 1 | Informática | 19 | Informática - Modelo 019 |
| 1 | Informática | 28 | Informática - Modelo 028 |
| 1 | Informática | 37 | Informática - Modelo 037 |

_… e mais 96 linha(s)._

## 18. Todos os clientes e seus pedidos.

**Linhas retornadas: 205**

| cliente_id | cliente | pedido_id | data_pedido |
|---|---|---|---|
| 1 | Cliente 01 | 1 | 2026-01-01 |
| 1 | Cliente 01 | 46 | 2026-02-15 |
| 1 | Cliente 01 | 91 | 2026-04-01 |
| 1 | Cliente 01 | 136 | 2026-05-16 |
| 1 | Cliente 01 | 181 | 2026-06-30 |

_… e mais 200 linha(s)._

## 19. Todos os funcionários e suas vendas, incluindo os sem vendas.

**Linhas retornadas: 15**

| funcionario_id | vendedor | qtd_pedidos |
|---|---|---|
| 1 | Vendedor 01 | 17 |
| 2 | Vendedor 02 | 17 |
| 3 | Vendedor 03 | 17 |
| 4 | Vendedor 04 | 17 |
| 5 | Vendedor 05 | 17 |

_… e mais 10 linha(s)._

## 20. Todos os fornecedores e seus produtos, incluindo os sem vínculo.

**Linhas retornadas: 122**

| fornecedor_id | fornecedor | produto_id | produto |
|---|---|---|---|
| 1 | Fornecedor 01 | 1 | Informática - Modelo 001 |
| 1 | Fornecedor 01 | 10 | Informática - Modelo 010 |
| 1 | Fornecedor 01 | 14 | Games - Modelo 014 |
| 1 | Fornecedor 01 | 27 | Ferramentas - Modelo 027 |
| 1 | Fornecedor 01 | 40 | Escritório - Modelo 040 |

_… e mais 117 linha(s)._

## 21. Clientes x pedidos. Lado exclusivo de pedidos = vazio (FK obrigatória).

**Linhas retornadas: 205**

| cliente_id | cliente | pedido_id | situacao |
|---|---|---|---|
| 46 | Cliente 46 | NULL | Cliente sem pedido |
| 47 | Cliente 47 | NULL | Cliente sem pedido |
| 48 | Cliente 48 | NULL | Cliente sem pedido |
| 49 | Cliente 49 | NULL | Cliente sem pedido |
| 50 | Cliente 50 | NULL | Cliente sem pedido |

_… e mais 200 linha(s)._

## 21b. Versão "clássica" do FULL OUTER JOIN (LEFT + RIGHT com UNION ALL filtrado).

**Linhas retornadas: 205**

| cliente_id | cliente | pedido_id |
|---|---|---|
| 1 | Cliente 01 | 1 |
| 1 | Cliente 01 | 46 |
| 1 | Cliente 01 | 91 |
| 1 | Cliente 01 | 136 |
| 1 | Cliente 01 | 181 |

_… e mais 200 linha(s)._

## 22. Produtos x itens vendidos (produtos nunca vendidos aparecem com item NULL).

**Linhas retornadas: 515**

| produto_id | produto | item_id | pedido_id |
|---|---|---|---|
| 1 | Informática - Modelo 001 | 37 | 13 |
| 1 | Informática - Modelo 001 | 96 | 32 |
| 1 | Informática - Modelo 001 | 148 | 50 |
| 1 | Informática - Modelo 001 | 395 | 148 |
| 1 | Informática - Modelo 001 | 470 | 185 |

_… e mais 510 linha(s)._

## 23. Funcionários x pedidos (3 vendedores sem pedidos; nenhum pedido órfão).

**Linhas retornadas: 203**

| funcionario_id | vendedor | pedido_id |
|---|---|---|
| 1 | Vendedor 01 | 1 |
| 1 | Vendedor 01 | 13 |
| 1 | Vendedor 01 | 25 |
| 1 | Vendedor 01 | 37 |
| 1 | Vendedor 01 | 49 |

_… e mais 198 linha(s)._

## 24. Pedidos x pagamentos (40 pedidos sem pagamento; nenhum pagamento órfão).

**Linhas retornadas: 220**

| pedido_id | pagamento_id | status | valor |
|---|---|---|---|
| 1 | 1 | PAGO | 2376 |
| 1 | 2 | PAGO | 2376 |
| 2 | 3 | PAGO | 6659 |
| 2 | 4 | PAGO | 6659 |
| 3 | 5 | PAGO | 4485 |

_… e mais 215 linha(s)._

## 25. Clientes x clientes_prospectados por e-mail (sem FK entre as tabelas, então

**Linhas retornadas: 60**

| email_cliente | email_prospecto | origem |
|---|---|---|
| cliente10@example.com | cliente10@example.com | Em ambas |
| cliente1@example.com | cliente1@example.com | Em ambas |
| cliente2@example.com | cliente2@example.com | Em ambas |
| cliente3@example.com | cliente3@example.com | Em ambas |
| cliente4@example.com | cliente4@example.com | Em ambas |

_… e mais 55 linha(s)._

## 26. Pedido, cliente, funcionário, produto, categoria, quantidade e total do item.

**Linhas retornadas: 500**

| pedido_id | data_pedido | cliente | vendedor | produto | categoria | quantidade | total_item |
|---|---|---|---|---|---|---|---|
| 1 | 2026-01-01 | Cliente 01 | Vendedor 01 | Redes - Modelo 042 | Redes | 1 | 239 |
| 1 | 2026-01-01 | Cliente 01 | Vendedor 01 | Casa - Modelo 008 | Casa | 3 | 717 |
| 1 | 2026-01-01 | Cliente 01 | Vendedor 01 | Áudio - Modelo 030 | Áudio | 4 | 3796 |
| 2 | 2026-01-02 | Cliente 02 | Vendedor 02 | Casa - Modelo 035 | Casa | 5 | 7295 |
| 2 | 2026-01-02 | Cliente 02 | Vendedor 02 | Ferramentas - Modelo 009 | Ferramentas | 3 | 4245 |

_… e mais 495 linha(s)._

## 27. Clientes, produtos adquiridos, categorias e fornecedores.

**Linhas retornadas: 582**

| cliente_id | cliente | produto | categoria | fornecedor |
|---|---|---|---|---|
| 1 | Cliente 01 | Acessórios - Modelo 007 | Acessórios | Fornecedor 07 |
| 1 | Cliente 01 | Acessórios - Modelo 007 | Acessórios | Fornecedor 11 |
| 1 | Cliente 01 | Acessórios - Modelo 061 | Acessórios | Fornecedor 09 |
| 1 | Cliente 01 | Casa - Modelo 008 | Casa | Fornecedor 08 |
| 1 | Cliente 01 | Casa - Modelo 008 | Casa | Fornecedor 12 |

_… e mais 577 linha(s)._

## 28. Pedidos com cliente, vendedor, itens e situação dos pagamentos.

**Linhas retornadas: 200**

| pedido_id | data_pedido | cliente | vendedor | qtd_itens | total_pedido | total_pago | saldo_devedor | situacao_pagamento |
|---|---|---|---|---|---|---|---|---|
| 1 | 2026-01-01 | Cliente 01 | Vendedor 01 | 8 | 4752 | 4752 | 0 | QUITADO |
| 2 | 2026-01-02 | Cliente 02 | Vendedor 02 | 10 | 13318 | 13318 | 0 | QUITADO |
| 3 | 2026-01-03 | Cliente 03 | Vendedor 03 | 9 | 8970 | 4485 | 4485 | PARCIAL |
| 4 | 2026-01-04 | Cliente 04 | Vendedor 04 | 13 | 8367 | 8367.00 | 0.00 | QUITADO |
| 5 | 2026-01-05 | Cliente 05 | Vendedor 05 | 7 | 5491 | 5491.00 | 0.00 | QUITADO |

_… e mais 195 linha(s)._

## 29. Produtos vendidos por funcionário e categoria.

**Linhas retornadas: 108**

| vendedor | categoria | produtos_distintos | unidades | faturamento |
|---|---|---|---|---|
| Vendedor 01 | Escritório | 6 | 22 | 20474 |
| Vendedor 01 | Ferramentas | 3 | 15 | 17368 |
| Vendedor 01 | Casa | 7 | 23 | 15787 |
| Vendedor 01 | Áudio | 3 | 11 | 10153 |
| Vendedor 01 | Telefonia | 3 | 16 | 9924 |

_… e mais 103 linha(s)._

## 30. Histórico de compras por cliente, com produtos e pagamentos.

**Linhas retornadas: 200**

| cliente_id | cliente | pedido_id | data_pedido | produtos | total_pedido | total_pago | total_pendente |
|---|---|---|---|---|---|---|---|
| 1 | Cliente 01 | 1 | 2026-01-01 | Casa - Modelo 008, Áudio - Modelo 030, Redes - Modelo 042 | 4752 | 4752 | 0 |
| 1 | Cliente 01 | 46 | 2026-02-15 | Games - Modelo 014, Áudio - Modelo 039, Escritório - Modelo 085 | 4862 | 4862 | 0 |
| 1 | Cliente 01 | 91 | 2026-04-01 | Escritório - Modelo 004, Redes - Modelo 069, Casa - Modelo 080 | 5766 | 0 | 5766 |
| 1 | Cliente 01 | 136 | 2026-05-16 | Acessórios - Modelo 007, Redes - Modelo 024 | 5748 | 5748 | 0 |
| 1 | Cliente 01 | 181 | 2026-06-30 | Acessórios - Modelo 061, Casa - Modelo 062 | 5694 | 0 | 0 |

_… e mais 195 linha(s)._

## 31. Produtos vendidos por categoria e fornecedor.

**Linhas retornadas: 94**

| categoria | fornecedor | produtos_vendidos | unidades_atribuidas | faturamento_atribuido |
|---|---|---|---|---|
| Acessórios | Fornecedor 09 | 1 | 32 | 38784 |
| Acessórios | Fornecedor 13 | 1 | 13 | 14664 |
| Acessórios | Fornecedor 12 | 1 | 10 | 13600 |
| Acessórios | Fornecedor 05 | 1 | 22 | 11132 |
| Acessórios | Fornecedor 07 | 2 | 37 | 9681 |

_… e mais 89 linha(s)._

## 32. Pedidos de clientes de determinada cidade (troque 'Joinville').

**Linhas retornadas: 40**

| pedido_id | data_pedido | cliente | cidade | total_pedido |
|---|---|---|---|---|
| 1 | 2026-01-01 | Cliente 01 | Joinville | 4752 |
| 6 | 2026-01-06 | Cliente 06 | Joinville | 4034 |
| 11 | 2026-01-11 | Cliente 11 | Joinville | 3029 |
| 16 | 2026-01-16 | Cliente 16 | Joinville | 7530 |
| 21 | 2026-01-21 | Cliente 21 | Joinville | 3933 |

_… e mais 35 linha(s)._

## 33. Pedidos com produtos, estoque atual e funcionário responsável.

**Linhas retornadas: 500**

| pedido_id | data_pedido | vendedor | produto | quantidade | estoque_atual | estoque_minimo | situacao_estoque |
|---|---|---|---|---|---|---|---|
| 1 | 2026-01-01 | Vendedor 01 | Redes - Modelo 042 | 1 | 44 | 10 | OK |
| 1 | 2026-01-01 | Vendedor 01 | Casa - Modelo 008 | 3 | 42 | 10 | OK |
| 1 | 2026-01-01 | Vendedor 01 | Áudio - Modelo 030 | 4 | 2 | 10 | CRÍTICO |
| 2 | 2026-01-02 | Vendedor 02 | Casa - Modelo 035 | 5 | 6 | 10 | CRÍTICO |
| 2 | 2026-01-02 | Vendedor 02 | Ferramentas - Modelo 009 | 3 | 21 | 10 | OK |

_… e mais 495 linha(s)._

## 34. Fornecedores associados aos 10 produtos mais vendidos (em unidades).

**Linhas retornadas: 12**

| posicao | produto_id | produto | unidades | fornecedor |
|---|---|---|---|---|
| 1 | 32 | Games - Modelo 032 | 45 | Fornecedor 06 |
| 2 | 71 | Casa - Modelo 071 | 45 | Fornecedor 06 |
| 3 | 61 | Acessórios - Modelo 061 | 32 | Fornecedor 09 |
| 4 | 54 | Ferramentas - Modelo 054 | 31 | Fornecedor 02 |
| 5 | 55 | Informática - Modelo 055 | 31 | Fornecedor 03 |

_… e mais 7 linha(s)._

## 35. Relatório gerencial consolidado (6 tabelas): vendedor x categoria.

**Linhas retornadas: 108**

| vendedor | categoria | pedidos | clientes_atendidos | unidades | faturamento | lucro_bruto | margem_pct |
|---|---|---|---|---|---|---|---|
| Vendedor 01 | Escritório | 6 | 6 | 22 | 20474 | 7165.90 | 35.00 |
| Vendedor 01 | Ferramentas | 3 | 3 | 15 | 17368 | 6078.80 | 35.00 |
| Vendedor 01 | Casa | 7 | 6 | 23 | 15787 | 5525.45 | 35.00 |
| Vendedor 01 | Áudio | 5 | 5 | 11 | 10153 | 3553.55 | 35.00 |
| Vendedor 01 | Telefonia | 4 | 4 | 16 | 9924 | 3473.40 | 35.00 |

_… e mais 103 linha(s)._

## 36. Total de pedidos por cliente (LEFT JOIN mantém quem tem 0).

**Linhas retornadas: 50**

| cliente_id | cliente | total_pedidos |
|---|---|---|
| 1 | Cliente 01 | 5 |
| 2 | Cliente 02 | 5 |
| 3 | Cliente 03 | 5 |
| 4 | Cliente 04 | 5 |
| 5 | Cliente 05 | 5 |

_… e mais 45 linha(s)._

## 37. Valor total gasto por cliente (itens somados; pedidos contados DISTINCT).

**Linhas retornadas: 50**

| cliente_id | cliente | pedidos | valor_total_compras |
|---|---|---|---|
| 18 | Cliente 18 | 5 | 43146 |
| 25 | Cliente 25 | 4 | 40757 |
| 2 | Cliente 02 | 5 | 37163 |
| 7 | Cliente 07 | 5 | 33033 |
| 15 | Cliente 15 | 5 | 32308 |

_… e mais 45 linha(s)._

## 38. Os 10 clientes que mais compraram em valor.

**Linhas retornadas: 10**

| cliente_id | cliente | valor_total_compras |
|---|---|---|
| 18 | Cliente 18 | 43146 |
| 25 | Cliente 25 | 40757 |
| 2 | Cliente 02 | 37163 |
| 7 | Cliente 07 | 33033 |
| 15 | Cliente 15 | 32308 |

_… e mais 5 linha(s)._

## 39. Os 10 produtos mais vendidos em unidades.

**Linhas retornadas: 10**

| produto_id | produto | unidades_vendidas |
|---|---|---|
| 32 | Games - Modelo 032 | 45 |
| 71 | Casa - Modelo 071 | 45 |
| 61 | Acessórios - Modelo 061 | 32 |
| 54 | Ferramentas - Modelo 054 | 31 |
| 55 | Informática - Modelo 055 | 31 |

_… e mais 5 linha(s)._

## 40. Faturamento mensal.

**Linhas retornadas: 7**

| mes | pedidos | faturamento |
|---|---|---|
| 2026-01 | 31 | 213893 |
| 2026-02 | 28 | 187449 |
| 2026-03 | 31 | 214739 |
| 2026-04 | 30 | 157054 |
| 2026-05 | 31 | 119300 |

_… e mais 2 linha(s)._

## 41. Faturamento por funcionário (LEFT JOIN: vendedores sem vendas = 0).

**Linhas retornadas: 15**

| funcionario_id | vendedor | pedidos | faturamento |
|---|---|---|---|
| 3 | Vendedor 03 | 17 | 101171 |
| 1 | Vendedor 01 | 17 | 99564 |
| 12 | Vendedor 12 | 16 | 97740 |
| 2 | Vendedor 02 | 17 | 94934 |
| 4 | Vendedor 04 | 17 | 94914 |

_… e mais 10 linha(s)._

## 42. Faturamento por categoria.

**Linhas retornadas: 9**

| categoria_id | categoria | unidades | faturamento |
|---|---|---|---|
| 9 | Ferramentas | 183 | 184539 |
| 3 | Áudio | 158 | 148052 |
| 4 | Escritório | 158 | 137037 |
| 8 | Casa | 218 | 128849 |
| 2 | Telefonia | 163 | 115011 |

_… e mais 4 linha(s)._

## 43. Ticket médio dos pedidos (média do valor de cada pedido) + MIN/MAX.

**Linhas retornadas: 1**

| pedidos | ticket_medio | menor_pedido | maior_pedido |
|---|---|---|---|
| 200 | 5455.91 | 763 | 16721 |

## 44. Clientes com MAIS de cinco pedidos.

**Linhas retornadas: 0**

_Resultado vazio (esperado: ver comentário da consulta em `consultas.sql`)._

## 44b. Distribuição de clientes por quantidade de pedidos (evidência da 44).

**Linhas retornadas: 3**

| qtd_pedidos | clientes |
|---|---|
| 5 | 20 |
| 4 | 25 |
| 0 | 5 |

## 45. Produtos com mais de vinte unidades vendidas.

**Linhas retornadas: 29**

| produto_id | produto | unidades_vendidas |
|---|---|---|
| 32 | Games - Modelo 032 | 45 |
| 71 | Casa - Modelo 071 | 45 |
| 61 | Acessórios - Modelo 061 | 32 |
| 54 | Ferramentas - Modelo 054 | 31 |
| 55 | Informática - Modelo 055 | 31 |

_… e mais 24 linha(s)._

## 46. Margem de lucro percentual por produto, usando o custo HISTÓRICO do item

**Linhas retornadas: 85**

| produto_id | produto | receita | custo_total | lucro_bruto | margem_pct |
|---|---|---|---|---|---|
| 35 | Casa - Modelo 035 | 43770 | 28450.50 | 15319.50 | 35.00 |
| 85 | Escritório - Modelo 085 | 40710 | 26461.50 | 14248.50 | 35.00 |
| 61 | Acessórios - Modelo 061 | 38784 | 25209.60 | 13574.40 | 35.00 |
| 9 | Ferramentas - Modelo 009 | 32545 | 21154.25 | 11390.75 | 35.00 |
| 63 | Ferramentas - Modelo 063 | 30912 | 20092.80 | 10819.20 | 35.00 |

_… e mais 80 linha(s)._

## 47. Categoria de maior lucro bruto.

**Linhas retornadas: 1**

| categoria | lucro_bruto |
|---|---|
| Ferramentas | 64588.65 |

## 48. Participação percentual de cada categoria no faturamento total.

**Linhas retornadas: 9**

| categoria | faturamento | participacao_pct |
|---|---|---|
| Ferramentas | 184539 | 16.00 |
| Áudio | 148052 | 13.00 |
| Escritório | 137037 | 12.00 |
| Casa | 128849 | 11.00 |
| Telefonia | 115011 | 10.00 |

_… e mais 4 linha(s)._

## 49. Clientes com saldo devedor (valor do pedido - pagamentos PAGO).

**Linhas retornadas: 43**

| cliente_id | cliente | total_comprado | total_pago | saldo_devedor |
|---|---|---|---|---|
| 18 | Cliente 18 | 43146 | 21621.50 | 21524.50 |
| 12 | Cliente 12 | 31733 | 17374 | 14359 |
| 15 | Cliente 15 | 32308 | 18000 | 14308 |
| 35 | Cliente 35 | 24257 | 10083 | 14174 |
| 7 | Cliente 07 | 33033 | 19328 | 13705 |

_… e mais 38 linha(s)._

## 50. Ranking de vendedores por faturamento (sem função de janela: posição =

**Linhas retornadas: 15**

| posicao | vendedor | faturamento |
|---|---|---|
| 1 | Vendedor 03 | 101171 |
| 2 | Vendedor 01 | 99564 |
| 3 | Vendedor 12 | 97740 |
| 4 | Vendedor 02 | 94934 |
| 5 | Vendedor 04 | 94914 |

_… e mais 10 linha(s)._

## 51. SELF JOIN: pares distintos de produtos da mesma categoria

**Linhas retornadas: 506**

| categoria | produto_a | nome_a | produto_b | nome_b |
|---|---|---|---|---|
| Acessórios | 7 | Acessórios - Modelo 007 | 16 | Acessórios - Modelo 016 |
| Acessórios | 7 | Acessórios - Modelo 007 | 25 | Acessórios - Modelo 025 |
| Acessórios | 7 | Acessórios - Modelo 007 | 34 | Acessórios - Modelo 034 |
| Acessórios | 7 | Acessórios - Modelo 007 | 43 | Acessórios - Modelo 043 |
| Acessórios | 7 | Acessórios - Modelo 007 | 52 | Acessórios - Modelo 052 |

_… e mais 501 linha(s)._

## 52. CROSS JOIN: todas as combinações funcionário x categoria (15 x 10 = 150),

**Linhas retornadas: 150**

| vendedor | categoria | faturamento |
|---|---|---|
| Vendedor 01 | Informática | 8416 |
| Vendedor 01 | Telefonia | 9924 |
| Vendedor 01 | Áudio | 10153 |
| Vendedor 01 | Escritório | 20474 |
| Vendedor 01 | Games | 9844 |

_… e mais 145 linha(s)._

## 53. Subconsulta: produtos com preço acima da média do catálogo.

**Linhas retornadas: 48**

| produto_id | produto | preco |
|---|---|---|
| 24 | Redes - Modelo 024 | 1496 |
| 63 | Ferramentas - Modelo 063 | 1472 |
| 83 | Telefonia - Modelo 083 | 1467 |
| 26 | Casa - Modelo 026 | 1466 |
| 35 | Casa - Modelo 035 | 1459 |

_… e mais 43 linha(s)._

## 54. EXISTS: clientes com pelo menos uma compra.

**Linhas retornadas: 45**

| cliente_id | nome |
|---|---|
| 1 | Cliente 01 |
| 2 | Cliente 02 |
| 3 | Cliente 03 |
| 4 | Cliente 04 |
| 5 | Cliente 05 |

_… e mais 40 linha(s)._

## 55. NOT EXISTS: produtos nunca vendidos.

**Linhas retornadas: 15**

| produto_id | produto |
|---|---|
| 86 | Games - Modelo 086 |
| 87 | Redes - Modelo 087 |
| 88 | Acessórios - Modelo 088 |
| 89 | Casa - Modelo 089 |
| 90 | Ferramentas - Modelo 090 |

_… e mais 10 linha(s)._

## 56. CTE: faturamento mensal.

**Linhas retornadas: 7**

| mes | faturamento |
|---|---|
| 2026-01 | 213893 |
| 2026-02 | 187449 |
| 2026-03 | 214739 |
| 2026-04 | 157054 |
| 2026-05 | 119300 |

_… e mais 2 linha(s)._

## 57. Função de janela: classificar vendedores por faturamento

**Linhas retornadas: 15**

| posicao | posicao_densa | vendedor | faturamento |
|---|---|---|---|
| 1 | 1 | Vendedor 03 | 101171 |
| 2 | 2 | Vendedor 01 | 99564 |
| 3 | 3 | Vendedor 12 | 97740 |
| 4 | 4 | Vendedor 02 | 94934 |
| 5 | 5 | Vendedor 04 | 94914 |

_… e mais 10 linha(s)._

## 58. Produto mais vendido (unidades) de cada categoria.

**Linhas retornadas: 9**

| categoria | produto_id | produto | unidades |
|---|---|---|---|
| Acessórios | 61 | Acessórios - Modelo 061 | 32 |
| Casa | 71 | Casa - Modelo 071 | 45 |
| Escritório | 85 | Escritório - Modelo 085 | 30 |
| Ferramentas | 54 | Ferramentas - Modelo 054 | 31 |
| Games | 32 | Games - Modelo 032 | 45 |

_… e mais 4 linha(s)._

## 59. Faturamento acumulado por mês.

**Linhas retornadas: 7**

| mes | faturamento | faturamento_acumulado |
|---|---|---|
| 2026-01 | 213893 | 213893 |
| 2026-02 | 187449 | 401342 |
| 2026-03 | 214739 | 616081 |
| 2026-04 | 157054 | 773135 |
| 2026-05 | 119300 | 892435 |

_… e mais 2 linha(s)._

## 60. Análise comercial (6 tabelas: funcionarios, pedidos, clientes,

**Linhas retornadas: 108**

| categoria | vendedor | pedidos | clientes | faturamento | lucro_bruto | posicao_na_categoria | pct_da_categoria | pct_da_empresa | diferenca_para_media_categoria |
|---|---|---|---|---|---|---|---|---|---|
| Acessórios | Vendedor 09 | 5 | 5 | 17984 | 6294.40 | 1 | 17.00 | 1.00 | 9217.33 |
| Acessórios | Vendedor 04 | 6 | 6 | 14706 | 5147.10 | 2 | 13.00 | 1.00 | 5939.33 |
| Acessórios | Vendedor 03 | 2 | 2 | 10908 | 3817.80 | 3 | 10.00 | 0.00 | 2141.33 |
| Acessórios | Vendedor 10 | 4 | 4 | 10726 | 3754.10 | 4 | 10.00 | 0.00 | 1959.33 |
| Acessórios | Vendedor 06 | 6 | 6 | 9546 | 3341.10 | 5 | 9.00 | 0.00 | 779.33 |

_… e mais 103 linha(s)._

## Views

- `vw_relatorio_vendas`: 500 linha(s)
- `vw_clientes_inativos`: 5 linha(s)
- `vw_produtos_mais_vendidos`: 85 linha(s)
- `vw_estoque_critico`: 20 linha(s)
- `vw_pagamentos_pendentes`: 30 linha(s)
- `vw_desempenho_vendedores`: 15 linha(s)
