(() => {
const inp = 'w-full min-w-0 px-3 py-2 rounded-xl border border-[#D7B4B6] bg-white dark:bg-[#261014] text-sm';
const box = 'p-4 rounded-2xl bg-white dark:bg-[#1A0D10] border border-[#E8D5D7] dark:border-white/10';
const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm = v => String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const tipos = ['Ideia de cena / enredo','Característica de personagem','Personagem','Curiosidade','Pendência para arrumar'];
const inicial = [];
function ideias() {
  if (!db.ideias) db.ideias = inicial.map(([livro,tipo,texto,imp], i) => ({ id:'i'+i, livro, tipo, texto, imp:!!imp }));
  return db.ideias;
}
const main = document.querySelector('main'), ref = document.querySelector('.nav-btn[data-tab="config"]');
tabTitles.ideias = 'Ideias & Organização';
ref.insertAdjacentHTML('beforebegin', `<button type="button" data-tab="ideias" onclick="switchTab('ideias')" class="nav-btn w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium text-left text-white/80 hover:bg-white/10"><i class="fa-solid fa-lightbulb w-6 text-center text-xs"></i><span class="truncate">Ideias & Organização</span></button>`);
const s = document.createElement('section');
s.id = 'tab-ideias'; s.className = 'tab-section hidden space-y-4';
s.innerHTML = `<form class="${box} space-y-3">
  <h3 class="font-brand text-lg">Nova ideia</h3>
  <label class="block text-xs">Para qual livro?<input name="livro" list="ideia-livros" required class="${inp}"></label>
  <label class="block text-xs">O que é essa ideia?<textarea name="texto" rows="3" required class="${inp}"></textarea></label>
  <label class="block text-xs">Em qual característica ela se enquadra?<select name="tipo" class="${inp}">${tipos.map(t=>`<option>${t}</option>`).join('')}</select></label>
  <label class="block text-xs">Essa ideia é importante?<select name="imp" required class="${inp}"><option value="">Escolha...</option><option value="1">Sim, não posso esquecer</option><option value="0">Não</option></select></label>
  <div class="flex gap-3 items-center"><button id="ideia-salvar" class="px-4 py-2 rounded-xl bg-[#8C1D2F] text-white text-sm font-semibold">Guardar ideia</button><button type="button" id="ideia-cancelar" class="hidden underline text-xs">Cancelar edição</button></div></form>
  <datalist id="ideia-livros"></datalist>
  <input type="search" id="ideia-busca" placeholder="Pesquisar pelo nome do livro (ex.: Como Vidro)" aria-label="Pesquisar livro" class="${inp}">
  <div id="ideia-lista" class="space-y-2"></div>`;
main.appendChild(s);
let editando = null;
const form = s.querySelector('form');
function sairEdicao() { editando = null; form.reset(); s.querySelector('#ideia-salvar').textContent = 'Guardar ideia'; s.querySelector('#ideia-cancelar').classList.add('hidden'); }
s.querySelector('#ideia-cancelar').addEventListener('click', sairEdicao);
const busca = s.querySelector('#ideia-busca'), saida = s.querySelector('#ideia-lista');
function render() {
  const q = norm(busca.value);
  const nomes = [...new Set([...db.livros.map(l => l.titulo.replace(/ \(Livro \d+\)$/,'')), ...ideias().map(i => i.livro)])];
  s.querySelector('#ideia-livros').innerHTML = nomes.map(n => `<option value="${esc(n)}">`).join('');
  const vistas = ideias().filter(i => norm(i.livro).includes(q)).sort((a,b) => b.imp - a.imp);
  saida.innerHTML = vistas.map(i => `<div class="p-3 rounded-2xl border text-sm ${i.imp ? 'bg-red-50 border-red-600 text-red-700' : 'bg-white dark:bg-[#1A0D10] border-[#E8D5D7] dark:border-white/10'}">
    <div class="text-xs font-semibold">${i.imp ? '❗ IMPORTANTE · ' : ''}${esc(i.livro)} · ${esc(i.tipo)}</div>
    <p class="whitespace-pre-wrap my-1">${esc(i.texto)}</p>
    <button class="underline text-xs mr-3" data-imp="${i.id}">${i.imp ? 'Tirar destaque' : 'Marcar como importante'}</button><button class="underline text-xs mr-3" data-edit="${i.id}">Editar</button><button class="underline text-xs" data-del="${i.id}">Excluir</button></div>`).join('') || '<p class="text-sm">Nenhuma ideia para esse livro ainda.</p>';
}
busca.addEventListener('input', render);
s.querySelector('form').addEventListener('submit', e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target));
  const novo = { ...d, livro:d.livro.trim(), imp:d.imp === '1' };
  if (editando) Object.assign(ideias().find(x => x.id === editando), novo);
  else ideias().unshift({ ...novo, id:'i'+Date.now() });
  showToast(editando ? 'Ideia atualizada!' : 'Ideia guardada!');
  saveDB(); sairEdicao(); render();
});
saida.addEventListener('click', e => {
  const { imp, del, edit } = e.target.dataset;
  if (edit) {
    const x = ideias().find(v => v.id === edit); editando = edit;
    form.livro.value = x.livro; form.texto.value = x.texto; form.tipo.value = x.tipo; form.imp.value = x.imp ? '1' : '0';
    s.querySelector('#ideia-salvar').textContent = 'Salvar alterações'; s.querySelector('#ideia-cancelar').classList.remove('hidden');
    form.scrollIntoView({ behavior:'smooth' }); return;
  }
  if (imp) { const i = ideias().find(x => x.id === imp); i.imp = !i.imp; }
  else if (del && confirm('Excluir esta ideia?')) db.ideias = ideias().filter(x => x.id !== del);
  else return;
  saveDB(); render();
});
const antigo = refreshAll;
refreshAll = () => { antigo(); render(); };
render();
})();
