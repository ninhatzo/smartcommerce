'use strict';
const path = require('path');
const express = require('express');
const pool = require('./db');
const { HttpError } = require('./util');

const app = express();
app.use(express.json({ limit: '1mb' }));

app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/clientes', require('./routes/clientes'));
app.use('/api/produtos', require('./routes/produtos'));
app.use('/api/pedidos', require('./routes/pedidos'));
app.use('/api/relatorios', require('./routes/relatorios'));
app.use('/api', require('./routes/lookups'));

app.use('/api', (req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }));

// Frontend estático (pasta ../../frontend).
app.use(express.static(path.join(__dirname, '..', '..', 'frontend')));

// Tratamento central de erros: erros de negócio (HttpError) e de integridade do MySQL.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ erro: err.message });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ erro: 'JSON inválido.' });
  if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ erro: 'Registro duplicado.' });
  if (err.code === 'ER_ROW_IS_REFERENCED_2') {
    return res.status(409).json({ erro: 'Registro em uso por outros dados e não pode ser excluído.' });
  }
  if (err.code === 'ER_NO_REFERENCED_ROW_2') return res.status(422).json({ erro: 'Referência inexistente.' });
  console.error(err);
  res.status(500).json({ erro: 'Erro interno do servidor.' });
});

const port = Number(process.env.PORT || 3000);
pool.query('SELECT 1')
  .then(() => app.listen(port, () => console.log(`SmartCommerce em http://localhost:${port}`)))
  .catch((e) => {
    console.error('Não foi possível conectar ao MySQL:', e.message);
    process.exit(1);
  });
