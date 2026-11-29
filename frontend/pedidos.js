'use strict';
// Gestão de pedidos: listagem com filtros, novo pedido (itens + pagamentos),
// detalhes e baixa de parcelas. A gravação é feita numa transação no backend.
(() => {
  let raiz;

  async function listar() {
    const q = new URLSearchParams();
    for (const k of ['de', 'ate', 'cliente_id', 'funcionario_id', 'situacao']) {
      const v = raiz.querySelector(`#pd-${k}`).value;
      if (v) q.set(k, v);
    }
    const rows = await SC.api(`/api/pedidos?${q}`);
    raiz.querySelector('#pd-lista').innerHTML = SC.tabela([
      { k: 'pedido_id', label: '#' },
      { k: 'data_pedido', label: 'Data', fmt: SC.dataBR },
      { k: 'cliente', label: 'Cliente' },
      { k: 'vendedor', label: 'Vendedor' },
      { k: 'qtd_itens', label: 'Itens', cls: 'num', fmt: SC.int },
      { k: 'total_pedido', label: 'Total', cls: 'num', fmt: SC.brl },
      { k: 'pago', label: 'Pago', cls: 'num', fmt: SC.brl },
      { k: 'saldo', label: 'Saldo', cls: 'num', fmt: SC.brl },
      { k: 'situacao', label: 'Situação', html: true, fmt: SC.sit },
      { k: 'pedido_id', label: '', cls: 'num', html: true,
        fmt: (id) => `<button class="btn btn-sm btn-outline-primary" data-id="${id}">Detalhes</button>` },
    ], rows, 'Nenhum pedido para os filtros informados.');
  }

  async function detalhes(id) {
    const p = await SC.api(`/api/pedidos/${id}`);
    const m = SC.modal({
      title: `Pedido #${p.pedido_id}`,
      size: 'modal-lg',
      body: `
        <div class="row g-2 mb-3">
          <div class="col-md-4"><strong>Cliente:</strong> ${SC.esc(p.cliente)}</div>
          <div class="col-md-4"><strong>Vendedor:</strong> ${SC.esc(p.vendedor)}</div>
          <div class="col-md-4"><strong>Data:</strong> ${SC.dataBR(p.data_pedido)}</div>
          <div class="col-md-4"><strong>Total:</strong> ${SC.brl(p.total_pedido)}</div>
          <div class="col-md-4"><strong>Pago:</strong> ${SC.brl(p.pago)}</div>
          <div class="col-md-4"><strong>Saldo:</strong> ${SC.brl(p.saldo)} ${SC.sit(p.situacao)}</div>
        </div>
        <h6>Itens</h6>
        ${SC.tabela([
          { k: 'produto', label: 'Produto' },
          { k: 'categoria', label: 'Categoria' },
          { k: 'quantidade', label: 'Qtd.', cls: 'num', fmt: SC.int },
          { k: 'valor_unitario', label: 'Unitário', cls: 'num', fmt: SC.brl },
          { k: 'total_item', label: 'Total', cls: 'num', fmt: SC.brl },
          { k: 'lucro_item', label: 'Lucro bruto', cls: 'num', fmt: SC.brl },
        ], p.itens)}
        <h6 class="mt-3">Pagamentos</h6>
        ${SC.tabela([
          { k: 'id', label: '#' },
          { k: 'valor', label: 'Valor', cls: 'num', fmt: SC.brl },
          { k: 'status', label: 'Status', html: true, fmt: SC.sit },
          { k: 'data_pagamento', label: 'Data', fmt: (v) => (v ? SC.dataBR(v) : '—') },
          { k: 'id', label: '', cls: 'num', html: true,
            fmt: (pid, r) => (r.status === 'PENDENTE' ? `<button class="btn btn-sm btn-outline-success" data-pagar="${pid}">Marcar como pago</button>` : '') },
        ], p.pagamentos, 'Nenhum pagamento registrado para este pedido (o valor inteiro está em aberto).')}
        <h6 class="mt-3">Movimentações de estoque</h6>
        ${SC.tabela([
          { k: 'data_movimentacao', label: 'Data', fmt: SC.dataBR },
          { k: 'produto', label: 'Produto' },
          { k: 'tipo', label: 'Tipo' },
          { k: 'quantidade', label: 'Qtd.', cls: 'num', fmt: SC.int },
        ], p.movimentacoes)}`,
      buttons: [{ label: 'Fechar', onClick: (mm) => mm.hide() }],
    });
    m.el.addEventListener('click', (ev) => {
      const pg = ev.target.dataset.pagar;
      if (!pg) return;
      SC.run(async () => {
        await SC.api(`/api/pedidos/${id}/pagamentos/${pg}/pagar`, { method: 'PATCH', body: {} });
        SC.toast('Pagamento baixado.');
        m.hide();
        listar();
        detalhes(id);
      });
    });
  }

  // Divide o total em N parcelas em centavos (o resto vai para a última).
  function parcelas(totalCents, n) {
    const base = Math.floor(totalCents / n);
    return Array.from({ length: n }, (_, i) => (i === n - 1 ? totalCents - base * (n - 1) : base) / 100);
  }

  async function novo() {
    const lk = await SC.lookupsCarregar(true);
    const itens = new Map(); // produto_id -> quantidade
    const preco = (pid) => lk.produtos.find((p) => p.id === pid);

    const m = SC.modal({
      title: 'Novo pedido',
      size: 'modal-xl',
      body: `<form id="f-ped" novalidate>
        <div class="row g-3 mb-3">
          <div class="col-md-5"><label class="form-label">Cliente</label>
            <select class="form-select" name="cliente_id" required>${SC.opts(lk.clientes, '', 'Selecione…')}</select></div>
          <div class="col-md-4"><label class="form-label">Vendedor</label>
            <select class="form-select" name="funcionario_id" required>${SC.opts(lk.funcionarios, '', 'Selecione…')}</select></div>
          <div class="col-md-3"><label class="form-label">Data</label>
            <input type="date" class="form-control" name="data_pedido" required value="${SC.hoje()}"></div>
        </div>
        <h6>Produtos</h6>
        <div class="row g-2 mb-2">
          <div class="col-md-7"><select class="form-select" id="np-prod">
            ${SC.opts(lk.produtos, '', 'Selecione um produto…', (p) => `${p.nome} — ${SC.brl(p.preco)} — estoque ${p.estoque ?? 0}`)}</select></div>
          <div class="col-md-2"><input type="number" min="1" value="1" class="form-control" id="np-qtd"></div>
          <div class="col-md-3 d-grid"><button type="button" class="btn btn-outline-primary" id="np-add">Adicionar item</button></div>
        </div>
        <div id="np-itens" class="mb-3"></div>
        <h6>Pagamento</h6>
        <div class="row g-2 align-items-end">
          <div class="col-md-6"><select class="form-select" id="np-modo">
            <option value="avista_pendente">À vista — pendente</option>
            <option value="avista_pago">À vista — pago hoje</option>
            <option value="parcelado_pendente">Parcelado — todas pendentes</option>
            <option value="parcelado_1paga">Parcelado — 1ª paga, demais pendentes</option>
            <option value="nenhum">Sem pagamento registrado</option>
          </select></div>
          <div class="col-md-3" id="np-parc-box" hidden><label class="form-label small mb-0">Parcelas</label>
            <input type="number" min="2" max="12" value="2" class="form-control" id="np-parc"></div>
        </div>
        <div class="form-text">O preço de cada item é o do cadastro e é gravado no pedido como valor histórico. O estoque é baixado ao salvar.</div>
      </form>`,
      buttons: [
        { label: 'Cancelar', cls: 'btn-outline-secondary', onClick: (mm) => mm.hide() },
        {
          label: 'Salvar pedido',
          cls: 'btn-primary',
          onClick: async (mm) => {
            const f = mm.q('#f-ped');
            if (!f.reportValidity()) return;
            if (!itens.size) throw new Error('Inclua ao menos um produto no pedido.');
            const totalCents = [...itens].reduce((s, [pid, q]) => s + Math.round(preco(pid).preco * 100) * q, 0);
            const modo = mm.q('#np-modo').value;
            const hoje = f.data_pedido.value;
            let pagamentos = [];
            if (modo === 'avista_pendente') pagamentos = [{ valor: totalCents / 100, status: 'PENDENTE' }];
            if (modo === 'avista_pago') pagamentos = [{ valor: totalCents / 100, status: 'PAGO', data_pagamento: hoje }];
            if (modo.startsWith('parcelado')) {
              const n = Number(mm.q('#np-parc').value);
              if (!Number.isInteger(n) || n < 2 || n > 12) throw new Error('Informe de 2 a 12 parcelas.');
              pagamentos = parcelas(totalCents, n).map((valor, i) => (
                modo === 'parcelado_1paga' && i === 0
                  ? { valor, status: 'PAGO', data_pagamento: hoje }
                  : { valor, status: 'PENDENTE' }));
            }
            const r = await SC.api('/api/pedidos', {
              method: 'POST',
              body: {
                cliente_id: f.cliente_id.value,
                funcionario_id: f.funcionario_id.value,
                data_pedido: f.data_pedido.value,
                itens: [...itens].map(([produto_id, quantidade]) => ({ produto_id, quantidade })),
                pagamentos,
              },
            });
            SC.lookups = null;
            mm.hide();
            SC.toast(`Pedido #${r.id} criado — total ${SC.brl(r.total)}.`);
            listar();
          },
        },
      ],
    });

    const pintar = () => {
      const linhas = [...itens].map(([pid, q]) => {
        const p = preco(pid);
        return { pid, produto: p.nome, q, unit: p.preco, total: p.preco * q, estoque: p.estoque ?? 0 };
      });
      const total = linhas.reduce((s, l) => s + l.total, 0);
      m.q('#np-itens').innerHTML = linhas.length
        ? `<div class="table-wrap bg-white rounded border"><table class="table table-sm align-middle mb-0">
            <thead><tr><th>Produto</th><th class="num">Qtd.</th><th class="num">Unitário</th><th class="num">Total</th><th></th></tr></thead>
            <tbody>${linhas.map((l) => `<tr>
              <td>${SC.esc(l.produto)}${l.q > l.estoque ? ` <span class="badge text-bg-danger">estoque ${l.estoque}</span>` : ''}</td>
              <td class="num">${SC.int(l.q)}</td><td class="num">${SC.brl(l.unit)}</td><td class="num">${SC.brl(l.total)}</td>
              <td class="num"><button type="button" class="btn btn-sm btn-outline-danger" data-rm="${l.pid}">Remover</button></td></tr>`).join('')}
            </tbody><tfoot><tr><th colspan="3" class="num">Total do pedido</th><th class="num">${SC.brl(total)}</th><th></th></tr></tfoot></table></div>`
        : '<div class="text-muted small">Nenhum item adicionado.</div>';
    };
    pintar();

    m.q('#np-add').addEventListener('click', () => SC.run(async () => {
      const pid = Number(m.q('#np-prod').value);
      const q = Number(m.q('#np-qtd').value);
      if (!pid) throw new Error('Selecione um produto.');
      if (!Number.isInteger(q) || q < 1) throw new Error('Quantidade deve ser um inteiro maior que zero.');
      itens.set(pid, (itens.get(pid) || 0) + q);
      pintar();
    }));
    m.q('#np-itens').addEventListener('click', (ev) => {
      const pid = ev.target.dataset.rm;
      if (pid) { itens.delete(Number(pid)); pintar(); }
    });
    m.q('#np-modo').addEventListener('change', (ev) => { m.q('#np-parc-box').hidden = !ev.target.value.startsWith('parcelado'); });
  }

  SC.views.pedidos = {
    async load(el) {
      raiz = el;
      const lk = await SC.lookupsCarregar(true);
      if (!el.dataset.pronto) {
        el.dataset.pronto = '1';
        el.innerHTML = `
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h1 class="h4 mb-0">Pedidos</h1>
            <button class="btn btn-primary" id="pd-novo">Novo pedido</button>
          </div>
          <div class="row g-2 mb-3">
            <div class="col-6 col-md-2"><input type="date" class="form-control" id="pd-de" title="De"></div>
            <div class="col-6 col-md-2"><input type="date" class="form-control" id="pd-ate" title="Até"></div>
            <div class="col-md-3"><select class="form-select" id="pd-cliente_id"></select></div>
            <div class="col-md-3"><select class="form-select" id="pd-funcionario_id"></select></div>
            <div class="col-md-2"><select class="form-select" id="pd-situacao">
              <option value="">Qualquer situação</option><option value="QUITADO">Quitado</option><option value="PARCIAL">Parcial</option>
              <option value="PENDENTE">Pendente</option><option value="SEM_PAGAMENTO">Sem pagamento</option></select></div>
          </div>
          <div id="pd-lista"></div>`;
        el.querySelector('#pd-novo').addEventListener('click', () => SC.run(novo));
        el.querySelectorAll('.row.g-2 input, .row.g-2 select').forEach((i) => i.addEventListener('change', () => SC.run(listar)));
        el.querySelector('#pd-lista').addEventListener('click', (ev) => {
          const b = ev.target.closest('button[data-id]');
          if (b) SC.run(() => detalhes(b.dataset.id));
        });
      }
      const c = el.querySelector('#pd-cliente_id');
      const f = el.querySelector('#pd-funcionario_id');
      c.innerHTML = SC.opts(lk.clientes, c.value, 'Todos os clientes');
      f.innerHTML = SC.opts(lk.funcionarios, f.value, 'Todos os vendedores');
      await listar();
    },
  };
})();
