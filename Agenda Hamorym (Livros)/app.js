
    const STORAGE_KEY = 'livros_hamorym_db_v3';
    const THEME_KEY = 'livros_hamorym_theme_v1';

    const todayStr = () => {
      const now = new Date();
      return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    };
    const currentMonthStr = () => todayStr().slice(0, 7);

    function applyTheme(theme) {
      const isDark = theme === 'dark';
      document.documentElement.classList.toggle('dark', isDark);
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
      const icon = document.getElementById('theme-toggle-icon');
      const text = document.getElementById('theme-toggle-text');
      if (icon && text) {
        icon.className = isDark ? 'fa-solid fa-sun text-[#C59B5F]' : 'fa-solid fa-moon text-[#8C1D2F]';
        text.textContent = isDark ? 'Tema Claro' : 'Tema Escuro';
      }
    }
    function toggleTheme() {
      applyTheme(document.documentElement.classList.contains('dark') ? 'light' : 'dark');
    }
    applyTheme(localStorage.getItem(THEME_KEY) || 'light');

    const defaultLivros = [
      { id: 'l1', titulo: 'Meu livro 1', capAtual: 0, capTotal: 30, preco: 0 }
    ];

    const defaultData = {
      campanha: { titulo: 'Minha campanha', inicio: todayStr(), dias: 20 },
      compradorasPreVenda: [], livros: JSON.parse(JSON.stringify(defaultLivros)), vendasLivros: [],
      financeiro: [], graficas: [], checklistTecnico: [], brindes: [], eventos: [], parcerias: [],
      tarefas: [], clientes: [], avisos: [],
      config: { email: '', whatsapp: '' }
    };

    let db = loadDB();

    function loadDB() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(defaultData));
      } catch (e) {
        return JSON.parse(JSON.stringify(defaultData));
      }
    }
    let nuvemTimer;
    function saveDB() {
      if (!usuario) return localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
      clearTimeout(nuvemTimer);
      nuvemTimer = setTimeout(async () => {
        const { error } = await sb.from('agenda_livros').upsert({ user_id: usuario.id, data: db, updated_at: new Date().toISOString() });
        if (error) showToast('Não consegui salvar na nuvem. Verifique a internet.');
      }, 700);
    }

    function formatBRL(v) { return Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
    function formatDateBR(d) {
      if (!d) return '-';
      const p = d.split('-');
      return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : d;
    }
    function showToast(msg) {
      const c = document.getElementById('toast-container');
      const t = document.createElement('div');
      t.className = 'bg-[#3B000B] text-white px-4 py-3 rounded-2xl shadow-xl text-xs font-medium border border-[#C59B5F] flex items-center gap-2';
      t.innerHTML = `<i class="fa-solid fa-circle-check text-[#C59B5F]"></i><span>${msg}</span>`;
      c.appendChild(t);
      setTimeout(() => t.remove(), 3000);
    }
    function toggleModal(id) { document.getElementById(id).classList.toggle('hidden'); }
    function togglePasswordVisibility(id) {
      const i = document.getElementById(id);
      i.type = i.type === 'password' ? 'text' : 'password';
    }

    const SUPABASE_URL = 'https://hpuydrziuseeyvojzeaj.supabase.co', SUPABASE_KEY = 'sb_publishable_izBlUaaS1ViVbaKDq2vZ5A_nZrkWuxf';
    let sb = null, usuario = null;
    try { if (!SUPABASE_URL.startsWith('COLE')) sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY); } catch (e) {}
    function loginMsg(t) { const p = document.getElementById('login-error'); p.querySelector('span').textContent = t; p.classList.remove('hidden'); }
    function abrirApp() {
      document.getElementById('login-screen').classList.add('hidden');
      document.getElementById('app-shell').classList.remove('hidden');
      initApp();
    }
    async function entrarNuvem(cadastro) {
      if (!sb) return loginMsg('A conta ainda não foi configurada. Use “Usar sem conta”.');
      const email = document.getElementById('login-email').value.trim(), password = document.getElementById('login-password').value;
      const caixa = document.getElementById('campos-cadastro');
      if (cadastro && caixa.classList.contains('hidden')) { caixa.classList.remove('hidden'); return loginMsg('Preencha seu nome, confirme a senha e clique de novo em “Criar minha conta”.'); }
      if (!email || password.length < 8) return loginMsg('Informe o e-mail e uma senha de pelo menos 8 caracteres.');
      const nome = document.getElementById('login-nome').value.trim();
      if (cadastro && (!nome || password !== document.getElementById('login-confirma').value)) return loginMsg('Informe seu nome e repita a mesma senha nos dois campos.');
      const { data, error } = cadastro ? await sb.auth.signUp({ email, password, options: { data: { nome } } }) : await sb.auth.signInWithPassword({ email, password });
      if (error) return loginMsg((cadastro ? 'Não foi possível criar a conta: ' : 'Não foi possível entrar: ') + error.message);      if (!data.session) return loginMsg('Conta criada! Confirme pelo link enviado ao seu e-mail e depois entre.');
      carregarUsuario(data.session.user);
    }
    async function carregarUsuario(u) {
      usuario = u;
      const { data } = await sb.from('agenda_livros').select('data').eq('user_id', u.id).maybeSingle();
      db = data ? { ...JSON.parse(JSON.stringify(defaultData)), ...data.data } : JSON.parse(JSON.stringify(defaultData));
      abrirApp();
    }
    function usarSemConta() { usuario = null; db = loadDB(); abrirApp(); }
    document.getElementById('login-form').addEventListener('submit', e => { e.preventDefault(); entrarNuvem(false); });
    if (sb) sb.auth.getSession().then(({ data }) => { if (data.session) carregarUsuario(data.session.user); });
    async function logout() {
      if (sb && usuario) await sb.auth.signOut();
      usuario = null; db = JSON.parse(JSON.stringify(defaultData));
      document.getElementById('app-shell').classList.add('hidden');
      document.getElementById('login-screen').classList.remove('hidden');
    }
    function toggleMobileMenu() {
      const n = document.getElementById('sidebar-nav');
      n.classList.toggle('hidden'); n.classList.toggle('flex');
    }

    const tabTitles = {
      dashboard: 'Painel Literário & Pré-Venda',
      livros: 'Livros & Capítulos',
      vendas: 'Saída de Exemplares & Desconto',
      grafica: 'Gráfica, Custos & Rodízio',
      financeiro: 'Financeiro & Freelancer',
      brindes: 'Kits Entrega, Brindes & Mimos',
      eventos: 'Feiras, Mesa & Personagens',
      parcerias: 'Parcerias & Divulgação',
      agenda: 'Agenda, Tarefas & Clientes',
      relatorios: 'Fechamentos & E-mail',
      config: 'Configurações & Backup'
    };

    function switchTab(id) {
      document.querySelectorAll('.tab-section').forEach(s => s.classList.add('hidden'));
      document.getElementById(`tab-${id}`).classList.remove('hidden');
      document.querySelectorAll('.nav-btn').forEach(b => {
        if (b.dataset.tab === id) {
          b.classList.add('bg-[#8C1D2F]', 'text-white', 'shadow');
          b.classList.remove('text-white/80', 'hover:bg-white/10');
        } else {
          b.classList.remove('bg-[#8C1D2F]', 'text-white', 'shadow');
          b.classList.add('text-white/80', 'hover:bg-white/10');
        }
      });
      document.getElementById('page-title').textContent = tabTitles[id];
      if (window.innerWidth < 1024) {
        document.getElementById('sidebar-nav').classList.add('hidden');
      }
      refreshAll();
    }

    function initApp() {
      document.getElementById('current-date-display').textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
      document.getElementById('venda-data-livro').value = todayStr();
      document.getElementById('ent-data').value = todayStr();
      document.getElementById('sai-data').value = todayStr();
      document.getElementById('ev-data').value = todayStr();
      refreshAll();
    }

    function refreshAll() {
      renderDashboard();
      renderLivros();
      renderSelectLivrosVenda();
      renderHistoricoVendasLivros();
      renderGraficas();
      renderChecklistTecnico();
      renderFinanceiro();
      renderBrindes();
      renderEventos();
      renderParcerias();
      renderTarefas();
      renderClientes();
      renderAvisos();
      gerarRelatorios();
    }

    // --- CAMPANHA PRÉ-VENDA ---
    function atualizarDiasCampanha(dias) {
      db.campanha.dias = parseInt(dias, 10);
      saveDB();
      renderDashboard();
      showToast('Duração da campanha atualizada!');
    }

    document.getElementById('form-config-campanha').addEventListener('submit', e => {
      e.preventDefault();
      db.campanha.titulo = document.getElementById('cfg-camp-titulo').value;
      db.campanha.inicio = document.getElementById('cfg-camp-ini').value;
      db.campanha.dias = parseInt(document.getElementById('cfg-camp-dias').value, 10);
      saveDB();
      toggleModal('modal-config-campanha');
      renderDashboard();
      showToast('Campanha configurada com sucesso!');
    });

    document.getElementById('form-compradora-pre-venda') || document.getElementById('form-compradora').addEventListener('submit', e => {
      // tratado abaixo
    });

    // --- DASHBOARD & COMPRADORAS ---
    function renderDashboard() {
      const ini = new Date(db.campanha.inicio);
      const fim = new Date(ini);
      fim.setDate(ini.getDate() + db.campanha.dias);
      const hoje = new Date();
      const diffDias = Math.ceil((fim - hoje) / (1000 * 60 * 60 * 24));

      document.getElementById('campanha-titulo-view').textContent = db.campanha.titulo;
      document.getElementById('campanha-ini-view').textContent = formatDateBR(db.campanha.inicio);
      document.getElementById('campanha-fim-view').textContent = formatDateBR(fim.toISOString().slice(0,10));
      
      const badge = document.getElementById('campanha-dias-badge');
      if (diffDias > 0) {
        badge.textContent = `Faltam ${diffDias} dias para encerrar o lote`;
        badge.className = 'bg-emerald-500/30 text-emerald-300 px-3 py-1.5 rounded-xl border border-emerald-500/40';
      } else {
        badge.textContent = 'Campanha Encerrada - Fechar Lote na Gráfica!';
        badge.className = 'bg-rose-500/30 text-rose-300 px-3 py-1.5 rounded-xl border border-rose-500/40';
      }

      // Compradoras
      const tbody = document.getElementById('tabela-compradoras-prevenda');
      tbody.innerHTML = db.compradorasPreVenda.map(c => `
        <tr class="hover:bg-[#FDFBFA] dark:hover:bg-[#241014]">
          <td class="py-3 px-3 font-bold text-[#3B000B] dark:text-white">${c.nome}</td>
          <td class="py-3 px-3 text-xs text-[#59121D] dark:text-[#CBB3AA]">${c.tel}</td>
          <td class="py-3 px-3 text-xs text-[#59121D] dark:text-[#CBB3AA]">${c.livros}</td>
          <td class="py-3 px-3 font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">${formatBRL(c.valor)}</td>
          <td class="py-3 px-3 text-right">
            <button type="button" onclick="removerCompradora('${c.id}')" class="w-8 h-8 rounded-xl text-rose-500 hover:bg-rose-50 inline-flex items-center justify-center"><i class="fa-solid fa-trash-can text-xs"></i></button>
          </td>
        </tr>
      `).join('') || `<tr><td colspan="5" class="py-6 text-center text-xs text-[#59121D] dark:text-[#CBB3AA]">Nenhuma leitora na pré-venda ainda.</td></tr>`;

      // KPIs Financeiros
      let entHoje = 0, saiHoje = 0, entMes = 0, saiMes = 0;
      const tStr = todayStr();
      const mStr = currentMonthStr();
      db.financeiro.forEach(f => {
        const val = Number(f.valor) || 0;
        if (f.data === tStr) {
          if (f.tipo === 'entrada') entHoje += val; else saiHoje += val;
        }
        if (f.data && f.data.startsWith(mStr)) {
          if (f.tipo === 'entrada') entMes += val; else saiMes += val;
        }
      });
      document.getElementById('dash-saldo-dia').textContent = formatBRL(entHoje - saiHoje);
      document.getElementById('dash-entradas-mes').textContent = formatBRL(entMes);
      document.getElementById('dash-saidas-mes').textContent = formatBRL(saiMes);
      document.getElementById('dash-lucro-mes').textContent = formatBRL(entMes - saiMes);
    }

    document.getElementById('form-compradora').addEventListener('submit', e => {
      e.preventDefault();
      db.compradorasPreVenda.unshift({
        id: 'cp_' + Date.now(),
        nome: document.getElementById('comp-nome').value,
        tel: document.getElementById('comp-tel').value,
        livros: document.getElementById('comp-livros').value,
        valor: parseFloat(document.getElementById('comp-valor').value) || 0
      });
      saveDB();
      e.target.reset();
      toggleModal('modal-nova-compradora-pre-venda');
      renderDashboard();
      showToast('Leitora adicionada na pré-venda!');
    });

    function removerCompradora(id) {
      db.compradorasPreVenda = db.compradorasPreVenda.filter(c => c.id !== id);
      saveDB();
      renderDashboard();
      showToast('Leitora removida.');
    }

    // --- AVISOS EDITÁVEIS ---
    document.getElementById('form-novo-aviso').addEventListener('submit', e => {
      e.preventDefault();
      db.avisos.unshift({
        id: 'av_' + Date.now(),
        titulo: document.getElementById('aviso-titulo').value,
        desc: document.getElementById('aviso-desc').value
      });
      saveDB();
      e.target.reset();
      toggleModal('modal-novo-aviso');
      renderAvisos();
      showToast('Aviso adicionado!');
    });

    function removerAviso(id) {
      db.avisos = db.avisos.filter(a => a.id !== id);
      saveDB();
      renderAvisos();
    }

    function renderAvisos() {
      const c = document.getElementById('central-avisos-list');
      c.innerHTML = db.avisos.map(a => `
        <div class="p-3.5 rounded-2xl bg-[#F9F1F2] dark:bg-[#241014] border border-[#E8D5D7] flex items-center justify-between gap-3">
          <div>
            <p class="text-xs font-bold text-[#3B000B] dark:text-white">${a.titulo}</p>
            <p class="text-[11px] text-[#59121D] dark:text-[#CBB3AA] mt-0.5">${a.desc}</p>
          </div>
          <button type="button" onclick="removerAviso('${a.id}')" class="text-rose-500 hover:text-rose-700 text-xs font-semibold px-2 py-1"><i class="fa-solid fa-check"></i> Feito</button>
        </div>
      `).join('') || `<p class="text-xs text-[#59121D] dark:text-[#CBB3AA]">Nenhum aviso pendente.</p>`;
    }

    // --- OS 8 LIVROS & CAPÍTULOS ---
    document.getElementById('form-novo-livro').addEventListener('submit', e => {
      e.preventDefault();
      db.livros.push({
        id: 'l_' + Date.now(),
        titulo: document.getElementById('liv-titulo').value,
        capAtual: parseInt(document.getElementById('liv-cap-atual').value, 10) || 0,
        capTotal: parseInt(document.getElementById('liv-cap-total').value, 10) || 50,
        preco: parseFloat(document.getElementById('liv-preco').value) || 59.00
      });
      saveDB();
      e.target.reset();
      toggleModal('modal-livro');
      renderLivros();
      renderSelectLivrosVenda();
      showToast('Livro adicionado!');
    });

    function alterarCapituloLivro(id, delta) {
      const l = db.livros.find(x => x.id === id);
      if (l) {
        l.capAtual = Math.max(0, Math.min(l.capTotal, l.capAtual + delta));
        saveDB();
        renderLivros();
      }
    }

    function removerLivro(id) {
      db.livros = db.livros.filter(l => l.id !== id);
      saveDB();
      renderLivros();
      renderSelectLivrosVenda();
    }

    function renderLivros() {
      const g = document.getElementById('lista-livros-grid');
      g.innerHTML = db.livros.map(l => {
        const falta = l.capTotal - l.capAtual;
        const pct = Math.round((l.capAtual / l.capTotal) * 100);
        return `
          <div class="p-4 rounded-2xl bg-[#F9F1F2] dark:bg-[#241014] border border-[#E8D5D7] dark:border-[#2E1E1B] flex flex-col justify-between">
            <div>
              <div class="flex justify-between items-start">
                <h4 class="font-bold text-sm text-[#3B000B] dark:text-white">${l.titulo}</h4>
                <button type="button" onclick="removerLivro('${l.id}')" class="text-rose-500 hover:text-rose-700"><i class="fa-solid fa-trash-can text-xs"></i></button>
              </div>
              <p class="text-xs text-[#C59B5F] font-semibold mt-1">Preço Padrão: ${formatBRL(l.preco)}</p>
              
              <div class="mt-3 flex items-center justify-between text-xs font-semibold text-[#59121D] dark:text-[#CBB3AA]">
                <span>Capítulo Atual: <strong>${l.capAtual}</strong> / ${l.capTotal}</span>
                <span class="text-[#8C1D2F] dark:text-rose-400">Faltam ${falta} cap.</span>
              </div>
              <div class="w-full bg-gray-200 dark:bg-gray-800 h-2 rounded-full mt-1.5 overflow-hidden">
                <div class="bg-[#8C1D2F] h-full rounded-full" style="width: ${pct}%"></div>
              </div>
            </div>

            <div class="flex items-center justify-between mt-4 pt-3 border-t border-[#E8D5D7] dark:border-[#2E1E1B]">
              <span class="text-[11px] text-[#59121D] dark:text-[#CBB3AA]">Ajustar Capítulos:</span>
              <div class="flex items-center gap-2">
                <button type="button" onclick="alterarCapituloLivro('${l.id}', -1)" class="w-8 h-8 rounded-lg bg-white dark:bg-[#1A0D10] font-bold border">-1</button>
                <button type="button" onclick="alterarCapituloLivro('${l.id}', 1)" class="w-8 h-8 rounded-lg bg-[#3B000B] text-white font-bold">+1</button>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    // --- VENDAS DE LIVROS & DESCONTO FLEXÍVEL ---
    function renderSelectLivrosVenda() {
      const sel = document.getElementById('venda-livro-select');
      sel.innerHTML = db.livros.map(l => `<option value="${l.id}" data-preco="${l.preco}">${l.titulo} (${formatBRL(l.preco)})</option>`).join('');
      aoSelecionarLivroVenda();
    }

    function aoSelecionarLivroVenda() {
      const sel = document.getElementById('venda-livro-select');
      const opt = sel.options[sel.selectedIndex];
      if (opt) {
        document.getElementById('venda-valor-base').value = opt.dataset.preco;
        recalcularTotalVendaLivro();
      }
    }

    function recalcularTotalVendaLivro() {
      const qtd = parseInt(document.getElementById('venda-qtd-livros').value, 10) || 1;
      const base = parseFloat(document.getElementById('venda-valor-base').value) || 0;
      const descPct = parseFloat(document.getElementById('venda-desconto-pct').value) || 0;
      const totalBruto = qtd * base;
      const totalFinal = totalBruto * (1 - descPct / 100);
      document.getElementById('venda-desconto-reais').value = (totalBruto - totalFinal).toFixed(2);
      document.getElementById('venda-total-final-preview').textContent = formatBRL(totalFinal);
    }

    function recalcularPorDescontoPct() {
      recalcularTotalVendaLivro();
    }

    function recalcularPorDescontoReais() {
      const qtd = parseInt(document.getElementById('venda-qtd-livros').value, 10) || 1;
      const base = parseFloat(document.getElementById('venda-valor-base').value) || 0;
      const descReais = parseFloat(document.getElementById('venda-desconto-reais').value) || 0;
      const totalBruto = qtd * base;
      const totalFinal = Math.max(0, totalBruto - descReais);
      const pct = totalBruto > 0 ? ((descReais / totalBruto) * 100) : 0;
      document.getElementById('venda-desconto-pct').value = pct.toFixed(1);
      document.getElementById('venda-total-final-preview').textContent = formatBRL(totalFinal);
    }

    document.getElementById('form-venda-livro').addEventListener('submit', e => {
      e.preventDefault();
      const sel = document.getElementById('venda-livro-select');
      const livroNome = sel.options[sel.selectedIndex].text.split(' (')[0];
      const qtd = parseInt(document.getElementById('venda-qtd-livros').value, 10) || 1;
      const totalFinal = parseFloat(document.getElementById('venda-total-final-preview').textContent.replace('R$', '').replace(/\./g, '').replace(',', '.')) || 0;
      const data = document.getElementById('venda-data-livro').value || todayStr();
      const canal = document.getElementById('venda-canal-livro').value;
      const descPct = document.getElementById('venda-desconto-pct').value;

      db.vendasLivros.unshift({
        id: 'vl_' + Date.now(),
        livro: livroNome,
        qtd,
        total: totalFinal,
        data,
        canal,
        desconto: descPct > 0 ? `${descPct}% OFF` : 'Sem desconto'
      });

      db.financeiro.unshift({
        id: 'f_' + Date.now(),
        tipo: 'entrada',
        desc: `Venda ${qtd}x ${livroNome} (${canal})`,
        categoria: 'Vendas',
        pagamento: canal,
        valor: totalFinal,
        data
      });

      saveDB();
      renderHistoricoVendasLivros();
      renderDashboard();
      showToast(`Venda de ${formatBRL(totalFinal)} registrada com sucesso!`);
    });

    function renderHistoricoVendasLivros() {
      const c = document.getElementById('lista-historico-vendas-livros');
      c.innerHTML = db.vendasLivros.map(v => `
        <div class="p-3.5 rounded-2xl bg-[#F9F1F2] dark:bg-[#241014] border border-[#E8D5D7]">
          <div class="flex justify-between text-xs font-bold text-[#3B000B] dark:text-white">
            <span>${v.livro} (${v.qtd}x)</span>
            <span class="text-emerald-700 dark:text-emerald-400">${formatBRL(v.total)}</span>
          </div>
          <p class="text-[11px] text-[#59121D] dark:text-[#CBB3AA] mt-1">${formatDateBR(v.data)} • ${v.canal} • <em>${v.desconto}</em></p>
        </div>
      `).join('') || `<p class="text-xs text-[#59121D] dark:text-[#CBB3AA]">Nenhuma venda registrada.</p>`;
    }

    // --- GRÁFICA & CHECKLIST ---
    document.getElementById('form-nova-grafica').addEventListener('submit', e => {
      e.preventDefault();
      db.graficas.push({
        id: 'g_' + Date.now(),
        nome: document.getElementById('graf-nome').value,
        contato: document.getElementById('graf-contato').value,
        obs: document.getElementById('graf-obs').value
      });
      saveDB();
      e.target.reset();
      toggleModal('modal-grafica');
      renderGraficas();
      showToast('Gráfica adicionada!');
    });

    function renderGraficas() {
      const g = document.getElementById('lista-graficas-grid');
      g.innerHTML = db.graficas.map(gr => `
        <div class="p-4 rounded-2xl bg-[#F9F1F2] dark:bg-[#241014] border border-[#E8D5D7]">
          <h4 class="font-bold text-sm text-[#3B000B] dark:text-white">${gr.nome}</h4>
          <p class="text-xs text-[#59121D] dark:text-[#CBB3AA] mt-1"><i class="fa-solid fa-phone mr-1"></i>${gr.contato}</p>
          <p class="text-xs text-[#C59B5F] mt-2">💡 ${gr.obs}</p>
        </div>
      `).join('');
    }

    function renderChecklistTecnico() {
      const c = document.getElementById('checklist-tecnico-list');
      c.innerHTML = db.checklistTecnico.map(ch => `
        <label class="p-3 rounded-xl bg-white dark:bg-[#1A0D10] border border-[#E8D5D7] flex items-center gap-2 cursor-pointer text-xs">
          <input type="checkbox" ${ch.feito ? 'checked' : ''} onchange="toggleChecklist('${ch.id}')" class="rounded accent-[#8C1D2F]" />
          <span class="${ch.feito ? 'line-through text-gray-400' : 'text-[#3B000B] dark:text-white font-medium'}">${ch.item}</span>
        </label>
      `).join('');
    }
    function toggleChecklist(id) {
      const item = db.checklistTecnico.find(x => x.id === id);
      if (item) { item.feito = !item.feito; saveDB(); }
    }

    // --- FINANCEIRO & FREELANCER ---
    function calcularFreelancer() {
      const d = parseFloat(document.getElementById('freelancer-dias').value) || 0;
      const v = parseFloat(document.getElementById('freelancer-valor').value) || 0;
      document.getElementById('freelancer-total-btn').textContent = formatBRL(d * v);
    }
    function lancarFreelancerDespesa() {
      const d = parseFloat(document.getElementById('freelancer-dias').value) || 0;
      const v = parseFloat(document.getElementById('freelancer-valor').value) || 0;
      const nome = document.getElementById('freelancer-nome').value;
      const total = d * v;
      if (total <= 0) return;

      db.financeiro.unshift({
        id: 'f_' + Date.now(),
        tipo: 'saida',
        desc: `${nome} (${d}x diárias)`,
        categoria: 'Revisão / Diagramação',
        pagamento: 'Pix',
        valor: total,
        data: todayStr()
      });
      saveDB();
      renderFinanceiro();
      renderDashboard();
      showToast('Despesa com freelancer lançada!');
    }

    document.getElementById('form-entrada').addEventListener('submit', e => {
      e.preventDefault();
      db.financeiro.unshift({
        id: 'f_' + Date.now(),
        tipo: 'entrada',
        desc: document.getElementById('ent-desc').value,
        categoria: 'Vendas',
        pagamento: document.getElementById('ent-pagamento').value,
        valor: parseFloat(document.getElementById('ent-valor').value) || 0,
        data: document.getElementById('ent-data').value
      });
      saveDB(); e.target.reset(); renderFinanceiro(); renderDashboard(); showToast('Entrada registrada!');
    });

    document.getElementById('form-saida').addEventListener('submit', e => {
      e.preventDefault();
      db.financeiro.unshift({
        id: 'f_' + Date.now(),
        tipo: 'saida',
        desc: document.getElementById('sai-desc').value,
        categoria: document.getElementById('sai-categoria').value,
        pagamento: 'Pix',
        valor: parseFloat(document.getElementById('sai-valor').value) || 0,
        data: document.getElementById('sai-data').value
      });
      saveDB(); e.target.reset(); renderFinanceiro(); renderDashboard(); showToast('Despesa registrada!');
    });

    function removerFinanceiro(id) {
      db.financeiro = db.financeiro.filter(f => f.id !== id);
      saveDB(); renderFinanceiro(); renderDashboard();
    }

    function renderFinanceiro() {
      const tbody = document.getElementById('tabela-extrato-financeiro');
      tbody.innerHTML = db.financeiro.map(f => `
        <tr class="hover:bg-[#FDFBFA] dark:hover:bg-[#241014]">
          <td class="py-3 px-3 text-xs">${formatDateBR(f.data)}</td>
          <td class="py-3 px-3 font-medium text-[#3B000B] dark:text-white">${f.desc}</td>
          <td class="py-3 px-3 text-xs">${f.categoria}</td>
          <td class="py-3 px-3 text-right font-bold tabular-nums ${f.tipo === 'entrada' ? 'text-emerald-700' : 'text-rose-700'}">${f.tipo === 'entrada' ? '+' : '-'} ${formatBRL(f.valor)}</td>
          <td class="py-3 px-3 text-right"><button type="button" onclick="removerFinanceiro('${f.id}')" class="text-rose-500"><i class="fa-solid fa-trash-can text-xs"></i></button></td>
        </tr>
      `).join('') || `<tr><td colspan="5" class="py-6 text-center text-xs text-[#59121D]">Nenhum lançamento.</td></tr>`;
    }

    // --- BRINDES ---
    document.getElementById('form-novo-brinde').addEventListener('submit', e => {
      e.preventDefault();
      db.brindes.push({ id: 'b_' + Date.now(), nome: document.getElementById('brin-nome').value, qtd: parseInt(document.getElementById('brin-qtd').value, 10) || 0 });
      saveDB(); e.target.reset(); toggleModal('modal-brinde'); renderBrindes(); showToast('Brinde adicionado!');
    });
    function renderBrindes() {
      const g = document.getElementById('lista-brindes-grid');
      g.innerHTML = db.brindes.map(b => `
        <div class="p-4 rounded-2xl bg-[#F9F1F2] dark:bg-[#241014] border border-[#E8D5D7]">
          <h4 class="font-bold text-sm text-[#3B000B] dark:text-white">${b.nome}</h4>
          <p class="text-xs text-[#8C1D2F] font-semibold mt-2">Estoque: ${b.qtd} unidades</p>
        </div>
      `).join('');
    }

    // --- EVENTOS ---
    document.getElementById('form-evento').addEventListener('submit', e => {
      e.preventDefault();
      db.eventos.unshift({ id: 'ev_' + Date.now(), nome: document.getElementById('ev-nome').value, data: document.getElementById('ev-data').value, vendido: parseFloat(document.getElementById('ev-vendido').value) || 0 });
      saveDB(); e.target.reset(); renderEventos(); showToast('Feira salva!');
    });
    function renderEventos() {
      const c = document.getElementById('lista-eventos');
      c.innerHTML = db.eventos.map(ev => `
        <div class="p-3.5 rounded-2xl bg-[#F9F1F2] dark:bg-[#241014] border border-[#E8D5D7] flex justify-between text-xs">
          <div><strong>${ev.nome}</strong> (${formatDateBR(ev.data)})</div>
          <div class="font-bold text-emerald-700">${formatBRL(ev.vendido)}</div>
        </div>
      `).join('');
    }

    // --- PARCERIAS ---
    document.getElementById('form-nova-parceria').addEventListener('submit', e => {
      e.preventDefault();
      db.parcerias.push({ id: 'p_' + Date.now(), nome: document.getElementById('par-nome').value, livro: document.getElementById('par-livro').value, status: 'Enviado' });
      saveDB(); e.target.reset(); toggleModal('modal-parceria'); renderParcerias(); showToast('Parceria cadastrada!');
    });
    function renderParcerias() {
      const g = document.getElementById('lista-parcerias-grid');
      g.innerHTML = db.parcerias.map(p => `
        <div class="p-4 rounded-2xl bg-[#F9F1F2] dark:bg-[#241014] border border-[#E8D5D7]">
          <h4 class="font-bold text-sm text-[#3B000B] dark:text-white">${p.nome}</h4>
          <p class="text-xs text-[#59121D] dark:text-[#CBB3AA]">Livro: ${p.livro}</p>
          <span class="text-[10px] bg-[#3B000B] text-white px-2 py-0.5 rounded mt-2 inline-block">${p.status}</span>
        </div>
      `).join('');
    }

    // --- TAREFAS & CLIENTES ---
    document.getElementById('form-tarefa').addEventListener('submit', e => {
      e.preventDefault();
      db.tarefas.unshift({ id: 't_' + Date.now(), texto: document.getElementById('tar-texto').value, concluida: false });
      saveDB(); e.target.reset(); renderTarefas();
    });
    function toggleTarefa(id) {
      const t = db.tarefas.find(x => x.id === id);
      if (t) { t.concluida = !t.concluida; saveDB(); renderTarefas(); }
    }
    function renderTarefas() {
      const c = document.getElementById('lista-tarefas');
      c.innerHTML = db.tarefas.map(t => `
        <label class="flex items-center gap-2 p-2.5 rounded-xl bg-[#F9F1F2] dark:bg-[#241014] text-xs cursor-pointer">
          <input type="checkbox" ${t.concluida ? 'checked' : ''} onchange="toggleTarefa('${t.id}')" class="accent-[#8C1D2F]" />
          <span class="${t.concluida ? 'line-through text-gray-400' : 'text-[#3B000B] dark:text-white'}">${t.texto}</span>
        </label>
      `).join('');
    }

    document.getElementById('form-cliente').addEventListener('submit', e => {
      e.preventDefault();
      db.clientes.unshift({ id: 'cl_' + Date.now(), nome: document.getElementById('cli-nome').value, tel: document.getElementById('cli-tel').value });
      saveDB(); e.target.reset(); renderClientes(); showToast('Leitora cadastrada!');
    });
    function renderClientes() {
      const c = document.getElementById('lista-clientes');
      c.innerHTML = db.clientes.map(cl => `
        <div class="p-2.5 rounded-xl bg-[#F9F1F2] dark:bg-[#241014] text-xs flex justify-between">
          <strong>${cl.nome}</strong>
          <span class="text-[#59121D] dark:text-[#CBB3AA]">${cl.tel}</span>
        </div>
      `).join('');
    }

    // --- RELATÓRIOS ---
    function gerarRelatorios() {
      const t = todayStr();
      let entD = 0, saiD = 0;
      db.financeiro.filter(f => f.data === t).forEach(f => {
        if (f.tipo === 'entrada') entD += Number(f.valor) || 0; else saiD += Number(f.valor) || 0;
      });

      document.getElementById('texto-resumo-diario').value = [
        `RELATÓRIO DIÁRIO — LIVROS HAMORYM (${formatDateBR(t)})`,
        `----------------------------------------`,
        `Entradas de Hoje: ${formatBRL(entD)}`,
        `Saídas de Hoje: ${formatBRL(saiD)}`,
        `Saldo Líquido: ${formatBRL(entD - saiD)}`
      ].join('\n');

      let entM = 0, saiM = 0;
      const m = currentMonthStr();
      db.financeiro.filter(f => f.data && f.data.startsWith(m)).forEach(f => {
        if (f.tipo === 'entrada') entM += Number(f.valor) || 0; else saiM += Number(f.valor) || 0;
      });

      document.getElementById('texto-resumo-mensal').value = [
        `RELATÓRIO MENSAL (CICLO ATÉ DIA 30) — ${m}`,
        `----------------------------------------`,
        `Faturamento Acumulado: ${formatBRL(entM)}`,
        `Despesas Acumuladas: ${formatBRL(saiM)}`,
        `Lucro Líquido: ${formatBRL(entM - saiM)}`
      ].join('\n');
    }

    function enviarResumoWhatsApp(tipo) {
      const text = document.getElementById(tipo === 'diario' ? 'texto-resumo-diario' : 'texto-resumo-mensal').value;
      const phone = db.config.whatsapp || '';
      if (!phone) { showToast('Cadastre seu WhatsApp em Configurações.'); return; }
      window.open(`https://wa.me/55${phone}?text=${encodeURIComponent(text)}`, '_blank');
    }
    function abrirEmailResumo(tipo) {
      const email = db.config.email || 'm.contato@gmail.com';
      const text = document.getElementById(tipo === 'diario' ? 'texto-resumo-diario' : 'texto-resumo-mensal').value;
      window.location.href = `mailto:${email}?subject=Relatorio Hamorym&body=${encodeURIComponent(text)}`;
    }
    function exportarCSV() {
      const rows = [['Data', 'Tipo', 'Descricao', 'Categoria', 'Valor']];
      db.financeiro.forEach(f => rows.push([f.data, f.tipo, `"${f.desc}"`, f.categoria, f.valor.toFixed(2)]));
      const blob = new Blob(['\uFEFF' + rows.map(r => r.join(';')).join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'financeiro-hamorym.csv'; a.click();
    }

    // --- CONFIG & BACKUP ---
    document.getElementById('form-config').addEventListener('submit', e => {
      e.preventDefault();
      db.config.email = document.getElementById('cfg-email').value;
      db.config.whatsapp = document.getElementById('cfg-whatsapp').value;
      saveDB(); showToast('Configurações salvas!');
    });
    function baixarBackupJSON() {
      const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'backup-livros-hamorym.json'; a.click();
    }
    function restaurarBackupJSON(e) {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        try {
          db = JSON.parse(ev.target.result);
          saveDB(); refreshAll(); showToast('Backup restaurado com sucesso!');
        } catch (err) { showToast('Erro ao ler arquivo.'); }
      };
      reader.readAsText(file);
    }
  