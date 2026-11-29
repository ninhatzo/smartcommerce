# SmartCommerce — Modelagem de dados

Documento com DER, modelo lógico, justificativa de normalização (até a 3FN), cardinalidades, integridade referencial e a explicação do FULL OUTER JOIN no MySQL.

## 1. DER (diagrama entidade-relacionamento)

> Versão em imagem: `der.png` e `der.svg` (mesma pasta). O bloco abaixo é o código Mermaid. O GitHub renderiza automaticamente; para outros editores use <https://mermaid.live>.

```mermaid
erDiagram
    CLIENTES ||--o{ ENDERECOS : "possui"
    CLIENTES ||--o{ PEDIDOS : "realiza"
    FUNCIONARIOS ||--o{ PEDIDOS : "vende"
    CATEGORIAS ||--o{ PRODUTOS : "classifica"
    PRODUTOS ||--o{ PRODUTO_FORNECEDOR : ""
    FORNECEDORES ||--o{ PRODUTO_FORNECEDOR : ""
    PEDIDOS ||--|{ ITENS_PEDIDO : "contém"
    PRODUTOS ||--o{ ITENS_PEDIDO : "é vendido em"
    PEDIDOS ||--o{ PAGAMENTOS : "é pago por"
    PRODUTOS ||--o| ESTOQUE : "tem saldo"
    PRODUTOS ||--o{ MOVIMENTACOES_ESTOQUE : "movimenta"
    PEDIDOS |o--o{ MOVIMENTACOES_ESTOQUE : "gera saída"

    CLIENTES {
        int id PK
        varchar nome
        varchar email UK
    }
    ENDERECOS {
        int id PK
        int cliente_id FK
        varchar cidade
        char uf
        varchar logradouro
    }
    FUNCIONARIOS {
        int id PK
        varchar nome
    }
    CATEGORIAS {
        int id PK
        varchar nome UK
    }
    FORNECEDORES {
        int id PK
        varchar nome
    }
    PRODUTOS {
        int id PK
        int categoria_id FK
        varchar nome
        decimal preco
        decimal custo
    }
    PRODUTO_FORNECEDOR {
        int produto_id PK,FK
        int fornecedor_id PK,FK
    }
    PEDIDOS {
        int id PK
        int cliente_id FK
        int funcionario_id FK
        date data_pedido
    }
    ITENS_PEDIDO {
        int id PK
        int pedido_id FK
        int produto_id FK
        int quantidade
        decimal valor_unitario
        decimal custo_unitario
    }
    PAGAMENTOS {
        int id PK
        int pedido_id FK
        date data_pagamento
        decimal valor
        enum status
    }
    ESTOQUE {
        int produto_id PK,FK
        int quantidade
        int estoque_minimo
    }
    MOVIMENTACOES_ESTOQUE {
        int id PK
        int produto_id FK
        int pedido_id FK
        date data_movimentacao
        enum tipo
        int quantidade
    }
    CLIENTES_PROSPECTADOS {
        int id PK
        varchar nome
        varchar email UK
    }
```

`CLIENTES_PROSPECTADOS` fica isolada no diagrama de propósito: é uma lista externa, sem chave estrangeira, comparada com `clientes` apenas pelo e-mail.

## 2. Modelo lógico

Notação: **PK** chave primária, **FK** chave estrangeira, **UK** única, `?` aceita NULL.

