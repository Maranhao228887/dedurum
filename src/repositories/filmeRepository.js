import { initDb } from '../database/db.js';

export async function listarPorUsuario(email) {
  const db = await initDb();
  return db.all('SELECT * FROM filmes WHERE usuarioEmail = ? ORDER BY criadoEm DESC', [email]);
}

// Não sobrescreve: salvar de novo o mesmo filme não apaga status/nota/comentário.
// Retorna true se inseriu, false se já existia.
export async function inserir(filme) {
  const db = await initDb();
  const r = await db.run(
    `INSERT INTO filmes
       (id, usuarioEmail, titulo, tituloEn, tituloTraduzido, ano, genero, capaUrl, status, notaPessoal, comentario, criadoEm)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id, usuarioEmail) DO NOTHING`,
    [
      filme.id,
      filme.usuarioEmail,
      filme.titulo,
      filme.tituloEn,
      filme.tituloTraduzido,
      filme.ano,
      filme.genero,
      filme.capaUrl,
      filme.status,
      filme.notaPessoal,
      filme.comentario,
      new Date().toISOString()
    ]
  );
  return r.changes > 0;
}

export async function atualizar(id, email, { status, notaPessoal, comentario }) {
  const db = await initDb();
  const r = await db.run(
    `UPDATE filmes
        SET status = COALESCE(?, status),
            notaPessoal = ?,
            comentario = ?
      WHERE id = ? AND usuarioEmail = ?`,
    [status ?? null, notaPessoal ?? null, comentario ?? null, id, email]
  );
  return r.changes > 0;
}

export async function remover(id, email) {
  const db = await initDb();
  const r = await db.run('DELETE FROM filmes WHERE id = ? AND usuarioEmail = ?', [id, email]);
  return r.changes > 0;
}
