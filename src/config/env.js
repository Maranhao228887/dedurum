import 'dotenv/config';
import crypto from 'crypto';

const isProd = process.env.NODE_ENV === 'production';

if (isProd && !process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET é obrigatório em produção.');
}

export const config = {
  port: Number(process.env.PORT) || 3000,
  isProd,
  omdbApiKey: process.env.OMDB_API_KEY,
  omdbBaseUrl: process.env.OMDB_BASE_URL || 'https://www.omdbapi.com/',
  // Em desenvolvimento, gera um segredo aleatório (sessões caem ao reiniciar).
  sessionSecret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  sessionTtlMs: 1000 * 60 * 60 * 24 * 7, // 7 dias
  googleClientId: process.env.GOOGLE_CLIENT_ID || null,
  dbFile: process.env.DB_FILE || 'cineflix.db'
};