| Tabela | Colunas | Restrições |
|---|---|---|
| clientes | **id**, nome, email | PK(id); UK(email) |
| enderecos | **id**, cliente_id, cidade, uf, logradouro | PK(id); FK(cliente_id → clientes) |
| funcionarios | **id**, nome | PK(id) |
| categorias | **id**, nome | PK(id); UK(nome) |
| fornecedores | **id**, nome | PK(id) |
| produtos | **id**, categoria_id, nome, preco, custo | PK(id); FK(categoria_id → categorias); CHECK(preco ≥ 0, custo ≥ 0) |
| produto_fornecedor | **produto_id**, **fornecedor_id** | PK composta; FK → produtos; FK → fornecedores |
| pedidos | **id**, cliente_id, funcionario_id, data_pedido | PK(id); FK → clientes; FK → funcionarios |
| itens_pedido | **id**, pedido_id, produto_id, quantidade, valor_unitario, custo_unitario | PK(id); FK → pedidos; FK → produtos; UK(pedido_id, produto_id); CHECK(quantidade > 0, valores ≥ 0) |
| pagamentos | **id**, pedido_id, data_pagamento?, valor, status | PK(id); FK → pedidos; CHECK(valor > 0); CHECK(PAGO ⇒ data preenchida; PENDENTE ⇒ data nula) |
| estoque | **produto_id**, quantidade, estoque_minimo | PK(produto_id) que também é FK → produtos; CHECK(≥ 0) |
| movimentacoes_estoque | **id**, produto_id, pedido_id?, data_movimentacao, tipo, quantidade | PK(id); FK → produtos; FK → pedidos (nula em entradas); CHECK(quantidade > 0) |
| clientes_prospectados | **id**, nome, email | PK(id); UK(email) |

## 3. Cardinalidades

| Relacionamento | Cardinalidade | Como é implementado |
|---|---|---|
| clientes — enderecos | 1:N | `enderecos.cliente_id` (clientes 1 a 10 têm dois endereços) |
| clientes — pedidos | 1:N | `pedidos.cliente_id` |
| funcionarios — pedidos | 1:N | `pedidos.funcionario_id` |
| categorias — produtos | 1:N | `produtos.categoria_id` |
| produtos — fornecedores | N:N | tabela associativa `produto_fornecedor` com PK composta |
| pedidos — itens_pedido | 1:N | `itens_pedido.pedido_id` (todo pedido tem ao menos um item) |
| pedidos — pagamentos | 1:N | `pagamentos.pedido_id` (pedidos 1 a 20 têm duas parcelas; 161 a 200 não têm pagamento) |
| produtos — itens_pedido | 1:N | `itens_pedido.produto_id` |
| produtos — estoque | 1:1 | `estoque.produto_id` é PK e FK ao mesmo tempo |
| produtos — movimentacoes_estoque | 1:N | `movimentacoes_estoque.produto_id` |
| pedidos — movimentacoes_estoque | 1:N (opcional) | `pedido_id` NULL nas entradas; preenchido nas saídas |

## 4. Normalização até a 3FN

**1FN — valores atômicos, sem grupos repetidos.**
O cliente pode ter vários endereços; em vez de colunas `endereco1`, `endereco2` ou um campo com lista, eles ficam em `enderecos` (1:N). O mesmo vale para os itens de um pedido (`itens_pedido`) e para as parcelas (`pagamentos`). Cidade, UF e logradouro são colunas separadas.

**2FN — nenhum atributo depende de parte de uma chave composta.**
As únicas chaves compostas são `produto_fornecedor` (que só tem os dois campos da chave, então não há atributo parcial) e a chave natural `(pedido_id, produto_id)` de `itens_pedido`, protegida por UK. Nessa tabela, `quantidade`, `valor_unitario` e `custo_unitario` dependem do par inteiro (o item de um produto em um pedido), e não só do produto ou só do pedido.

**3FN — nenhum atributo não-chave depende de outro atributo não-chave.**
- Dados do cliente, do vendedor e da data ficam em `clientes`, `funcionarios` e `pedidos`; o item não repete nome de cliente nem de produto.
- Nome da categoria fica só em `categorias`; `produtos` guarda apenas `categoria_id`.
- O N:N entre produtos e fornecedores é resolvido em `produto_fornecedor`, evitando repetir fornecedor em cada produto.
- **Valores derivados não são armazenados:** total do pedido, faturamento, lucro e saldo devedor são calculados por consulta (`SUM`, `JOIN`) e expostos em views. Guardar o total no pedido criaria dependência transitiva e risco de inconsistência.

