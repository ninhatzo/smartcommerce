'use strict';
// Central de relatórios: catálogo vindo da API, filtros dinâmicos e exportação CSV.
(() => {
  let raiz;
  let catalogo = [];
  let ultimo = null; // { titulo, rows } do último relatório gerado

  const FILTROS = {
    de: { label: 'De', tipo: 'date' },
    ate: { label: 'Até', tipo: 'date' },
    cliente_id: { label: 'Cliente', lista: 'clientes' },
    produto_id: { label: 'Produto', lista: 'produtos' },
    categoria_id: { label: 'Categoria', lista: 'categorias' },
    fornecedor_id: { label: 'Fornecedor', lista: 'fornecedores' },
    funcionario_id: { label: 'Vendedor', lista: 'funcionarios' },
    situacao: { label: 'Situação do pagamento', fixa: [['QUITADO', 'Quitado'], ['PARCIAL', 'Parcial'], ['PENDENTE', 'Pendente'], ['SEM_PAGAMENTO', 'Sem pagamento']] },
  };

  const rotulo = (k) => k.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
  const ehId = (k) => k === 'id' || k.endsWith('_id');
  const ehDinheiro = (k) => /(faturamento|valor|total|receita|lucro|saldo|pago|preco|custo|ticket|pendente)/.test(k);
  const ehPct = (k) => k.endsWith('_pct');

  function formatar(k, v) {
    if (v === null || v === undefined) return '';
    if (typeof v !== 'number') return /^\d{4}-\d{2}-\d{2}$/.test(v) ? SC.dataBR(v) : v;
    if (ehId(k)) return String(v);
    if (ehPct(k)) return `${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
    if (ehDinheiro(k)) return SC.brl(v);
    return SC.int(v);
  }

  function filtrosHtml(rel, lk) {
    return rel.filtros.map((k) => {
      const f = FILTROS[k];
      if (f.tipo === 'date') {
        return `<div class="col-6 col-md-3 col-xl-2"><label class="form-label small mb-0">${f.label}</label>
          <input type="date" class="form-control form-control-sm" data-filtro="${k}"></div>`;
      }
      const opcoes = f.fixa
        ? `<option value="">Todas</option>${f.fixa.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}`
        : SC.opts(lk[f.lista], '', 'Todos');
      return `<div class="col-12 col-md-4 col-xl-3"><label class="form-label small mb-0">${f.label}</label>
        <select class="form-select form-select-sm" data-filtro="${k}">${opcoes}</select></div>`;
    }).join('') || '<div class="col-12 text-muted small">Este relatório não tem filtros.</div>';
  }

  async function selecionar() {
    const lk = await SC.lookupsCarregar(true);
    const rel = catalogo.find((r) => r.id === raiz.querySelector('#rel-sel').value);
    raiz.querySelector('#rel-desc').textContent = rel.descricao;
    raiz.querySelector('#rel-filtros').innerHTML = filtrosHtml(rel, lk);
    raiz.querySelector('#rel-res').innerHTML = '';
    ultimo = null;
    raiz.querySelector('#rel-csv').disabled = true;
  }

  async function gerar() {
    const id = raiz.querySelector('#rel-sel').value;
    const q = new URLSearchParams();
    raiz.querySelectorAll('[data-filtro]').forEach((i) => { if (i.value) q.set(i.dataset.filtro, i.value); });
    const r = await SC.api(`/api/relatorios/${id}?${q}`);
    ultimo = r;
    const cols = r.rows.length ? Object.keys(r.rows[0]) : [];
    raiz.querySelector('#rel-res').innerHTML = `
      <div class="small text-muted mb-1">${SC.int(r.rows.length)} linha(s)</div>
      ${SC.tabela(cols.map((k) => ({
        k, label: rotulo(k), cls: typeof r.rows[0][k] === 'number' && !ehId(k) ? 'num' : '', fmt: (v) => formatar(k, v),
      })), r.rows, 'Nenhum dado para os filtros informados.')}`;
    raiz.querySelector('#rel-csv').disabled = !r.rows.length;
  }

  function exportarCsv() {
    if (!ultimo || !ultimo.rows.length) return;
    const cols = Object.keys(ultimo.rows[0]);
    const cel = (v) => {
      let s = v === null || v === undefined ? '' : typeof v === 'number' ? String(v).replace('.', ',') : String(v);
      if (/^[=+\-@]/.test(s) && typeof v !== 'number') s = `'${s}`; // evita injeção de fórmula no Excel
      return `"${s.replace(/"/g, '""')}"`;
    };
    const linhas = [cols.map(rotulo).map(cel).join(';'), ...ultimo.rows.map((r) => cols.map((c) => cel(r[c])).join(';'))];
    const blob = new Blob(['﻿' + linhas.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${ultimo.id}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  SC.views.relatorios = {
    async load(el) {
      raiz = el;
      if (!el.dataset.pronto) {
        el.dataset.pronto = '1';
        catalogo = await SC.api('/api/relatorios');
        el.innerHTML = `
          <h1 class="h4 mb-3">Central de relatórios</h1>
          <div class="card border-0 shadow-sm mb-3"><div class="card-body">
            <div class="row g-2 align-items-end mb-2">
              <div class="col-md-6"><label class="form-label small mb-0">Relatório</label>
                <select class="form-select" id="rel-sel">${catalogo.map((r) => `<option value="${r.id}">${SC.esc(r.titulo)}</option>`).join('')}</select></div>
              <div class="col-md-6 d-flex gap-2">
                <button class="btn btn-primary" id="rel-gerar">Gerar relatório</button>
                <button class="btn btn-outline-secondary" id="rel-csv" disabled>Exportar CSV</button>
              </div>
            </div>
            <div class="small text-muted mb-3" id="rel-desc"></div>
            <div class="row g-2" id="rel-filtros"></div>
          </div></div>
          <div id="rel-res"></div>`;
        el.querySelector('#rel-sel').addEventListener('change', () => SC.run(selecionar));
        el.querySelector('#rel-gerar').addEventListener('click', () => SC.run(gerar));
        el.querySelector('#rel-csv').addEventListener('click', exportarCsv);
      }
      await selecionar();
    },
  };
})();
