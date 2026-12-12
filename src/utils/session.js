import crypto from 'crypto';
import { config } from '../config/env.js';

export const COOKIE_NAME = 'cineflix_session';

function assinar(payloadB64) {
  return crypto.createHmac('sha256', config.sessionSecret).update(payloadB64).digest('base64url');
}

export function criarToken(usuario) {
  const payload = {
    email: usuario.email,
    nome: usuario.nome,
    exp: Date.now() + config.sessionTtlMs
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${payloadB64}.${assinar(payloadB64)}`;
}

export function lerToken(token) {
  if (!token || typeof token !== 'string') return null;

  const [payloadB64, assinatura] = token.split('.');
  if (!payloadB64 || !assinatura) return null;

  const esperada = assinar(payloadB64);
  const a = Buffer.from(assinatura);
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Date.now()) return null;
    return { email: payload.email, nome: payload.nome };
  } catch {
    return null;
  }
}

export function lerCookie(req, nome) {
  const header = req.headers.cookie;
  if (!header) return null;

  for (const parte of header.split(';')) {
    const [chave, ...resto] = parte.trim().split('=');
    if (chave === nome) return decodeURIComponent(resto.join('='));
  }
  return null;
}

export function definirCookieSessao(res, usuario) {
  res.cookie(COOKIE_NAME, criarToken(usuario), {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProd,
    maxAge: config.sessionTtlMs
  });
}

export function limparCookieSessao(res) {
  res.clearCookie(COOKIE_NAME);
}
