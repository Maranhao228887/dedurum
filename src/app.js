import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import authRoutes from './routes/authRoutes.js';
import filmeRoutes from './routes/filmeRoutes.js';
import { naoEncontrado, tratarErros } from './middlewares/errorHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function criarApp() {
  const app = express();

  app.use(express.json({ limit: '100kb' }));
  app.use(express.static(path.join(__dirname, 'public')));

  app.use('/api/auth', authRoutes);
  app.use('/api/filmes', filmeRoutes);

  app.use(naoEncontrado);
  app.use(tratarErros);

  return app;
}

// Express 4 não trata rejeições de promise; o asyncHandler cobre as rotas.
// Express 5 não precisa dele, mas ele continua funcionando.
