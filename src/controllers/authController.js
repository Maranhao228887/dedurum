import * as authService from '../services/authService.js';
import { definirCookieSessao, limparCookieSessao } from '../utils/session.js';

export async function registrar(req, res) {
  await authService.registrar(req.body);
  res.status(201).json({ success: true, message: 'Usuário cadastrado com sucesso!' });
}

export async function login(req, res) {
  const usuario = await authService.autenticar(req.body);
  definirCookieSessao(res, usuario);
  res.json({ success: true, user: usuario });
}

export async function loginGoogle(req, res) {
  const usuario = await authService.autenticarComGoogle(req.body?.credential);
  definirCookieSessao(res, usuario);
  res.json({ success: true, user: usuario });
}

export function logout(req, res) {
  limparCookieSessao(res);
  res.json({ success: true });
}

// Permite ao front saber se há sessão válida ao carregar a página.
export function me(req, res) {
  res.json({ user: req.user });
}