**Decisões que parecem violar a 3FN, mas não violam:**
- `itens_pedido.valor_unitario` e `custo_unitario` repetem `produtos.preco` e `produtos.custo`. Isso é **histórico**, não redundância: o preço e o custo mudam com o tempo, e o item precisa guardar o valor praticado na venda. Por isso o lucro e a margem (consultas 35, 46, 47) usam o custo do item, e não o do cadastro.
- `estoque.quantidade` é um saldo que também pode ser obtido somando `movimentacoes_estoque` (entradas − saídas). Na base fornecida os dois coincidem para os 100 produtos. Mantém-se o saldo materializado por desempenho de leitura, e a aplicação atualiza saldo e movimentação **na mesma transação**, preservando a igualdade.
- `estoque` é 1:1 com `produtos`. Poderia ser fundido na tabela de produtos, mas ficou separado (como pede o enunciado) para isolar uma informação operacional que muda com frequência.

## 5. Integridade referencial

- Todas as FKs de relacionamento são `NOT NULL` (exceto `movimentacoes_estoque.pedido_id`, que é nula em entradas), então **não existem registros órfãos**: não há pedido sem cliente, item sem produto ou pagamento sem pedido.
- Como não há `ON DELETE CASCADE`, o MySQL **recusa a exclusão** de um cliente com pedidos ou endereços, e de um produto com itens, estoque ou movimentações. A aplicação trata esse erro (código 1451) e mostra uma mensagem; para o cliente, exclui os endereços e só então o cliente, e somente quando ele não tem pedidos.
- `CHECK` garante coerência de negócio: preços e custos ≥ 0, quantidade de item > 0, e a combinação `status`/`data_pagamento` do pagamento (PAGO exige data; PENDENTE exige data nula). Exigem MySQL 8.0.16+, que passou a aplicar `CHECK`.
- `UNIQUE(pedido_id, produto_id)` impede o mesmo produto duas vezes no mesmo pedido.

## 6. FULL OUTER JOIN no MySQL

O MySQL não tem `FULL OUTER JOIN`. O padrão usado nas consultas 21 a 25 é:

```sql
SELECT ... FROM A LEFT JOIN B ON A.chave = B.chave          -- tudo de A (com ou sem par)
UNION ALL
SELECT ... FROM A RIGHT JOIN B ON A.chave = B.chave
WHERE A.chave IS NULL;                                      -- só o que existe apenas em B
```

O `WHERE A.chave IS NULL` do segundo bloco remove as linhas que já têm correspondência e já vieram do primeiro bloco; sem ele, os pares seriam repetidos (e `UNION ALL` não elimina duplicatas).

**Por que algumas comparações não têm "órfãos" do lado direito:**

| Consulta | Lado esquerdo exclusivo | Lado direito exclusivo |
|---|---|---|
| 21 clientes × pedidos | 5 clientes sem pedido | vazio: `pedidos.cliente_id` é NOT NULL + FK |
| 22 produtos × itens | 15 produtos nunca vendidos | vazio: `itens_pedido.produto_id` é NOT NULL + FK |
| 23 funcionários × pedidos | 3 vendedores sem venda | vazio: `pedidos.funcionario_id` é NOT NULL + FK |
| 24 pedidos × pagamentos | 40 pedidos sem pagamento | vazio: `pagamentos.pedido_id` é NOT NULL + FK |
| 25 clientes × prospectados | 40 só clientes | **10 só prospectados** (não há FK entre as tabelas) |

Só a consulta 25 mostra os três grupos (somente clientes, somente prospectados e em ambas as origens: 40 + 10 + 10), porque compara duas listas independentes pelo e-mail.

## 7. Como evitar duplicação de valores (fan-out)

Ao juntar `itens_pedido` com `pagamentos` (ou com `produto_fornecedor`), cada item se repete para cada parcela (ou fornecedor), e uma soma do valor do pedido passa a ser multiplicada. Duas regras usadas em todo o projeto:

1. **Agregar o lado N antes do JOIN**, em tabela derivada ou CTE agrupada por `pedido_id` (consultas 28, 30, 49).
2. **Somar apenas a tabela que contém o valor** (`itens_pedido` para faturamento, `pagamentos` para recebimentos) e usar `COUNT(DISTINCT ...)` para contar pedidos, clientes ou produtos quando houver mais de um JOIN 1:N.

Exemplo: o pedido 1 vale R$ 4.752,00 e tem duas parcelas de R$ 2.376,00. Somar o total do pedido depois de juntar com as parcelas daria R$ 9.504,00.
