-- SmartCommerce | MySQL 8.0.16+ | base didática, dados fictícios

-- Execute em uma instância de estudos. O script recria as tabelas abaixo e APAGA seus dados.

CREATE DATABASE IF NOT EXISTS smartcommerce CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE smartcommerce;

SET NAMES utf8mb4;

DROP TABLE IF EXISTS clientes_prospectados;

DROP TABLE IF EXISTS movimentacoes_estoque;

DROP TABLE IF EXISTS estoque;

DROP TABLE IF EXISTS pagamentos;

DROP TABLE IF EXISTS itens_pedido;

DROP TABLE IF EXISTS pedidos;

DROP TABLE IF EXISTS produto_fornecedor;

DROP TABLE IF EXISTS produtos;

DROP TABLE IF EXISTS fornecedores;

DROP TABLE IF EXISTS categorias;

DROP TABLE IF EXISTS funcionarios;

DROP TABLE IF EXISTS enderecos;

DROP TABLE IF EXISTS clientes;

CREATE TABLE clientes (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nome VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE enderecos (
  id INT PRIMARY KEY AUTO_INCREMENT,
  cliente_id INT NOT NULL,
  cidade VARCHAR(80) NOT NULL,
  uf CHAR(2) NOT NULL,
  logradouro VARCHAR(150) NOT NULL,
  FOREIGN KEY (cliente_id) REFERENCES clientes(id)
) ENGINE=InnoDB;

CREATE TABLE funcionarios (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nome VARCHAR(100) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE categorias (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nome VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE fornecedores (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nome VARCHAR(100) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE produtos (
  id INT PRIMARY KEY AUTO_INCREMENT,
  categoria_id INT NOT NULL,
  nome VARCHAR(100) NOT NULL,
  preco DECIMAL(12,2) NOT NULL CHECK (preco >= 0),
  custo DECIMAL(12,2) NOT NULL CHECK (custo >= 0),
  FOREIGN KEY (categoria_id) REFERENCES categorias(id)
) ENGINE=InnoDB;

CREATE TABLE produto_fornecedor (
  produto_id INT NOT NULL,
  fornecedor_id INT NOT NULL,
  PRIMARY KEY (produto_id,
  fornecedor_id),
  FOREIGN KEY (produto_id) REFERENCES produtos(id),
  FOREIGN KEY (fornecedor_id) REFERENCES fornecedores(id)
) ENGINE=InnoDB;

CREATE TABLE pedidos (
  id INT PRIMARY KEY AUTO_INCREMENT,
  cliente_id INT NOT NULL,
  funcionario_id INT NOT NULL,
  data_pedido DATE NOT NULL,
  FOREIGN KEY (cliente_id) REFERENCES clientes(id),
  FOREIGN KEY (funcionario_id) REFERENCES funcionarios(id)
) ENGINE=InnoDB;

CREATE TABLE itens_pedido (
  id INT PRIMARY KEY AUTO_INCREMENT,
  pedido_id INT NOT NULL,
  produto_id INT NOT NULL,
  quantidade INT NOT NULL CHECK (quantidade > 0),
  valor_unitario DECIMAL(12,2) NOT NULL CHECK (valor_unitario >= 0),
  custo_unitario DECIMAL(12,2) NOT NULL CHECK (custo_unitario >= 0),
  FOREIGN KEY (pedido_id) REFERENCES pedidos(id),
  FOREIGN KEY (produto_id) REFERENCES produtos(id),
  UNIQUE (pedido_id,
  produto_id)
) ENGINE=InnoDB;

CREATE TABLE pagamentos (
  id INT PRIMARY KEY AUTO_INCREMENT,
  pedido_id INT NOT NULL,
  data_pagamento DATE NULL,
  valor DECIMAL(12,2) NOT NULL CHECK (valor > 0),
  status ENUM('PAGO','PENDENTE') NOT NULL,
  FOREIGN KEY (pedido_id) REFERENCES pedidos(id),
  CHECK ((status = 'PAGO' AND data_pagamento IS NOT NULL) OR (status = 'PENDENTE' AND data_pagamento IS NULL))
) ENGINE=InnoDB;

CREATE TABLE estoque (
  produto_id INT PRIMARY KEY,
  quantidade INT NOT NULL CHECK (quantidade >= 0),
  estoque_minimo INT NOT NULL CHECK (estoque_minimo >= 0),
  FOREIGN KEY (produto_id) REFERENCES produtos(id)
) ENGINE=InnoDB;

CREATE TABLE movimentacoes_estoque (
  id INT PRIMARY KEY AUTO_INCREMENT,
  produto_id INT NOT NULL,
  pedido_id INT NULL,
  data_movimentacao DATE NOT NULL,
  tipo ENUM('ENTRADA','SAIDA') NOT NULL,
  quantidade INT NOT NULL CHECK (quantidade > 0),
  FOREIGN KEY (produto_id) REFERENCES produtos(id),
  FOREIGN KEY (pedido_id) REFERENCES pedidos(id)
) ENGINE=InnoDB;

CREATE TABLE clientes_prospectados (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nome VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE
) ENGINE=InnoDB;
