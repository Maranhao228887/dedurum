import { COOKIE_NAME, lerCookie, lerToken } from '../utils/session.js';

// Identifica o usuário pelo cookie assinado — nunca por e-mail vindo do cliente.
export function exigirLogin(req, res, next) {
  const usuario = lerToken(lerCookie(req, COOKIE_NAME));

  if (!usuario) {
    return res.status(401).json({ error: 'Sessão inválida ou expirada. Faça login novamente.' });
  }

  req.user = usuario;
  next();
}
