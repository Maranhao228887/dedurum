import 'dotenv/config'; // <-- Adicione esta linha no topo de tudo
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDb } from './src/database/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

// O Node pega automaticamente o valor de TMDB_API_KEY que está no seu .env
const TMDB_API_KEY = process.env.TMDB_API_KEY;

// Middlewares para parsing de JSON e arquivos estáticos
app.use(express.json());
app.use(express.static(path.join(__dirname, 'src', 'public')));

// Inicializa as tabelas do banco ao subir o servidor
initDb().catch((err) => {
  console.error('Erro ao inicializar o banco de dados:', err);
});

// ==========================================
// 1. ROTAS DE AUTENTICAÇÃO / USUÁRIO
// ==========================================

// Cadastrar novo usuário (Login manual)
app.post('/api/register', async (req, res) => {
  const { nome, email, senha } = req.body;

  if (!nome || !email || !senha) {
    return res.status(400).json({ error: 'Preencha todos os campos obrigatórios.' });
  }

  try {
    const db = await initDb();
    await db.run(
      'INSERT INTO usuarios (nome, email, senha) VALUES (?, ?, ?)',
      [nome, email.trim().toLowerCase(), senha]
    );
    res.status(201).json({ success: true, message: 'Usuário cadastrado com sucesso!' });
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'Este e-mail já está em uso.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Erro interno ao cadastrar usuário.' });
  }
});

// Login de usuário (Login manual)
app.post('/api/login', async (req, res) => {
  const { email, senha } = req.body;

  if (!email || !senha) {
    return res.status(400).json({ error: 'E-mail e senha são necessários.' });
  }

  try {
    const db = await initDb();
    const usuario = await db.get(
      'SELECT id, nome, email FROM usuarios WHERE email = ? AND senha = ?',
      [email.trim().toLowerCase(), senha]
    );

    if (!usuario) {
      return res.status(401).json({ error: 'E-mail ou senha inválidos.' });
    }

    res.json({ success: true, user: usuario });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro interno ao realizar login.' });
  }
});

// ==========================================
// 2. ROTA DE BUSCA NO TMDB (PROXY BACKEND)
// ==========================================

// Atende tanto busca por botão quanto em tempo real (evita erro 404 e SyntaxError)
app.get('/api/filmes/buscar', async (req, res) => {
  const termoBusca = req.query.nome || req.query.query;

  if (!termoBusca) {
    return res.status(400).json({ error: 'Parâmetro de busca não informado.' });
  }

  try {
    const respostaTmdb = await fetch(
      `https://api.themoviedb.org/3/search/movie?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(termoBusca)}&language=pt-BR`
    );
    const dados = await respostaTmdb.json();
    res.json(dados.results || []);
  } catch (erro) {
    console.error('Erro ao consultar TMDb:', erro);
    res.status(500).json({ error: 'Erro ao buscar filmes no provedor.' });
  }
});

// ==========================================
// 3. ROTAS DO CATÁLOGO DE FILMES / FAVORITOS
// ==========================================

// Buscar filmes do usuário logado
app.get('/api/filmes', async (req, res) => {
  const { email } = req.query;

  if (!email) {
    return res.status(400).json({ error: 'O e-mail do usuário é obrigatório.' });
  }

  try {
    const db = await initDb();
    const filmes = await db.all(
      'SELECT * FROM filmes WHERE usuarioEmail = ? ORDER BY criadoEm DESC',
      [email.trim().toLowerCase()]
    );
    res.json(filmes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao carregar filmes do catálogo.' });
  }
});

// Salvar filme no catálogo
app.post('/api/filmes', async (req, res) => {
  const {
    id,
    titulo,
    tituloEn,
    tituloTraduzido,
    ano,
    genero,
    capaUrl,
    status,
    notaPessoal,
    comentario,
    usuarioEmail
  } = req.body;

  if (!id || !titulo || !usuarioEmail) {
    return res.status(400).json({ error: 'ID, título e e-mail do usuário são obrigatórios.' });
  }

  try {
    const db = await initDb();
    const criadoEm = new Date().toISOString();

    await db.run(
      `INSERT OR REPLACE INTO filmes (
        id, titulo, tituloEn, tituloTraduzido, ano, genero, capaUrl, status, notaPessoal, comentario, criadoEm, usuarioEmail
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        titulo,
        tituloEn || null,
        tituloTraduzido || null,
        ano || null,
        genero || null,
        capaUrl || null,
        status || 'Quero Assistir',
        notaPessoal || null,
        comentario || null,
        criadoEm,
        usuarioEmail.trim().toLowerCase()
      ]
    );

    res.status(201).json({ success: true, message: 'Filme adicionado ao catálogo!' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao salvar filme.' });
  }
});

// Remover filme do catálogo
app.delete('/api/filmes/:id', async (req, res) => {
  const { id } = req.params;
  const { email } = req.query;

  if (!email) {
    return res.status(400).json({ error: 'O e-mail do usuário é obrigatório.' });
  }

  try {
    const db = await initDb();
    await db.run(
      'DELETE FROM filmes WHERE id = ? AND usuarioEmail = ?',
      [id, email.trim().toLowerCase()]
    );
    res.json({ success: true, message: 'Filme removido com sucesso.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao remover filme.' });
  }
});

// ==========================================
// 4. INICIALIZAÇÃO DO SERVIDOR
// ==========================================

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n Servidor Cineflix ativo!`);
  console.log(`> No PC:      http://localhost:${PORT}`);
  console.log(`> No celular: http://192.168.1.10:${PORT}\n`);
});