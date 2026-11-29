'use strict';
// Dashboard: KPIs e gráficos (Chart.js) alimentados por /api/dashboard (views SQL).
(() => {
  const charts = {};

  const kpi = (rotulo, valor, { alerta = false, nota = '' } = {}) => `
    <div class="col-6 col-md-4 col-xl-3">
      <div class="card kpi ${alerta ? 'alerta' : ''} h-100"><div class="card-body py-3">
        <div class="rotulo">${SC.esc(rotulo)}</div>
        <div class="valor">${SC.esc(valor)}</div>
        ${nota ? `<div class="small text-muted">${SC.esc(nota)}</div>` : ''}
      </div></div>
    </div>`;

  const grafico = (id, config) => {
    if (charts[id]) charts[id].destroy();
    charts[id] = new Chart(document.getElementById(id), config);
  };

  const COR = '#0d6efd';
  const PALETA = ['#0d6efd', '#6f42c1', '#d63384', '#fd7e14', '#198754', '#20c997', '#0dcaf0', '#6c757d', '#ffc107', '#dc3545'];
  const moedaEixo = { ticks: { callback: (v) => SC.brl(v).replace(',00', '') } };

  SC.views.dashboard = {
    async load(el) {
      const d = await SC.api('/api/dashboard');
      const k = d.kpis;
      el.innerHTML = `
        <h1 class="h4 mb-3">Dashboard</h1>
        <div class="row g-3 mb-4">
          ${kpi('Clientes', SC.int(k.clientes), { nota: `${SC.int(k.clientes_inativos)} sem compras` })}
          ${kpi('Produtos', SC.int(k.produtos))}
          ${kpi('Pedidos', SC.int(k.pedidos))}
          ${kpi('Faturamento', SC.brl(k.faturamento), { nota: `Lucro bruto ${SC.brl(k.lucro_bruto)}` })}
          ${kpi('Ticket médio', SC.brl(k.ticket_medio))}
          ${kpi('Pagamentos pendentes', SC.brl(k.pagamentos_pendentes_valor), { alerta: k.pagamentos_pendentes_qtd > 0, nota: `${SC.int(k.pagamentos_pendentes_qtd)} parcela(s) com status PENDENTE` })}
          ${kpi('Saldo devedor', SC.brl(k.saldo_devedor), { alerta: k.saldo_devedor > 0, nota: 'Pedidos − pagamentos PAGO (inclui pedidos sem pagamento)' })}
          ${kpi('Estoque crítico', SC.int(k.estoque_critico), { alerta: k.estoque_critico > 0, nota: 'Quantidade ≤ estoque mínimo' })}
        </div>
        <div class="row g-3">
          <div class="col-lg-8"><div class="card chart-card"><div class="card-body">
            <h2 class="h6">Faturamento mensal</h2><div class="chart-box"><canvas id="ch-mensal"></canvas></div></div></div></div>
          <div class="col-lg-4"><div class="card chart-card"><div class="card-body">
            <h2 class="h6">Faturamento por categoria</h2><div class="chart-box"><canvas id="ch-categorias"></canvas></div></div></div></div>
          <div class="col-lg-6"><div class="card chart-card"><div class="card-body">
            <h2 class="h6">10 produtos mais vendidos (unidades)</h2><div class="chart-box"><canvas id="ch-produtos"></canvas></div></div></div></div>
          <div class="col-lg-6"><div class="card chart-card"><div class="card-body">
            <h2 class="h6">Ranking de vendedores (faturamento)</h2><div class="chart-box"><canvas id="ch-vendedores"></canvas></div></div></div></div>
        </div>`;

      grafico('ch-mensal', {
        type: 'bar',
        data: { labels: d.mensal.map((m) => m.ano_mes), datasets: [{ label: 'Faturamento', data: d.mensal.map((m) => m.faturamento), backgroundColor: COR }] },
        options: { maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => SC.brl(c.parsed.y) } } }, scales: { y: { beginAtZero: true, ...moedaEixo } } },
      });
      grafico('ch-categorias', {
        type: 'doughnut',
        data: { labels: d.categorias.map((c) => c.categoria), datasets: [{ data: d.categorias.map((c) => c.faturamento), backgroundColor: PALETA }] },
        options: { maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { boxWidth: 12 } }, tooltip: { callbacks: { label: (c) => `${c.label}: ${SC.brl(c.parsed)}` } } } },
      });
      grafico('ch-produtos', {
        type: 'bar',
        data: { labels: d.topProdutos.map((p) => p.produto), datasets: [{ label: 'Unidades', data: d.topProdutos.map((p) => p.unidades_vendidas), backgroundColor: '#198754' }] },
        options: { indexAxis: 'y', maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true } } },
      });
      grafico('ch-vendedores', {
        type: 'bar',
        data: { labels: d.vendedores.map((v) => `${v.posicao}º ${v.vendedor}`), datasets: [{ label: 'Faturamento', data: d.vendedores.map((v) => v.faturamento), backgroundColor: '#6f42c1' }] },
        options: { indexAxis: 'y', maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => SC.brl(c.parsed.x) } } }, scales: { x: { beginAtZero: true, ...moedaEixo } } },
      });
    },
  };
})();
