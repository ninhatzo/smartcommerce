'use strict';
// Núcleo do frontend: utilitários, chamadas à API, modais e navegação.
const SC = { views: {}, lookups: null };

SC.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
SC.brl = (n) => Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
SC.int = (n) => Number(n || 0).toLocaleString('pt-BR');
SC.dataBR = (s) => (s ? String(s).split('-').reverse().join('/') : '');
SC.hoje = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

// Todas as chamadas passam por aqui. Erros da API viram Error com a mensagem em português.
SC.api = async (url, { method = 'GET', body } = {}) => {
  const res = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  let data = null;
  try { data = await res.json(); } catch (_) { /* resposta sem corpo */ }
  if (!res.ok) throw new Error((data && data.erro) || `Erro ${res.status} ao chamar a API.`);
  return data;
};

SC.toast = (msg, tipo = 'success') => {
  const el = document.createElement('div');
  el.className = `toast align-items-center text-bg-${tipo} border-0`;
  el.setAttribute('role', 'alert');
  el.innerHTML = `<div class="d-flex"><div class="toast-body">${SC.esc(msg)}</div>
    <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Fechar"></button></div>`;
  document.getElementById('toasts').appendChild(el);
  const t = new bootstrap.Toast(el, { delay: tipo === 'danger' ? 7000 : 3500 });
  el.addEventListener('hidden.bs.toast', () => el.remove());
  t.show();
};

// Executa uma ação e mostra o erro em toast, sem quebrar a tela.
SC.run = async (fn) => {
  try { return await fn(); } catch (e) { SC.toast(e.message, 'danger'); return undefined; }
};

// Modal genérico. `body` é HTML (quem chama deve escapar valores com SC.esc).
SC.modal = ({ title, body, size = '', buttons = [] }) => {
  const el = document.createElement('div');
  el.className = 'modal fade';
  el.tabIndex = -1;
  el.innerHTML = `<div class="modal-dialog modal-dialog-scrollable ${size}"><div class="modal-content">
    <div class="modal-header"><h5 class="modal-title">${SC.esc(title)}</h5>
      <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Fechar"></button></div>
    <div class="modal-body">${body}</div><div class="modal-footer"></div></div></div>`;
  const m = new bootstrap.Modal(el);
  m.el = el;
  m.q = (sel) => el.querySelector(sel);
  const footer = el.querySelector('.modal-footer');
  for (const b of buttons) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `btn ${b.cls || 'btn-secondary'}`;
    btn.textContent = b.label;
    btn.addEventListener('click', () => SC.run(() => b.onClick(m)));
    footer.appendChild(btn);
  }
  document.getElementById('modais').appendChild(el);
  el.addEventListener('hidden.bs.modal', () => { m.dispose(); el.remove(); });
  m.show();
  return m;
};

SC.confirmar = (mensagem, onOk, rotulo = 'Excluir') => SC.modal({
  title: 'Confirmação',
  body: `<p class="mb-0">${SC.esc(mensagem)}</p>`,
  buttons: [
    { label: 'Cancelar', cls: 'btn-outline-secondary', onClick: (m) => m.hide() },
    { label: rotulo, cls: 'btn-danger', onClick: async (m) => { await onOk(); m.hide(); } },
  ],
});

SC.lookupsCarregar = async (forcar = false) => {
  if (!SC.lookups || forcar) SC.lookups = await SC.api('/api/lookups');
  return SC.lookups;
};

// <option> a partir de uma lista [{id, nome}].
SC.opts = (lista, selecionado, placeholder, rotulo = (x) => x.nome) => {
  const ph = placeholder !== undefined ? `<option value="">${SC.esc(placeholder)}</option>` : '';
  return ph + lista.map((x) => `<option value="${x.id}" ${String(x.id) === String(selecionado) ? 'selected' : ''}>${SC.esc(rotulo(x))}</option>`).join('');
};

const SIT = {
  QUITADO: ['success', 'Quitado'],
  PARCIAL: ['warning', 'Parcial'],
  PENDENTE: ['danger', 'Pendente'],
  SEM_PAGAMENTO: ['secondary', 'Sem pagamento'],
  PAGO: ['success', 'Pago'],
};
SC.sit = (s) => {
  const [cor, txt] = SIT[s] || ['secondary', s];
  return `<span class="badge text-bg-${cor} badge-sit">${SC.esc(txt)}</span>`;
};

// Tabela HTML. cols: [{ k, label, fmt?, cls?, html? }]. Valores são escapados,
// exceto quando a coluna tem html:true (para badges/botões montados no código).
SC.tabela = (cols, rows, vazio = 'Nenhum registro encontrado.') => {
  if (!rows.length) return `<div class="text-muted p-3">${SC.esc(vazio)}</div>`;
  const th = cols.map((c) => `<th class="${c.cls || ''}">${SC.esc(c.label)}</th>`).join('');
  const tr = rows.map((r) => `<tr>${cols.map((c) => {
    const v = c.fmt ? c.fmt(r[c.k], r) : r[c.k];
    return `<td class="${c.cls || ''}">${c.html ? v : SC.esc(v)}</td>`;
  }).join('')}</tr>`).join('');
  return `<div class="table-wrap bg-white rounded border"><table class="table table-sm table-hover align-middle mb-0">
    <thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></div>`;
};

// Navegação entre telas.
SC.mostrar = async (nome) => {
  if (!SC.views[nome]) nome = 'dashboard';
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('d-none', v.id !== `view-${nome}`));
  document.querySelectorAll('#tabs .nav-link').forEach((a) => a.classList.toggle('active', a.dataset.view === nome));
  await SC.run(() => SC.views[nome].load(document.getElementById(`view-${nome}`)));
};

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('#tabs .nav-link').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    history.replaceState(null, '', `#${a.dataset.view}`);
    SC.mostrar(a.dataset.view);
    const menu = document.getElementById('menu');
    if (menu.classList.contains('show')) bootstrap.Collapse.getInstance(menu)?.hide();
  }));
  SC.mostrar(location.hash.replace('#', '') || 'dashboard');
});
