import axios from 'axios';
import crypto from 'crypto';
import { config } from '../config/env.js';
import * as usuarios from '../repositories/usuarioRepository.js';
import { hashSenha, senhaJaTemHash, verificarSenha } from '../utils/password.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function erro(status, mensagem) {
  return Object.assign(new Error(mensagem), { status });
}

export const normalizarEmail = (email) => String(email || '').trim().toLowerCase();

export async function registrar({ nome, email, senha }) {
  email = normalizarEmail(email);
  nome = String(nome || '').trim();

  if (!nome || !email || !senha) throw erro(400, 'Preencha todos os campos obrigatórios.');
  if (!EMAIL_REGEX.test(email)) throw erro(400, 'E-mail inválido.');
  if (String(senha).length < 6) throw erro(400, 'A senha deve ter pelo menos 6 caracteres.');

  if (await usuarios.buscarPorEmail(email)) throw erro(409, 'Este e-mail já está em uso.');

  await usuarios.criar({ nome, email, senhaHash: hashSenha(String(senha)) });
}

export async function autenticar({ email, senha }) {
  email = normalizarEmail(email);
  if (!email || !senha) throw erro(400, 'E-mail e senha são necessários.');

  const usuario = await usuarios.buscarPorEmail(email);
  if (!usuario || !verificarSenha(String(senha), usuario.senha)) {
    throw erro(401, 'E-mail ou senha inválidos.');
  }

  // Upgrade transparente de senha em texto puro para hash.
  if (!senhaJaTemHash(usuario.senha)) {
    await usuarios.atualizarSenha(email, hashSenha(String(senha)));
  }

  return { nome: usuario.nome, email: usuario.email };
}

// Valida o ID token do Google no servidor (assinatura, audiência, e-mail verificado).
export async function autenticarComGoogle(idToken) {
  if (!config.googleClientId) throw erro(501, 'Login com Google não configurado (GOOGLE_CLIENT_ID).');
  if (!idToken) throw erro(400, 'Credencial do Google ausente.');

  let info;
  try {
    const { data } = await axios.get('https://oauth2.googleapis.com/tokeninfo', {
      params: { id_token: idToken },
      timeout: 8000
    });
    info = data;
  } catch {
    throw erro(401, 'Credencial do Google inválida.');
  }

  if (info.aud !== config.googleClientId) throw erro(401, 'Credencial do Google inválida.');
  if (String(info.email_verified) !== 'true') throw erro(401, 'E-mail do Google não verificado.');

  const email = normalizarEmail(info.email);
  let usuario = await usuarios.buscarPorEmail(email);

  if (!usuario) {
    // Conta criada via Google recebe senha aleatória (não utilizável para login manual).
    await usuarios.criar({
      nome: info.name || email.split('@')[0],
      email,
      senhaHash: hashSenha(crypto.randomBytes(32).toString('hex'))
    });
    usuario = await usuarios.buscarPorEmail(email);
  }

  return { nome: usuario.nome, email: usuario.email };
}
