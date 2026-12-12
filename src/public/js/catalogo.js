import { api } from './api.js';
import { criarImagem, el, limpar, refs } from './dom.js';
import { state } from './state.js';

// ---------- Render ----------
function criarCard(filme) {
  const titulo = filme.tituloTraduzido || filme.titulo || 'Filme sem título';
  const temNota = filme.notaPessoal !== null && filme.notaPessoal !== undefined && filme.notaPessoal !== '';

  return el(
    'div',
    { class: 'movie-card', dataset: { id: filme.id } },
    criarImagem(filme.capaUrl, titulo, { class: 'movie-poster' }),
    el(
      'div',
      { class: 'movie-info' },
      el('h3', {}, titulo),
      el('p', { class: 'movie-meta' }, `${filme.ano || 'N/A'} • ${filme.genero || 'Filme'}`),
      el('p', { class: 'movie-status' }, el('strong', {}, 'Status: '), filme.status || 'Quero Assistir'),
      temNota && el('p', { class: 'movie-rating' }, `★ Nota: ${filme.notaPessoal}/10`),
      filme.comentario && el('p', { class: 'movie-comment' }, `"${filme.comentario}"`),
      el('button', { class: 'btn-remover', type: 'button', onClick: () => remover(filme.id) }, 'Excluir')
    )
  );
}

function aplicarFiltroEOrdem() {
  let lista = [...state.catalogo];

  if (state.filtroAtual !== 'todos') {
    lista = lista.filter((f) => f.status === state.filtroAtual);
  }

  const ano = (f) => Number(f.ano) || 0;
  if (state.ordemAtual === 'titulo') {
    lista.sort((a, b) => (a.titulo || '').localeCompare(b.titulo || '', 'pt-BR'));
  } else if (state.ordemAtual === 'antigos') {
    lista.sort((a, b) => ano(a) - ano(b));
  } else if (state.ordemAtual === 'novos') {
    lista.sort((a, b) => ano(b) - ano(a));
  } // 'recentes' = ordem do servidor (criadoEm DESC)

  return lista;
}

export function renderizarCatalogo() {
  const container = refs.catalogContainer;
  if (!container) return;
  limpar(container);

  const lista = aplicarFiltroEOrdem();

  if (lista.length === 0) {
    container.append(el('p', { class: 'aviso-vazio' }, 'Nenhum filme salvo no catálogo ainda.'));
    return;
  }

  container.append(...lista.map(criarCard));
}

export function limparCatalogo() {
  limpar(refs.catalogContainer);
}

// ---------- Dados ----------
export async function carregarCatalogo() {
  if (!state.usuario) return;
  try {
    state.catalogo = await api.listarFilmes();
    renderizarCatalogo();
  } catch (err) {
    console.error('Erro ao buscar catálogo:', err);
  }
}

export async function salvarFilmePorId(id) {
  const filme = state.resultadosBusca.get(String(id));
  if (!filme) return alert('Selecione um filme válido para salvar.');

  try {
    await api.salvarFilme({
      id: filme.id,
      titulo: filme.titulo,
      ano: filme.ano,
      genero: filme.genero,
      capaUrl: filme.capaUrl
    });
    alert('Filme adicionado ao seu catálogo!');
    limpar(refs.searchResults);
    await carregarCatalogo();
  } catch (err) {
    alert(err.message);
  }
}

async function remover(id) {
  if (!confirm('Deseja realmente remover este filme do seu catálogo?')) return;
  try {
    await api.removerFilme(id);
    await carregarCatalogo();
  } catch (err) {
    alert(err.message || 'Não foi possível excluir o filme.');
  }
}

// ---------- Filtros e ordenação (chamados pelo HTML) ----------
export function filtrarLista(filtro, evt) {
  state.filtroAtual = filtro;
  document.querySelectorAll('.filter-btn').forEach((btn) => btn.classList.remove('active'));
  const evento = evt ?? window.event;
  const alvo = evento?.currentTarget || evento?.target;
  alvo?.classList?.add('active');
  renderizarCatalogo();
}

export function ordenarLista(criterio) {
  state.ordemAtual = criterio;
  renderizarCatalogo();
}