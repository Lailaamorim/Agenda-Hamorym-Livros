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
})();
