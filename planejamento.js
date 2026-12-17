(() => {
const box = 'p-4 rounded-2xl bg-white dark:bg-[#1A0D10] border border-[#E8D5D7] dark:border-white/10';
const inp = 'w-full min-w-0 px-3 py-2 rounded-xl border border-[#D7B4B6] bg-white dark:bg-[#261014] text-sm';
const btn = 'px-3 py-2 rounded-xl bg-[#8C1D2F] text-white text-xs font-semibold';
const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const tabs = { producao: ['Produção & Preço Final','fa-swatchbook'], sorteios: ['Sorteios','fa-gift'], apoios: ['Apoios, Leitoras & Oficinas','fa-handshake'] };

// campos da ficha, na ordem: tipografia em cima; capa, papel e plataformas embaixo
const ficha = [
  ['fonte','Tipografia (letra do texto)'], ['corpo','Tamanho da letra / entrelinha'], ['margem','Margens'],
  ['formato','Tamanho do livro (ex.: 14x21 cm)'], ['paginas','Nº de páginas'], ['capa','Capa (arte, acabamento, orelhas)'],
  ['papel','Papel do miolo'], ['plataformas','Plataformas de envio'], ['impresso','Vou vender impresso? E e-book?']
];
const custosBase = ['Revisão','Diagramação','Capa','Ilustrações','ISBN / ficha catalográfica','Impressão da tiragem','Frete e embalagem','Banner','Totem','Adesivos','Marcador de livro'];

const listas = {
  sorteios: ['Meus sorteios', [['premio','Prêmio'],['data','Data','date'],['nomes','Participantes (separe por vírgula)']]],
  leitoras: ['Leitoras beta (quem lê primeiro)', [['nome','Nome'],['tipo','Tipo de leitura (beta, sensível, resenha...)'],['prazo','Prazo','date']]],
  apoios: ['Apoios e fornecedores', [['nome','Nome'],['servico','Serviços'],['contato','Contato / link'],['valor','Orçamento (R$)']]],
  oficinas: ['Oficinas', [['nome','Oficina'],['data','Data','date'],['valor','Quanto vou gastar (R$)']]]
};

function plan() {
  if (!db.plan) {
    let n = 0;
    const custos = l => custosBase.map(item => ({ id: 'c' + n++, livro: l, item, qtd: 1, valor: 0, on: l === 'adulto' || !['Banner','Totem'].includes(item) }));
    db.plan = { ficha: {adulto:{}, infantil:{}}, conta: {adulto:{}, infantil:{}}, custos: [...custos('adulto'), ...custos('infantil')],
      sorteios: [], leitoras: [], oficinas: [],
      apoios: [] };
  }
  return db.plan;
}
let livro = 'adulto';

const agendaURL = (titulo, data) => {
  const d = new Date(data + 'T12:00:00Z'), f = x => x.toISOString().slice(0,10).replace(/-/g,'');
  const ini = f(d); d.setUTCDate(d.getUTCDate() + 1);
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(titulo)}&dates=${ini}/${f(d)}`;
};
const link = (t, d) => d ? `<a target="_blank" rel="noopener" class="underline text-xs" href="${agendaURL(t,d)}">📅 Pôr no Google Agenda</a>` : '';

function producao() {
  const p = plan(), f = p.ficha[livro], c = p.conta[livro];
  const itens = p.custos.filter(x => x.livro === livro);
  const total = itens.filter(x => x.on).reduce((s,x) => s + x.qtd * x.valor, 0);
  const tir = +c.tiragem || 0, unit = tir ? total / tir : 0, taxa = Math.min(+c.taxa || 0, 95);
  const preco = unit * (1 + (+c.margem || 0) / 100) / (1 - taxa / 100);
  const campo = (grupo, k, r, v, t='text') => `<label class="text-xs font-semibold">${r}<input type="${t}" class="${inp}" value="${esc(v)}" data-g="${grupo}" data-k="${k}"></label>`;
  return `<div class="flex gap-2">${['adulto','infantil'].map(l => `<button class="${btn} ${l===livro?'':'opacity-50'}" data-livro="${l}">Livro ${l}</button>`).join('')}</div>
  <div class="${box} grid sm:grid-cols-3 gap-3">${ficha.map(([k,r]) => campo('ficha',k,r,f[k])).join('')}</div>
  <div class="${box} space-y-2"><h3 class="font-brand text-lg">Quanto vou gastar</h3><p class="text-xs">Marque o que entra na conta. Quantidade × valor de cada um.</p>
  ${itens.map(x => `<div class="flex gap-2 items-center"><input type="checkbox" ${x.on?'checked':''} data-c="${x.id}" data-k="on"><input class="${inp}" value="${esc(x.item)}" data-c="${x.id}" data-k="item"><input type="number" min="0" class="${inp}" style="max-width:5rem" value="${x.qtd}" data-c="${x.id}" data-k="qtd" aria-label="Quantidade"><input type="number" min="0" step="0.01" class="${inp}" style="max-width:7rem" value="${x.valor}" data-c="${x.id}" data-k="valor" aria-label="Valor"><button data-delc="${x.id}" aria-label="Remover">✕</button></div>`).join('')}
  <button class="${btn}" data-addc>+ Adicionar item</button></div>
  <div class="${box} space-y-3"><div class="grid sm:grid-cols-3 gap-3">${campo('conta','tiragem','Tiragem (exemplares)',c.tiragem,'number')}${campo('conta','margem','Lucro sobre o custo (%)',c.margem,'number')}${campo('conta','taxa','Taxa da plataforma (%)',c.taxa,'number')}</div>
  <p>Gasto total: <strong>${formatBRL(total)}</strong> · Custo por livro: <strong>${formatBRL(unit)}</strong></p>
  <p class="text-xl font-brand">Preço final sugerido: <strong>${tir ? formatBRL(preco) : 'preencha a tiragem'}</strong></p></div>`;
}

function lista(key) {
  const [titulo, campos] = listas[key], rows = plan()[key];
  return `<div class="${box} space-y-3"><h3 class="font-brand text-lg">${titulo}</h3>
  <form data-form="${key}" class="grid sm:grid-cols-2 gap-2">${campos.map(([k,r,t]) => `<label class="text-xs">${r}<input name="${k}" type="${t||'text'}" class="${inp}" ${k===campos[0][0]?'required':''}></label>`).join('')}<button class="${btn}">Adicionar</button></form>
  ${rows.map(x => `<div class="p-3 rounded-xl bg-[#F9F1F2] dark:bg-[#241014] text-xs space-y-1">${campos.map(([k,r]) => x[k] ? `<div><strong>${r.split(' (')[0]}:</strong> ${esc(k==='data'||k==='prazo' ? formatDateBR(x[k]) : x[k])}</div>` : '').join('')}
  ${x.ganhador ? `<div class="text-sm">🎉 Ganhou: <strong>${esc(x.ganhador)}</strong></div>` : ''}
  <div class="flex gap-3 flex-wrap items-center">${link(x.premio ? 'Sorteio: '+x.premio : x.nome, x.data || x.prazo)}${key==='sorteios' && !x.ganhador ? `<button class="${btn}" data-sortear="${x.id}">Sortear agora</button>` : ''}<button class="underline" data-del="${key}:${x.id}">Excluir</button></div></div>`).join('')}</div>`;
}

const dicas = ['Peça orçamento a pelo menos 3 gráficas e peça uma prova impressa antes da tiragem.','Comece com tiragem pequena ou impressão sob demanda (ex.: Amazon KDP, UICLAP, Clube de Autores). Confira as taxas atuais.','ISBN no Brasil é pedido na CBL. Depois de publicar, envie o depósito legal à Biblioteca Nacional.','Abra pré-venda para medir o interesse antes de imprimir.'];

function render() {
  const p = plan();
  const html = {
    producao: producao(),
    sorteios: `<p class="${box} text-xs">Atenção: sorteio para divulgação no Brasil pode precisar de autorização (Lei 5.768/71), mesmo sendo grátis. Confira antes de anunciar.</p>${lista('sorteios')}`,
    apoios: `<div class="${box} text-xs"><h3 class="font-brand text-lg">Para quem está começando</h3><ul class="list-disc pl-4">${dicas.map(d=>`<li>${d}</li>`).join('')}</ul></div>
      ${lista('leitoras')}${lista('apoios')}${lista('oficinas')}
      <div class="${box} space-y-1 text-xs"><h3 class="font-brand text-lg">Minhas feiras no Google Agenda</h3>${db.eventos.map(e=>`<div>${esc(e.nome)} · ${link(e.nome,e.data)}</div>`).join('') || 'Cadastre uma feira na aba de eventos.'}</div>`
  };
  for (const id in tabs) document.getElementById('tab-' + id).innerHTML = html[id];
}
const salvar = () => { saveDB(); render(); };

const main = document.querySelector('main'), ref = document.querySelector('.nav-btn[data-tab="config"]');
for (const [id,[nome,icone]] of Object.entries(tabs)) {
  tabTitles[id] = nome;
  ref.insertAdjacentHTML('beforebegin', `<button type="button" data-tab="${id}" onclick="switchTab('${id}')" class="nav-btn w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium text-left text-white/80 hover:bg-white/10"><i class="fa-solid ${icone} w-6 text-center text-xs"></i><span class="truncate">${nome}</span></button>`);
  const s = document.createElement('section');
  s.id = 'tab-' + id; s.className = 'tab-section hidden space-y-4';
  main.appendChild(s);
  s.addEventListener('change', e => {
    const d = e.target.dataset, el = e.target, p = plan();
    if (d.g) p[d.g][livro][d.k] = el.value;
    else if (d.c) { const x = p.custos.find(i => i.id === d.c); x[d.k] = d.k === 'on' ? el.checked : d.k === 'item' ? el.value : Math.max(0, +el.value || 0); }
    else return;
    saveDB(); setTimeout(() => { const a = document.activeElement, q = a && a.dataset.k ? `[data-k="${a.dataset.k}"]` + (a.dataset.c ? `[data-c="${a.dataset.c}"]` : `[data-g="${a.dataset.g}"]`) : null; render(); if (q) s.querySelector(q)?.focus(); });
  });
  s.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset, p = plan();
    if (d.livro) { livro = d.livro; render(); }
    if ('addc' in d) { p.custos.push({ id:'c'+Date.now(), livro, item:'Novo item', qtd:1, valor:0, on:true }); salvar(); }
    if (d.delc) { p.custos = p.custos.filter(x => x.id !== d.delc); salvar(); }
    if (d.del && confirm('Excluir?')) { const [k,i] = d.del.split(':'); p[k] = p[k].filter(x => x.id !== i); salvar(); }
    if (d.sortear) {
      const x = p.sorteios.find(i => i.id === d.sortear), n = (x.nomes||'').split(',').map(v=>v.trim()).filter(Boolean);
      if (!n.length) return showToast('Exclua e cadastre de novo com os participantes.');
      if (confirm('Sortear agora? O resultado fica salvo.')) { x.ganhador = n[Math.floor(Math.random()*n.length)]; salvar(); }
    }
  });
  s.addEventListener('submit', e => {
    e.preventDefault();
    const k = e.target.dataset.form;
    plan()[k].push({ id: k + Date.now(), ...Object.fromEntries(new FormData(e.target)) }); salvar();
  });
}
const antigo = refreshAll;
refreshAll = () => { antigo(); render(); };
render();
})();
