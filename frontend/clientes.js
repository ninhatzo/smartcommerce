'use strict';
// Gestão de clientes: listagem, cadastro, edição, exclusão, endereços e histórico.
(() => {
  let raiz;

  const enderecoLinha = (e = {}) => `
    <div class="row g-2 mb-2 end-linha">
      <div class="col-5"><input class="form-control form-control-sm" name="cidade" placeholder="Cidade" maxlength="80" value="${SC.esc(e.cidade)}"></div>
      <div class="col-2"><input class="form-control form-control-sm" name="uf" placeholder="UF" maxlength="2" value="${SC.esc(e.uf)}"></div>
      <div class="col-5"><input class="form-control form-control-sm" name="logradouro" placeholder="Logradouro" maxlength="150" value="${SC.esc(e.logradouro)}"></div>
    </div>`;

  async function listar() {
    const busca = raiz.querySelector('#cli-busca').value.trim();
    const rows = await SC.api(`/api/clientes?busca=${encodeURIComponent(busca)}`);
    raiz.querySelector('#cli-lista').innerHTML = SC.tabela([
      { k: 'id', label: '#' },
      { k: 'nome', label: 'Nome' },
      { k: 'email', label: 'E-mail' },
      { k: 'pedidos', label: 'Pedidos', cls: 'num', fmt: SC.int },
      { k: 'total_compras', label: 'Total de compras', cls: 'num', fmt: SC.brl },
      { k: 'id', label: '', cls: 'num', html: true, fmt: (id) => `
        <button class="btn btn-sm btn-outline-primary" data-a="det" data-id="${id}">Detalhes</button>
        <button class="btn btn-sm btn-outline-secondary" data-a="edit" data-id="${id}">Editar</button>
        <button class="btn btn-sm btn-outline-danger" data-a="del" data-id="${id}">Excluir</button>` },
    ], rows);
  }

  async function detalhes(id) {
    const c = await SC.api(`/api/clientes/${id}`);
    SC.modal({
      title: `Cliente: ${c.nome}`,
      size: 'modal-lg',
      body: `
        <p class="mb-1"><strong>E-mail:</strong> ${SC.esc(c.email)}</p>
        <p class="mb-3"><strong>Total de compras:</strong> ${SC.brl(c.total_compras)} &nbsp;·&nbsp;
           <strong>Saldo devedor:</strong> ${SC.brl(c.saldo_devedor)}</p>
        <h6>Endereços</h6>
        <ul>${c.enderecos.map((e) => `<li>${SC.esc(e.logradouro)} — ${SC.esc(e.cidade)}/${SC.esc(e.uf)}</li>`).join('') || '<li class="text-muted">Nenhum endereço.</li>'}</ul>
        <h6>Histórico de compras</h6>
        ${SC.tabela([
          { k: 'pedido_id', label: 'Pedido' },
          { k: 'data_pedido', label: 'Data', fmt: SC.dataBR },
          { k: 'vendedor', label: 'Vendedor' },
          { k: 'total_pedido', label: 'Total', cls: 'num', fmt: SC.brl },
          { k: 'pago', label: 'Pago', cls: 'num', fmt: SC.brl },
          { k: 'saldo', label: 'Saldo', cls: 'num', fmt: SC.brl },
          { k: 'situacao', label: 'Situação', html: true, fmt: SC.sit },
        ], c.historico, 'Este cliente ainda não comprou.')}`,
      buttons: [{ label: 'Fechar', onClick: (m) => m.hide() }],
    });
  }

  async function formulario(id) {
    const c = id ? await SC.api(`/api/clientes/${id}`) : { nome: '', email: '', enderecos: [] };
    const enderecosHtml = id
      ? `<div id="end-lista"></div>
         <div class="row g-2 mt-1">
           <div class="col-5"><input class="form-control form-control-sm" id="ne-cidade" placeholder="Cidade" maxlength="80"></div>
           <div class="col-2"><input class="form-control form-control-sm" id="ne-uf" placeholder="UF" maxlength="2"></div>
           <div class="col-5"><div class="input-group input-group-sm"><input class="form-control" id="ne-log" placeholder="Logradouro" maxlength="150">
             <button class="btn btn-outline-primary" type="button" id="ne-add">Adicionar</button></div></div>
         </div>`
      : enderecoLinha();

    const m = SC.modal({
      title: id ? `Editar cliente #${id}` : 'Novo cliente',
      size: 'modal-lg',
      body: `<form id="f-cli" novalidate>
        <div class="row g-3 mb-3">
          <div class="col-md-6"><label class="form-label">Nome</label>
            <input class="form-control" name="nome" required maxlength="100" value="${SC.esc(c.nome)}"></div>
          <div class="col-md-6"><label class="form-label">E-mail</label>
            <input class="form-control" type="email" name="email" required maxlength="150" value="${SC.esc(c.email)}"></div>
        </div>
        <h6>Endereço${id ? 's' : ''}</h6>${enderecosHtml}</form>`,
      buttons: [
        { label: 'Cancelar', cls: 'btn-outline-secondary', onClick: (mm) => mm.hide() },
        {
          label: 'Salvar',
          cls: 'btn-primary',
          onClick: async (mm) => {
            const f = mm.q('#f-cli');
            if (!f.reportValidity()) return;
            const corpo = { nome: f.nome.value, email: f.email.value };
            if (id) {
              await SC.api(`/api/clientes/${id}`, { method: 'PUT', body: corpo });
            } else {
              corpo.enderecos = [...f.querySelectorAll('.end-linha')]
                .map((l) => ({ cidade: l.querySelector('[name=cidade]').value, uf: l.querySelector('[name=uf]').value, logradouro: l.querySelector('[name=logradouro]').value }))
                .filter((e) => e.cidade || e.uf || e.logradouro);
              await SC.api('/api/clientes', { method: 'POST', body: corpo });
            }
            SC.lookups = null;
            mm.hide();
            SC.toast('Cliente salvo.');
            listar();
          },
        },
      ],
    });

    if (id) {
      const pintar = (lista) => {
        m.q('#end-lista').innerHTML = lista.map((e) => `
          <div class="d-flex justify-content-between align-items-center border rounded px-2 py-1 mb-1">
            <span>${SC.esc(e.logradouro)} — ${SC.esc(e.cidade)}/${SC.esc(e.uf)}</span>
            <button type="button" class="btn btn-sm btn-outline-danger" data-eid="${e.id}">Remover</button>
          </div>`).join('') || '<div class="text-muted small mb-1">Nenhum endereço.</div>';
      };
      let enderecos = c.enderecos;
      pintar(enderecos);
      m.q('#end-lista').addEventListener('click', (ev) => {
        const eid = ev.target.dataset.eid;
        if (!eid) return;
        SC.run(async () => {
          await SC.api(`/api/clientes/${id}/enderecos/${eid}`, { method: 'DELETE' });
          enderecos = enderecos.filter((e) => String(e.id) !== eid);
          pintar(enderecos);
        });
      });
      m.q('#ne-add').addEventListener('click', () => SC.run(async () => {
        const novo = await SC.api(`/api/clientes/${id}/enderecos`, {
          method: 'POST',
          body: { cidade: m.q('#ne-cidade').value, uf: m.q('#ne-uf').value, logradouro: m.q('#ne-log').value },
        });
        enderecos = [...enderecos, novo];
        pintar(enderecos);
        ['#ne-cidade', '#ne-uf', '#ne-log'].forEach((s) => { m.q(s).value = ''; });
      }));
    }
  }

  SC.views.clientes = {
    async load(el) {
      raiz = el;
      if (!el.dataset.pronto) {
        el.dataset.pronto = '1';
        el.innerHTML = `
          <div class="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-3">
            <h1 class="h4 mb-0">Clientes</h1>
            <div class="d-flex gap-2">
              <input id="cli-busca" class="form-control" placeholder="Buscar por nome ou e-mail" style="min-width:16rem">
              <button class="btn btn-primary text-nowrap" id="cli-novo">Novo cliente</button>
            </div>
          </div>
          <div id="cli-lista"></div>`;
        let t;
        el.querySelector('#cli-busca').addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => SC.run(listar), 250); });
        el.querySelector('#cli-novo').addEventListener('click', () => SC.run(() => formulario(null)));
        el.querySelector('#cli-lista').addEventListener('click', (ev) => {
          const b = ev.target.closest('button[data-a]');
          if (!b) return;
          const id = b.dataset.id;
          if (b.dataset.a === 'det') SC.run(() => detalhes(id));
          if (b.dataset.a === 'edit') SC.run(() => formulario(id));
          if (b.dataset.a === 'del') {
            SC.confirmar(`Excluir o cliente #${id}? Só é possível se ele não tiver pedidos.`, async () => {
              await SC.api(`/api/clientes/${id}`, { method: 'DELETE' });
              SC.lookups = null;
              SC.toast('Cliente excluído.');
              listar();
            });
          }
        });
      }
      await listar();
    },
  };
})();
