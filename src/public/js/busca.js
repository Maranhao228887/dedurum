import { api } from './api.js';
import { criarImagem, el, limpar, refs } from './dom.js';
import { salvarFilmePorId } from './catalogo.js';
import { state } from './state.js';

const DEBOUNCE_MS = 300;
let debounceTimeout = null;
let controladorSugestoes = null;
let controladorBusca = null;

const textoAno = (filme) => filme.ano || 'N/A';

function registrar(filme) {
  state.resultadosBusca.set(String(filme.id), filme);
}

// ---------- Busca principal (botão / Enter / clique na sugestão) ----------
export async function buscarFilme() {
  const query = refs.searchInput?.value.trim();
  if (!query || !refs.searchResult) return;

  limpar(refs.searchResults);
  refs.searchResult.replaceChildren(el('p', { class: 'aviso-busca' }, 'Buscando filmes...'));

  controladorBusca?.abort();
  controladorBusca = new AbortController();

  try {
    const filmes = await api.buscarFilmes(query, controladorBusca.signal);
    limpar(refs.searchResult);

    if (filmes.length === 0) {
      refs.searchResult.append(el('p', { class: 'aviso-vazio erro-busca' }, 'Nenhum filme encontrado.'));
      return;
    }

    filmes.forEach(registrar);
    refs.searchResult.append(...filmes.map(criarItemResultado));
  } catch (err) {
    if (err.name === 'AbortError') return;
    console.error('Erro na busca:', err);
    refs.searchResult.replaceChildren(el('p', { class: 'erro-busca' }, 'Erro ao processar busca.'));
  }
}

function criarItemResultado(filme) {
  return el(
    'div',
    { class: 'search-item-card' },
    criarImagem(filme.capaUrl, filme.titulo, { class: 'search-item-capa' }),
    el(
      'div',
      {},
      el('h4', { class: 'search-item-titulo' }, `${filme.titulo} (${textoAno(filme)})`),
      el(
        'button',
        { class: 'btn-primary btn-sm', type: 'button', onClick: () => salvarFilmePorId(filme.id) },
        '+ Salvar'
      )
    )
  );
}

// ---------- Sugestões em tempo real ----------
function criarItemSugestao(filme) {
  return el(
    'div',
    {
      class: 'dropdown-item',
      onClick: () => {
        refs.searchInput.value = filme.titulo;
        limpar(refs.searchResults);
        buscarFilme();
      }
    },
    criarImagem(filme.capaUrl, filme.titulo, { class: 'dropdown-item-capa' }),
    el(
      'div',
      { class: 'dropdown-item-info' },
      el('strong', { class: 'dropdown-item-titulo' }, filme.titulo),
      el('small', { class: 'dropdown-item-meta' }, textoAno(filme))
    )
  );
}

async function buscarSugestoes(query) {
  controladorSugestoes?.abort(); // evita respostas antigas sobrescrevendo as novas
  controladorSugestoes = new AbortController();

  try {
    const filmes = await api.buscarFilmes(query, controladorSugestoes.signal);
    limpar(refs.searchResults);
    const top = filmes.slice(0, 5);
    top.forEach(registrar);
    refs.searchResults.append(...top.map(criarItemSugestao));
  } catch (err) {
    if (err.name !== 'AbortError') console.error('Erro nas sugestões:', err);
  }
}

export function iniciarBusca() {
  const { searchInput, clearSearchBtn } = refs;
  if (!searchInput) return;

  searchInput.addEventListener('input', () => {
    clearTimeout(debounceTimeout);
    const query = searchInput.value.trim();

    if (!query) {
      controladorSugestoes?.abort();
      limpar(refs.searchResults);
      return;
    }
    debounceTimeout = setTimeout(() => buscarSugestoes(query), DEBOUNCE_MS);
  });

  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') buscarFilme();
  });

  clearSearchBtn?.addEventListener('click', () => {
    searchInput.value = '';
    controladorSugestoes?.abort();
    controladorBusca?.abort();
    limpar(refs.searchResults);
    limpar(refs.searchResult);
  });
}

export function limparBusca() {
  limpar(refs.searchResults);
  limpar(refs.searchResult);
  state.resultadosBusca.clear();
}
