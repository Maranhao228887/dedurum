import os from 'os';
import { config } from './src/config/env.js';
import { initDb } from './src/database/db.js';
import { criarApp } from './src/app.js';

function ipLocal() {
  for (const redes of Object.values(os.networkInterfaces())) {
    for (const rede of redes || []) {
      if (rede.family === 'IPv4' && !rede.internal) return rede.address;
    }
  }
  return null;
}

try {
  await initDb(); // falha cedo se o banco ou a migração tiverem problema
} catch (err) {
  console.error('Erro ao inicializar o banco de dados:', err);
  process.exit(1);
}

if (!config.omdbApiKey) {
  console.warn('⚠️  OMDB_API_KEY não definida no .env — a busca de filmes não vai funcionar.');
}

criarApp().listen(config.port, '0.0.0.0', () => {
  const ip = ipLocal();
  console.log('\n Servidor Cineflix ativo!');
  console.log(`> No PC:      http://localhost:${config.port}`);
  if (ip) console.log(`> No celular: http://${ip}:${config.port}`);
  console.log('');
});
