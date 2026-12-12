import { initDb } from '../database/db.js';

export async function buscarPorEmail(email) {
  const db = await initDb();
  return db.get('SELECT id, nome, email, senha FROM usuarios WHERE email = ?', [email]);
}

export async function criar({ nome, email, senhaHash }) {
  const db = await initDb();
  return db.run('INSERT INTO usuarios (nome, email, senha) VALUES (?, ?, ?)', [nome, email, senhaHash]);
}

export async function atualizarSenha(email, senhaHash) {
  const db = await initDb();
  return db.run('UPDATE usuarios SET senha = ? WHERE email = ?', [senhaHash, email]);
}
