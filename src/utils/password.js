import crypto from 'crypto';

const PREFIXO = 'scrypt';

export function hashSenha(senha) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(senha, salt, 64).toString('hex');
  return `${PREFIXO}$${salt}$${hash}`;
}

export function senhaJaTemHash(armazenada) {
  return typeof armazenada === 'string' && armazenada.startsWith(`${PREFIXO}$`);
}

function iguais(a, b) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

export function verificarSenha(senha, armazenada) {
  if (!armazenada) return false;

  // Compatibilidade com contas antigas (senha em texto puro).
  // O login faz o upgrade para hash assim que a senha confere.
  if (!senhaJaTemHash(armazenada)) {
    return iguais(senha, armazenada);
  }

  const [, salt, hash] = armazenada.split('$');
  const calculado = crypto.scryptSync(senha, salt, 64).toString('hex');
  return iguais(calculado, hash);
}
