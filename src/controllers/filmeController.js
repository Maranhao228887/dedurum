import * as filmeService from '../services/filmeService.js';
import { buscarFilmes } from '../services/omdbService.js';

// Sempre devolve um array (o front usa a mesma resposta para botão e sugestões).
export async function pesquisar(req, res) {
  const termo = String(req.query.nome || req.query.query || '').trim();
  if (!termo) return res.status(400).json({ error: 'Parâmetro de busca não informado.' });

  try {
    res.json(await buscarFilmes(termo));
  } catch (err) {
    console.error('Erro ao consultar OMDb:', err.message);
    res.status(502).json({ error: 'Erro ao buscar filmes no provedor.' });
  }
}

export async function listar(req, res) {
  res.json(await filmeService.listar(req.user.email));
}

export async function criar(req, res) {
  await filmeService.salvar(req.user.email, req.body);
  res.status(201).json({ success: true, message: 'Filme adicionado ao catálogo!' });
}

export async function atualizar(req, res) {
  await filmeService.atualizar(req.user.email, req.params.id, req.body);
  res.json({ success: true });
}

export async function remover(req, res) {
  await filmeService.remover(req.user.email, req.params.id);
  res.json({ success: true, message: 'Filme removido com sucesso.' });
}
