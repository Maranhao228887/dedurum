import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import { config } from '../config/env.js';

// Singleton: a conexão e as migrações rodam uma única vez.
let dbPromise = null;

export function initDb() {
  if (!dbPromise) {
    dbPromise = criarConexao().catch((err) => {
      dbPromise = null; // permite nova tentativa se falhar
      throw err;
    });
  }
  return dbPromise;
}

async function criarConexao() {
  const db = await open({ filename: config.dbFile, driver: sqlite3.Database });
  await db.exec('PRAGMA foreign_keys = ON;');
  await migrar(db);
  return db;
}

async function migrar(db) {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      senha TEXT
    );
  `);

  const colunas = await db.all('PRAGMA table_info(filmes)');

  if (colunas.length === 0) {
    await criarTabelaFilmes(db, 'filmes');
    return;
  }

  // Tabela antiga: PK só em "id" faz um usuário sobrescrever o filme de outro.
  const pkCols = colunas.filter((c) => c.pk > 0).map((c) => c.name);
  const temPkComposta = pkCols.includes('id') && pkCols.includes('usuarioEmail');

  if (!temPkComposta) {
    await db.exec('BEGIN');
    try {
      await criarTabelaFilmes(db, 'filmes_novo');
      await db.exec(`
        INSERT OR IGNORE INTO filmes_novo
          (id, titulo, tituloEn, tituloTraduzido, ano, genero, capaUrl, status, notaPessoal, comentario, criadoEm, usuarioEmail)
        SELECT id, titulo, tituloEn, tituloTraduzido, ano, genero, capaUrl, status, notaPessoal, comentario, criadoEm, usuarioEmail
        FROM filmes
        WHERE usuarioEmail IS NOT NULL;
      `);
      await db.exec('DROP TABLE filmes;');
      await db.exec('ALTER TABLE filmes_novo RENAME TO filmes;');
      await db.exec('COMMIT');
    } catch (err) {
      await db.exec('ROLLBACK');
      throw err;
    }
  }
}

function criarTabelaFilmes(db, nome) {
  return db.exec(`
    CREATE TABLE IF NOT EXISTS ${nome} (
      id TEXT NOT NULL,
      usuarioEmail TEXT NOT NULL,
      titulo TEXT NOT NULL,
      tituloEn TEXT,
      tituloTraduzido TEXT,
      ano TEXT,
      genero TEXT,
      capaUrl TEXT,
      status TEXT DEFAULT 'Quero Assistir',
      notaPessoal REAL,
      comentario TEXT,
      criadoEm TEXT,
      PRIMARY KEY (id, usuarioEmail)
    );
  `);
}
