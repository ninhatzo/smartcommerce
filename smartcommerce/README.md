# SmartCommerce

Projeto aplicado de Banco de Dados Relacional (ADS): modelagem até a 3FN, 60 consultas SQL, 6 views e uma aplicação web de gestão comercial (Node.js/Express + MySQL + Bootstrap + Chart.js).

## Conteúdo do repositório

```
smartcommerce/
├── sql/
│   ├── schema.sql              # criação do banco e das 13 tabelas (derivado da base fornecida)
│   ├── seed.sql                # dados fictícios (1.970 registros)
│   ├── consultas.sql           # 60 consultas numeradas e comentadas (mais as de apoio 21b e 44b)
│   └── views.sql               # as 6 views obrigatórias
├── docs/
│   ├── modelagem.md            # DER, modelo lógico, cardinalidades, 3FN, FULL JOIN, fan-out
│   ├── der.png / der.svg       # DER em imagem
│   └── evidencias_consultas.md # linhas retornadas e amostra de cada consulta
├── backend/                    # API REST (Express + mysql2)
│   ├── .env.example
│   ├── package.json
│   └── src/ (server.js, db.js, util.js, routes/*.js)
├── frontend/                   # HTML + Bootstrap + JavaScript + Chart.js (servido pelo Express)
└── README.md
```

## Requisitos

- MySQL **8.0.16 ou superior** (necessário para que as restrições `CHECK` sejam aplicadas; funções de janela e CTEs exigem 8.0)
- Node.js 18 ou superior
- Acesso à internet no navegador (Bootstrap e Chart.js são carregados por CDN)

## Como executar

**1. Criar o banco** (atenção: `schema.sql` recria o banco `smartcommerce` e apaga dados anteriores; use só em instância local de estudos).

```bash
mysql -u root -p < sql/schema.sql
mysql -u root -p < sql/seed.sql
mysql -u root -p < sql/views.sql
```

Pelo MySQL Workbench: abra e execute os três arquivos, nesta ordem.

**2. Criar um usuário próprio para a aplicação** (evita usar o `root` no `.env`):

```sql
CREATE USER 'smartcommerce'@'localhost' IDENTIFIED BY 'escolha_uma_senha';
GRANT SELECT, INSERT, UPDATE, DELETE ON smartcommerce.* TO 'smartcommerce'@'localhost';
```

**3. Configurar e iniciar o backend**

```bash
cd backend
cp .env.example .env        # edite DB_USER e DB_PASSWORD
npm install
npm start
```

**4. Abrir** <http://localhost:3000>. O Express serve o frontend e a API na mesma porta.

> O `.env` não deve ser versionado (já está no `.gitignore`). As credenciais só existem em variáveis de ambiente.

**5. Rodar as consultas:** abra `sql/consultas.sql` no Workbench e execute uma consulta por vez (a consulta 32 tem a cidade `'Joinville'` como parâmetro editável).

## Aplicação web

| Tela | O que faz |
|---|---|
| **Dashboard** | Totais de clientes, produtos e pedidos; faturamento, lucro bruto, ticket médio, pagamentos pendentes, saldo devedor e estoque crítico; gráficos de faturamento mensal, 10 produtos mais vendidos, faturamento por categoria e ranking de vendedores. |
| **Clientes** | Listagem com busca, cadastro, edição, exclusão respeitando a integridade (cliente com pedidos não é excluído), endereços (adicionar/remover), histórico de compras e total de compras. |
| **Produtos** | Listagem com filtro por categoria, cadastro/edição com categoria (inclusive criar nova) e **múltiplos fornecedores**, estoque (inicial, mínimo e entrada de reposição), histórico de vendas; exclusão só de produto nunca vendido. |
| **Pedidos** | Seleção de cliente e vendedor, inclusão de produtos, total calculado, pagamentos (à vista, parcelado, pago/pendente), baixa de estoque, detalhes (itens, pagamentos, movimentações), baixa de parcela pendente e filtros por período, cliente, vendedor e situação. |
| **Relatórios** | 14 relatórios SQL com filtros dinâmicos (período, cliente, produto, categoria, fornecedor, vendedor e situação de pagamento, conforme o relatório) e exportação CSV. |

### Onde a aplicação usa as 6 views

| View | Uso |
|---|---|
| `vw_relatorio_vendas` | KPIs de faturamento/lucro, gráficos mensal e por categoria, 9 relatórios |
| `vw_clientes_inativos` | KPI e relatório de clientes inativos |
| `vw_produtos_mais_vendidos` | Gráfico "10 mais vendidos" |
| `vw_estoque_critico` | KPI e relatório de estoque crítico |
| `vw_pagamentos_pendentes` | KPI e relatório de parcelas pendentes |
| `vw_desempenho_vendedores` | Ranking de vendedores no dashboard |

### Os 14 relatórios

Vendas detalhadas · Faturamento mensal · Faturamento por categoria · Faturamento por vendedor · Produtos mais vendidos · Clientes que mais compraram · Margem de lucro por produto · Pedidos e situação do pagamento · Saldo devedor por cliente · Pagamentos pendentes · Estoque crítico · Vendas por fornecedor · Clientes inativos · Produtos nunca vendidos.

## Decisões técnicas

- **Sem processamento no backend/frontend no lugar do SQL.** Somas, agrupamentos, rankings e JOINs são feitos pelo MySQL; o código só monta filtros e exibe.
- **Consultas parametrizadas.** Todo valor vindo do usuário entra por `?` (`pool.execute`/`query` com parâmetros). Nenhum filtro é concatenado no SQL; os trechos dinâmicos (cláusulas `WHERE`) vêm de listas fixas no código.
- **Sem duplicação de valores.** Itens e pagamentos são agregados por pedido antes do JOIN; fornecedores nunca entram numa soma de valor do pedido (detalhes em `docs/modelagem.md`, seção 7).
- **Transação no pedido.** `POST /api/pedidos` grava pedido, itens, pagamentos, saídas de estoque e baixa do saldo em uma transação; as linhas de produto/estoque são travadas (`FOR UPDATE`, em ordem de id) para evitar venda acima do estoque em pedidos simultâneos. Qualquer erro desfaz tudo.
- **Preço e custo vêm do banco**, não do navegador, e são gravados no item como valor histórico.
- **Regras de negócio** (faturamento, saldo devedor, lucro, estoque crítico) seguem o enunciado. Pedidos **sem nenhum pagamento registrado** contam como dívida integral no saldo devedor.
- **Escape de saída.** O frontend escapa todo texto vindo da API antes de inserir no HTML; o CSV neutraliza células que começam com `=`, `+`, `-` ou `@`.
- **Sem autenticação:** a aplicação foi pensada para uso local de estudo. Não exponha a porta em rede pública.
