(() => {
if (!sb) return;
const inp = 'w-full h-11 px-4 rounded-2xl bg-white dark:bg-[#261014] border border-[#D7B4B6] text-sm mt-1';
const botao = 'h-11 px-4 rounded-2xl bg-[#8C1D2F] text-white text-sm font-semibold';
const fator = async () => ((await sb.auth.mfa.listFactors()).data?.totp || [])[0];

// 1) pedir o código depois da senha, se a pessoa ativou a verificação
const entrar = carregarUsuario;
carregarUsuario = async u => {
  const { data } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  if (data && data.nextLevel === 'aal2' && data.currentLevel !== 'aal2') return pedirCodigo(u);
  entrar(u);
};
document.getElementById('login-form').insertAdjacentHTML('beforeend', `<div id="campo-2fa" class="hidden space-y-3">
  <label class="block text-xs font-semibold uppercase">Código do aplicativo autenticador<input id="codigo-2fa" inputmode="numeric" maxlength="6" autocomplete="one-time-code" class="${inp}"></label>
  <button type="button" id="confirma-2fa" class="${botao} w-full">Confirmar código</button></div>`);
function pedirCodigo(u) {
  const f = document.getElementById('login-form');
  f.querySelectorAll('button, label').forEach(el => { if (!el.closest('#campo-2fa')) el.classList.add('hidden'); });
  document.getElementById('campo-2fa').classList.remove('hidden');
  document.getElementById('confirma-2fa').onclick = async () => {
    const fa = await fator();
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: fa.id, code: document.getElementById('codigo-2fa').value.trim() });
    if (error) return loginMsg('Código incorreto ou vencido. Tente de novo.');
    location.reload();
  };
}

// 2) ativar e desativar em Configurações
const card = document.createElement('div');
card.className = 'mt-6 p-4 rounded-2xl bg-white dark:bg-[#1A0D10] border border-[#E8D5D7] dark:border-white/10 space-y-3 text-sm';
card.innerHTML = `<h3 class="font-brand text-xl font-light">Verificação em 2 etapas</h3>
  <p class="text-xs">Além da senha, o site pede um código de 6 números de um aplicativo no celular (Google Authenticator, Microsoft Authenticator, Authy). Só funciona com a conta na nuvem.</p>
  <div id="dp-corpo"></div>`;
document.getElementById('tab-config').appendChild(card);
const corpo = card.querySelector('#dp-corpo');
async function mostrar() {
  if (typeof usuario === 'undefined' || !usuario) { corpo.innerHTML = '<p class="text-xs">Entre com e-mail e senha para ativar.</p>'; return; }
  const fa = await fator();
  corpo.innerHTML = fa ? `<p>✅ Ativada.</p><button class="underline text-xs" id="dp-off">Desativar</button>` : `<button class="${botao}" id="dp-on">Ativar verificação em 2 etapas</button>`;
  corpo.querySelector('#dp-off')?.addEventListener('click', async () => { if (confirm('Desativar a verificação em 2 etapas?')) { await sb.auth.mfa.unenroll({ factorId: fa.id }); mostrar(); } });
  corpo.querySelector('#dp-on')?.addEventListener('click', async () => {
    const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Celular ' + Date.now() });
    if (error) return showToast('Não consegui iniciar a ativação.');
    corpo.innerHTML = `<p class="text-xs">1) Abra o aplicativo e leia o QR code (ou digite a chave). 2) Digite o código de 6 números que aparecer.</p>
      <img src="${data.totp.qr_code}" alt="QR code" class="w-44 h-44 bg-white p-2 rounded-xl"><p class="text-xs break-all">Chave: ${data.totp.secret}</p>
      <input id="dp-cod" inputmode="numeric" maxlength="6" placeholder="000000" class="${inp}"><button class="${botao}" id="dp-ok">Confirmar</button>`;
    corpo.querySelector('#dp-ok').onclick = async () => {
      const r = await sb.auth.mfa.challengeAndVerify({ factorId: data.id, code: corpo.querySelector('#dp-cod').value.trim() });
      if (r.error) return showToast('Código incorreto.');
      showToast('Verificação em 2 etapas ativada!'); mostrar();
    };
  });
}
const antigo = refreshAll;
refreshAll = () => { antigo(); mostrar(); };
})();
