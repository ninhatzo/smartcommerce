'use strict';
// Gestão de produtos: listagem, cadastro/edição (categoria, fornecedores, estoque),
// entrada de estoque, exclusão e histórico de vendas.
(() => {
  let raiz;

  async function listar() {
    const busca = raiz.querySelector('#pr-busca').value.trim();
    const cat = raiz.querySelector('#pr-cat').value;
    const q = new URLSearchParams();
    if (busca) q.set('busca', busca);
    if (cat) q.set('categoria_id', cat);
    const rows = await SC.api(`/api/produtos?${q}`);
    raiz.querySelector('#pr-lista').innerHTML = SC.tabela([
      { k: 'id', label: '#' },
      { k: 'nome', label: 'Produto' },
      { k: 'categoria', label: 'Categoria' },
      { k: 'preco', label: 'Preço', cls: 'num', fmt: SC.brl },
      { k: 'estoque', label: 'Estoque', cls: 'num', html: true,
        fmt: (v, r) => (r.estoque_critico ? `<span class="badge text-bg-danger">${SC.int(v)} (crítico)</span>` : SC.int(v)) },
      { k: 'fornecedores', label: 'Fornecedores' },
      { k: 'unidades_vendidas', label: 'Vendidas', cls: 'num', fmt: SC.int },
      { k: 'id', label: '', cls: 'num', html: true, fmt: (id) => `
        <button class="btn btn-sm btn-outline-primary" data-a="det" data-id="${id}">Detalhes</button>
        <button class="btn btn-sm btn-outline-secondary" data-a="edit" data-id="${id}">Editar</button>
        <button class="btn btn-sm btn-outline-danger" data-a="del" data-id="${id}">Excluir</button>` },
    ], rows);
  }

  async function detalhes(id) {
    const p = await SC.api(`/api/produtos/${id}`);
    const m = SC.modal({
      title: p.nome,
      size: 'modal-lg',
      body: `
        <div class="row g-3 mb-3">
          <div class="col-md-4"><strong>Categoria:</strong> ${SC.esc(p.categoria)}</div>
          <div class="col-md-4"><strong>Preço:</strong> ${SC.brl(p.preco)} <span class="text-muted">(custo ${SC.brl(p.custo)})</span></div>
          <div class="col-md-4"><strong>Estoque:</strong> ${SC.int(p.estoque)} <span class="text-muted">(mín. ${SC.int(p.estoque_minimo)})</span></div>
          <div class="col-12"><strong>Fornecedores:</strong> ${p.fornecedores.map((f) => SC.esc(f.nome)).join(', ') || '—'}</div>
          <div class="col-12"><strong>Vendas:</strong> ${SC.int(p.unidades_vendidas)} unidade(s) · ${SC.brl(p.faturamento)}</div>
        </div>
        <div class="input-group input-group-sm mb-3" style="max-width:22rem">
          <span class="input-group-text">Registrar entrada</span>
          <input type="number" min="1" class="form-control" id="entrada-qtd" placeholder="Qtd.">
          <button class="btn btn-outline-success" id="entrada-ok" type="button">Confirmar</button>
        </div>
        <h6>Histórico de vendas</h6>
        ${SC.tabela([
          { k: 'pedido_id', label: 'Pedido' },
          { k: 'data_pedido', label: 'Data', fmt: SC.dataBR },
          { k: 'cliente', label: 'Cliente' },
          { k: 'vendedor', label: 'Vendedor' },
          { k: 'quantidade', label: 'Qtd.', cls: 'num', fmt: SC.int },
          { k: 'valor_unitario', label: 'Unitário', cls: 'num', fmt: SC.brl },
          { k: 'total_item', label: 'Total', cls: 'num', fmt: SC.brl },
        ], p.vendas, 'Produto nunca vendido.')}`,
      buttons: [{ label: 'Fechar', onClick: (mm) => mm.hide() }],
    });
    m.q('#entrada-ok').addEventListener('click', () => SC.run(async () => {
      await SC.api(`/api/produtos/${id}/entrada`, { method: 'POST', body: { quantidade: m.q('#entrada-qtd').value } });
      SC.lookups = null;
      m.hide();
      SC.toast('Entrada de estoque registrada.');
      listar();
    }));
  }

  async function formulario(id) {
    const lk = await SC.lookupsCarregar(true);
    const p = id
      ? await SC.api(`/api/produtos/${id}`)
      : { nome: '', categoria_id: '', preco: '', custo: '', estoque_minimo: 10, fornecedor_ids: [] };
    const m = SC.modal({
      title: id ? `Editar produto #${id}` : 'Novo produto',
      size: 'modal-lg',
      body: `<form id="f-prod" novalidate>
        <div class="row g-3">
          <div class="col-md-8"><label class="form-label">Nome</label>
            <input class="form-control" name="nome" required maxlength="100" value="${SC.esc(p.nome)}"></div>
          <div class="col-md-4"><label class="form-label">Categoria</label>
            <div class="input-group">
              <select class="form-select" name="categoria_id" required>${SC.opts(lk.categorias, p.categoria_id, 'Selecione…')}</select>
              <button class="btn btn-outline-secondary" type="button" id="cat-nova" title="Nova categoria">+</button>
            </div></div>
          <div class="col-md-3"><label class="form-label">Preço (R$)</label>
            <input class="form-control" type="number" step="0.01" min="0" name="preco" required value="${SC.esc(p.preco)}"></div>
          <div class="col-md-3"><label class="form-label">Custo (R$)</label>
            <input class="form-control" type="number" step="0.01" min="0" name="custo" required value="${SC.esc(p.custo)}"></div>
          <div class="col-md-3"><label class="form-label">Estoque mínimo</label>
            <input class="form-control" type="number" min="0" name="estoque_minimo" required value="${SC.esc(p.estoque_minimo)}"></div>
          ${id
            ? `<div class="col-md-3"><label class="form-label">Estoque atual</label>
                 <input class="form-control" value="${SC.int(p.estoque)}" disabled>
                 <div class="form-text">Use "Registrar entrada" nos detalhes.</div></div>`
            : `<div class="col-md-3"><label class="form-label">Estoque inicial</label>
                 <input class="form-control" type="number" min="0" name="estoque_inicial" value="0"></div>`}
          <div class="col-12"><label class="form-label">Fornecedores (um ou mais)</label>
            <div class="row row-cols-2 row-cols-md-3 g-1 border rounded p-2" style="max-height:11rem;overflow:auto">
              ${lk.fornecedores.map((f) => `<div class="col"><div class="form-check">
                <input class="form-check-input" type="checkbox" name="fornecedor" value="${f.id}" id="fo-${f.id}" ${p.fornecedor_ids.includes(f.id) ? 'checked' : ''}>
                <label class="form-check-label" for="fo-${f.id}">${SC.esc(f.nome)}</label></div></div>`).join('')}
            </div></div>
        </div></form>`,
      buttons: [
        { label: 'Cancelar', cls: 'btn-outline-secondary', onClick: (mm) => mm.hide() },
        {
          label: 'Salvar',
          cls: 'btn-primary',
          onClick: async (mm) => {
            const f = mm.q('#f-prod');
            if (!f.reportValidity()) return;
            const corpo = {
              nome: f.nome.value,
              categoria_id: f.categoria_id.value,
              preco: f.preco.value,
              custo: f.custo.value,
              estoque_minimo: f.estoque_minimo.value,
              fornecedor_ids: [...f.querySelectorAll('input[name=fornecedor]:checked')].map((c) => c.value),
            };
            if (!id) corpo.estoque_inicial = f.estoque_inicial.value;
            await SC.api(id ? `/api/produtos/${id}` : '/api/produtos', { method: id ? 'PUT' : 'POST', body: corpo });
            SC.lookups = null;
            mm.hide();
            SC.toast('Produto salvo.');
            listar();
          },
        },
      ],
    });
    m.q('#cat-nova').addEventListener('click', () => SC.run(async () => {
      const nome = prompt('Nome da nova categoria:');
      if (!nome) return;
      const c = await SC.api('/api/categorias', { method: 'POST', body: { nome } });
      const sel = m.q('select[name=categoria_id]');
      sel.insertAdjacentHTML('beforeend', `<option value="${c.id}">${SC.esc(c.nome)}</option>`);
      sel.value = c.id;
      SC.lookups = null;
    }));
  }

  SC.views.produtos = {
    async load(el) {
      raiz = el;
      const lk = await SC.lookupsCarregar(true);
      if (!el.dataset.pronto) {
        el.dataset.pronto = '1';
        el.innerHTML = `
          <div class="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-3">
            <h1 class="h4 mb-0">Produtos</h1>
            <div class="d-flex gap-2 flex-wrap">
              <input id="pr-busca" class="form-control" placeholder="Buscar por nome" style="min-width:14rem">
              <select id="pr-cat" class="form-select" style="min-width:12rem"></select>
              <button class="btn btn-primary text-nowrap" id="pr-novo">Novo produto</button>
            </div>
          </div>
          <div id="pr-lista"></div>`;
        let t;
        el.querySelector('#pr-busca').addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => SC.run(listar), 250); });
        el.querySelector('#pr-cat').addEventListener('change', () => SC.run(listar));
        el.querySelector('#pr-novo').addEventListener('click', () => SC.run(() => formulario(null)));
        el.querySelector('#pr-lista').addEventListener('click', (ev) => {
          const b = ev.target.closest('button[data-a]');
          if (!b) return;
          const id = b.dataset.id;
          if (b.dataset.a === 'det') SC.run(() => detalhes(id));
          if (b.dataset.a === 'edit') SC.run(() => formulario(id));
          if (b.dataset.a === 'del') {
            SC.confirmar(`Excluir o produto #${id}? Só é possível se ele nunca foi vendido.`, async () => {
              await SC.api(`/api/produtos/${id}`, { method: 'DELETE' });
              SC.lookups = null;
              SC.toast('Produto excluído.');
              listar();
            });
          }
        });
      }
      const sel = el.querySelector('#pr-cat');
      const atual = sel.value;
      sel.innerHTML = SC.opts(lk.categorias, atual, 'Todas as categorias');
      await listar();
    },
  };
})();
