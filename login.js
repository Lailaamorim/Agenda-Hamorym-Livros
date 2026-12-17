(() => {
let cadastro = false;
const $ = id => document.getElementById(id);
function modo(c) {
  cadastro = c;
  $('campo-nome').classList.toggle('hidden', !c);
  $('campo-confirma').classList.toggle('hidden', !c);
  $('btn-principal').textContent = c ? 'Criar minha conta' : 'Entrar';
  $('btn-modo').textContent = c ? 'Já tenho conta' : 'Ainda não tenho conta';
  $('login-password').autocomplete = c ? 'new-password' : 'current-password';
  $('login-error').classList.add('hidden');
  $('login-email').autocomplete = 'username';
  const e = $('btn-esqueci'); if (e) e.classList.toggle('hidden', c);
}
$('btn-modo').addEventListener('click', () => modo(!cadastro));
$('login-form').addEventListener('click', e => {
  const b = e.target.closest('[data-olho]'); if (!b) return;
  const i = $(b.dataset.olho), ver = i.type === 'password';
  i.type = ver ? 'text' : 'password';
  b.querySelector('i').className = ver ? 'fa-solid fa-eye' : 'fa-solid fa-eye-slash';
});
entrarNuvem = async () => {
  if (!sb) return loginMsg('A conta ainda não foi configurada. Use “Usar sem conta”.');
  const email = $('login-email').value.trim(), password = $('login-password').value, nome = $('login-nome').value.trim();
  if (!email || password.length < 8) return loginMsg('Informe o e-mail e uma senha de pelo menos 8 caracteres.');
  if (cadastro && (!nome || password !== $('login-confirma').value)) return loginMsg('Informe seu nome e repita a mesma senha nos dois campos.');
  const { data, error } = cadastro ? await sb.auth.signUp({ email, password, options: { data: { nome } } }) : await sb.auth.signInWithPassword({ email, password });
  if (error) return loginMsg((cadastro ? 'Não foi possível criar a conta: ' : 'Não foi possível entrar: ') + error.message);
  if (!data.session) { modo(false); return loginMsg('Conta criada! Confirme pelo link enviado ao seu e-mail e depois entre.'); }
  carregarUsuario(data.session.user);
};

// esqueci minha senha
$('btn-modo').insertAdjacentHTML('afterend', '<button type="button" id="btn-esqueci" class="w-full text-xs underline">Esqueci minha senha</button>');
$('login-form').insertAdjacentHTML('beforeend', `<div id="campo-nova" class="hidden space-y-3"><p class="text-sm font-semibold">Crie uma nova senha</p>
  <div class="text-xs font-semibold uppercase"><label for="nova-senha">Nova senha</label><div class="relative"><input type="password" id="nova-senha" autocomplete="new-password" class="w-full h-11 px-4 pr-12 rounded-2xl bg-white dark:bg-[#261014] border border-[#D7B4B6] text-sm mt-1"><button type="button" data-olho="nova-senha" aria-label="Mostrar ou esconder a senha" class="absolute right-3 top-1/2 -translate-y-1/2 mt-0.5 text-[#8C1D2F]"><i class="fa-solid fa-eye-slash"></i></button></div></div>
  <button type="button" id="salva-nova" class="w-full h-11 rounded-2xl text-sm font-semibold bg-[#8C1D2F] text-white">Salvar nova senha</button></div>`);
$('btn-esqueci').addEventListener('click', async () => {
  if (!sb) return loginMsg('A conta ainda não foi configurada.');
  const email = $('login-email').value.trim();
  if (!email) return loginMsg('Digite seu e-mail acima e clique de novo em “Esqueci minha senha”.');
  const { error } = await sb.auth.resetPasswordForEmail(email);
  loginMsg(error ? 'Não foi possível enviar agora: ' + error.message : 'Se esse e-mail tiver conta, enviamos um link para criar uma nova senha. Olhe também o spam.');
});
if (sb) sb.auth.onAuthStateChange(ev => {
  if (ev !== 'PASSWORD_RECOVERY') return;
  $('app-shell').classList.add('hidden'); $('login-screen').classList.remove('hidden');
  document.querySelectorAll('#login-form > *').forEach(el => el.classList.add('hidden'));
  $('login-error').classList.add('hidden'); $('campo-nova').classList.remove('hidden');
});
$('salva-nova').addEventListener('click', async () => {
  const senha = $('nova-senha').value;
  if (senha.length < 8) return loginMsg('A senha precisa ter pelo menos 8 caracteres.');
  const { error } = await sb.auth.updateUser({ password: senha });
  if (error) return loginMsg('Não foi possível salvar: ' + error.message);
  location.href = location.origin + location.pathname;
});
})();
