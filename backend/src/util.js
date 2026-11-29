'use strict';

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Encaminha erros de handlers async para o middleware de erro do Express.
const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const isInt = (v) => Number.isInteger(Number(v)) && String(v).trim() !== '';

function id(v, nome = 'id') {
  if (!isInt(v) || Number(v) <= 0) throw new HttpError(400, `${nome} inválido.`);
  return Number(v);
}

function optId(v, nome) {
  return v === undefined || v === null || v === '' ? null : id(v, nome);
}

function date(v, nome = 'data') {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v)) || Number.isNaN(Date.parse(v))) {
    throw new HttpError(400, `${nome} deve estar no formato AAAA-MM-DD.`);
  }
  return String(v);
}

function optDate(v, nome) {
  return v === undefined || v === null || v === '' ? null : date(v, nome);
}

function text(v, nome, max) {
  const s = String(v ?? '').trim();
  if (!s) throw new HttpError(400, `${nome} é obrigatório.`);
  if (s.length > max) throw new HttpError(400, `${nome} deve ter no máximo ${max} caracteres.`);
  return s;
}

function money(v, nome) {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) throw new HttpError(400, `${nome} deve ser um número maior ou igual a zero.`);
  return Math.round(n * 100) / 100;
}

function posInt(v, nome, min = 1) {
  if (!isInt(v) || Number(v) < min) throw new HttpError(400, `${nome} deve ser um inteiro maior ou igual a ${min}.`);
  return Number(v);
}

const toCents = (n) => Math.round(Number(n) * 100);

// Data local de hoje em AAAA-MM-DD (evita o deslocamento do toISOString em UTC).
function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// Fragmentos SQL compartilhados. Itens e pagamentos são agregados POR PEDIDO
// antes do JOIN, para nunca multiplicar o valor do pedido pelas parcelas.
const PEDIDOS_FIN = `
  SELECT p.id AS pedido_id, p.data_pedido, p.cliente_id, p.funcionario_id,
         t.qtd_itens, t.total_pedido,
         COALESCE(pg.pago, 0) AS pago,
         COALESCE(pg.pendente, 0) AS pendente,
         t.total_pedido - COALESCE(pg.pago, 0) AS saldo,
         CASE
           WHEN pg.pedido_id IS NULL THEN 'SEM_PAGAMENTO'
           WHEN pg.pago >= t.total_pedido THEN 'QUITADO'
           WHEN pg.pago > 0 THEN 'PARCIAL'
           ELSE 'PENDENTE'
         END AS situacao
  FROM pedidos p
  INNER JOIN (SELECT pedido_id, SUM(quantidade) AS qtd_itens,
                     SUM(quantidade * valor_unitario) AS total_pedido
              FROM itens_pedido GROUP BY pedido_id) t ON t.pedido_id = p.id
  LEFT JOIN (SELECT pedido_id,
                    SUM(CASE WHEN status = 'PAGO' THEN valor ELSE 0 END) AS pago,
                    SUM(CASE WHEN status = 'PENDENTE' THEN valor ELSE 0 END) AS pendente
             FROM pagamentos GROUP BY pedido_id) pg ON pg.pedido_id = p.id`;

const SITUACOES = ['QUITADO', 'PARCIAL', 'PENDENTE', 'SEM_PAGAMENTO'];

module.exports = {
  HttpError, ah, id, optId, date, optDate, text, money, posInt, toCents, today,
  PEDIDOS_FIN, SITUACOES,
};
