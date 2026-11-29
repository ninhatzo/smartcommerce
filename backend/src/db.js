'use strict';
require('dotenv').config();
const mysql = require('mysql2/promise');

// Credenciais vêm exclusivamente de variáveis de ambiente (.env).
for (const k of ['DB_HOST', 'DB_USER', 'DB_NAME']) {
  if (!process.env[k]) {
    console.error(`Variável de ambiente ${k} não definida. Copie .env.example para .env.`);
    process.exit(1);
  }
}

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  decimalNumbers: true, // DECIMAL/SUM chegam como number, não string
  dateStrings: true,    // DATE chega como 'YYYY-MM-DD' (sem deslocamento de fuso)
});

module.exports = pool;
