import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function initDb() {
  const db = await open({
    filename: path.join(__dirname, 'catalog.db'),
    driver: sqlite3.Database
  });

  // 1. Tabela principal de filmes do catálogo
  await db.exec(`
    CREATE TABLE IF NOT EXISTS filmes (
      id TEXT PRIMARY KEY,
      titulo TEXT NOT NULL,
      tituloEn TEXT,
      tituloTraduzido TEXT,
      ano TEXT,
      genero TEXT,
      capaUrl TEXT,
      status TEXT,
      notaPessoal INTEGER,
      comentario TEXT,
      criadoEm TEXT,
      usuarioEmail TEXT
    );
  `);

  // 2. Tabela de usuários para login com E-mail/Senha ou Google
  await db.exec(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      senha TEXT,
      criadoEm TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 3. Migrações automáticas para bancos existentes (evita quebrar se já existia catalog.db)
  const colunas = await db.all("PRAGMA table_info(filmes)");
  const nomesColunas = colunas.map((coluna) => coluna.name);

  if (!nomesColunas.includes('notaPessoal')) {
    await db.exec('ALTER TABLE filmes ADD COLUMN notaPessoal INTEGER');
  }

  if (!nomesColunas.includes('usuarioEmail')) {
    await db.exec('ALTER TABLE filmes ADD COLUMN usuarioEmail TEXT');
  }

  return db;
}