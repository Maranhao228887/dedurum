import axios from 'axios';
import { config } from '../config/env.js';

const CAPA_PADRAO = '/assets/images/foto.png';

const http = axios.create({
  baseURL: config.omdbBaseUrl,
  timeout: 8000
});

function normalizarCapa(poster) {
  return poster && poster !== 'N/A' ? poster : CAPA_PADRAO;
}

async function consultar(params) {
  if (!config.omdbApiKey) {
    throw new Error('OMDB_API_KEY não configurada no .env');
  }
  const { data } = await http.get('', { params: { ...params, apikey: config.omdbApiKey } });
  return data;
}

// Lista resultados de busca (até 10 por página).
export async function buscarFilmes(titulo, pagina = 1) {
  const data = await consultar({ s: titulo, type: 'movie', page: pagina });

  if (data?.Response !== 'True' || !Array.isArray(data.Search)) return [];

  return data.Search.map((f) => ({
    id: f.imdbID,
    titulo: f.Title,
    ano: f.Year,
    capaUrl: normalizarCapa(f.Poster)
  }));
}

// Detalhes completos (inclui gênero) a partir do imdbID.
export async function buscarDetalhes(imdbID) {
  const data = await consultar({ i: imdbID });

  if (data?.Response !== 'True') return null;

  return {
    id: data.imdbID,
    titulo: data.Title,
    ano: data.Year,
    genero: data.Genre && data.Genre !== 'N/A' ? data.Genre : null,
    capaUrl: normalizarCapa(data.Poster)
  };
}
