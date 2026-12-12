import * as filmes from '../repositories/filmeRepository.js';
import { buscarDetalhes } from './omdbService.js';

const STATUS_VALIDOS = ['Quero Assistir', 'Assistindo', 'Já Assistido'];

function erro(status, mensagem) {
  return Object.assign(new Error(mensagem), { status });
}

function texto(valor, max = 500) {
  if (valor === undefined || valor === null) return null;
  const s = String(valor).trim();
  return s ? s.slice(0, max) : null;
}

function validarNota(valor) {
  if (valor === undefined || valor === null || valor === '') return null; // 0 continua sendo nota válida
  const n = Number(valor);
  if (Number.isNaN(n) || n < 0 || n > 10) throw erro(400, 'A nota deve estar entre 0 e 10.');
  return n;
}

function validarStatus(valor) {
  if (!valor) return 'Quero Assistir';
  if (!STATUS_VALIDOS.includes(valor)) throw erro(400, `Status inválido. Use: ${STATUS_VALIDOS.join(', ')}.`);
  return valor;
}

export const listar = (email) => filmes.listarPorUsuario(email);

export async function salvar(email, dados) {
  const id = texto(dados.id, 50);
  let titulo = texto(dados.titulo, 300);
  if (!id || !titulo) throw erro(400, 'ID e título são obrigatórios.');

  let genero = texto(dados.genero, 200);
  let ano = texto(dados.ano, 20);
  let capaUrl = texto(dados.capaUrl, 1000);

  // A busca por lista da OMDb não traz gênero: completa pelo imdbID (best-effort).
  if (!genero && /^tt\d+$/.test(id)) {
    try {
      const detalhes = await buscarDetalhes(id);
      if (detalhes) {
        genero = detalhes.genero;
        ano = ano || detalhes.ano;
        capaUrl = capaUrl || detalhes.capaUrl;
        titulo = titulo || detalhes.titulo;
      }
    } catch (err) {
      console.warn('Não foi possível obter detalhes na OMDb:', err.message);
    }
  }

  const inserido = await filmes.inserir({
    id,
    usuarioEmail: email,
    titulo,
    tituloEn: texto(dados.tituloEn, 300),
    tituloTraduzido: texto(dados.tituloTraduzido, 300),
    ano,
    genero: genero || 'Filme',
    capaUrl,
    status: validarStatus(dados.status),
    notaPessoal: validarNota(dados.notaPessoal),
    comentario: texto(dados.comentario, 1000)
  });

  if (!inserido) throw erro(409, 'Este filme já está no seu catálogo.');
}

export async function atualizar(email, id, dados) {
  const ok = await filmes.atualizar(id, email, {
    status: dados.status ? validarStatus(dados.status) : null,
    notaPessoal: validarNota(dados.notaPessoal),
    comentario: texto(dados.comentario, 1000)
  });
  if (!ok) throw erro(404, 'Filme não encontrado no seu catálogo.');
}

export async function remover(email, id) {
  const ok = await filmes.remover(id, email);
  if (!ok) throw erro(404, 'Filme não encontrado no seu catálogo.');
}
