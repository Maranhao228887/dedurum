import { api, definirAoExpirarSessao } from './api.js';
import { refs } from './dom.js';
import { state } from './state.js';

let modoCadastro = false;
let aoEntrar = () => {};
let aoSair = () => {};

function mostrarApp(usuario) {
  state.usuario = usuario;
  refs.authOverlay?.classList.add('hidden');
  aoEntrar(usuario);
}

function bloquearApp() {
  state.usuario = null;
  state.catalogo = [];
  refs.authOverlay?.classList.remove('hidden');
  aoSair();
}

function atualizarTextosModo() {
  const submitBtn = refs.emailLoginForm?.querySelector('button[type="submit"]');
  if (submitBtn) submitBtn.textContent = modoCadastro ? 'Criar Conta' : 'Entrar com Senha';
  if (refs.btnToggleRegister) {
    refs.btnToggleRegister.textContent = modoCadastro ? 'Já tem conta? Entrar' : 'Não tem conta? Cadastre-se';
  }
}

async function enviarFormulario(e) {
  e.preventDefault();
  const email = refs.userEmailInput.value.trim().toLowerCase();
  const senha = refs.userPasswordInput.value;

  if (!email || !senha) return alert('Preencha todos os campos.');

  try {
    if (modoCadastro) {
      const nome = prompt('Digite seu nome:') || email.split('@')[0];
      await api.registrar({ nome, email, senha });
      alert('Conta criada com sucesso! Faça login.');
      modoCadastro = false;
      atualizarTextosModo();
    } else {
      const { user } = await api.login({ email, senha });
      refs.userPasswordInput.value = '';
      mostrarApp(user);
    }
  } catch (err) {
    alert(err.message);
  }
}

// Callback global exigido pelo Google Identity Services (data-callback).
// O token é validado no servidor; nada é confiado ao navegador.
async function handleCredentialResponse(response) {
  try {
    const { user } = await api.loginGoogle(response.credential);
    mostrarApp(user);
  } catch (err) {
    console.error('Erro no login Google:', err);
    alert(err.message || 'Não foi possível concluir o login com o Google.');
  }
}

async function sair() {
  try {
    await api.logout();
  } catch {
    /* mesmo se falhar, bloqueia a UI localmente */
  }
  bloquearApp();
}

export async function iniciarAuth({ onLogin, onLogout }) {
  aoEntrar = onLogin;
  aoSair = onLogout;

  definirAoExpirarSessao(bloquearApp);

  refs.btnToggleRegister?.addEventListener('click', () => {
    modoCadastro = !modoCadastro;
    atualizarTextosModo();
  });
  refs.emailLoginForm?.addEventListener('submit', enviarFormulario);
  refs.btnLogout?.addEventListener('click', sair);

  window.handleCredentialResponse = handleCredentialResponse;

  // Sessão existente? (cookie httpOnly)
  try {
    const { user } = await api.me();
    mostrarApp(user);
  } catch {
    bloquearApp();
  }
}
