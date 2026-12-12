// Referências ao DOM e helper para criar elementos sem innerHTML (evita XSS).
export const CAPA_PADRAO = '/assets/images/foto.png';

export const refs = {
  splashScreen: document.getElementById('splash-screen'),
  authOverlay: document.getElementById('auth-overlay'),
  emailLoginForm: document.getElementById('emailLoginForm'),
  userEmailInput: document.getElementById('userEmail'),
  userPasswordInput: document.getElementById('userPassword'),
  btnToggleRegister: document.getElementById('btnToggleRegister'),
  btnLogout: document.getElementById('btnLogout'),

  tabSearchBtn: document.getElementById('tabSearchBtn'),
  tabListBtn: document.getElementById('tabListBtn'),
  searchSection: document.getElementById('searchSection'),
  listSection: document.getElementById('listSection'),
  catalogContainer: document.getElementById('catalogContainer'),

  searchInput: document.getElementById('searchInput'),
  clearSearchBtn: document.getElementById('clearSearchBtn'),
  searchResults: document.getElementById('searchResults'), // dropdown de sugestões
  searchResult: document.getElementById('searchResult'), // resultado do botão "Buscar"

  movieModal: document.getElementById('movieModal'),
  closeModal: document.getElementById('closeModal')
};

/**
 * el('div', { class: 'card', onClick: fn }, filho1, 'texto')
 * Texto sempre entra como textContent — nunca interpretado como HTML.
 */
export function el(tag, props = {}, ...filhos) {
  const node = document.createElement(tag);

  for (const [chave, valor] of Object.entries(props)) {
    if (valor === null || valor === undefined || valor === false) continue;

    if (chave === 'class') node.className = valor;
    else if (chave === 'dataset') Object.assign(node.dataset, valor);
    else if (chave === 'style' && typeof valor === 'object') Object.assign(node.style, valor);
    else if (chave.startsWith('on') && typeof valor === 'function') {
      node.addEventListener(chave.slice(2).toLowerCase(), valor);
    } else node.setAttribute(chave, valor);
  }

  for (const filho of filhos.flat()) {
    if (filho === null || filho === undefined || filho === false) continue;
    node.append(filho instanceof Node ? filho : document.createTextNode(String(filho)));
  }

  return node;
}

export function limpar(node) {
  if (node) node.replaceChildren();
}

// Imagem com fallback local (sem depender de serviços externos de placeholder).
export function criarImagem(src, alt, props = {}) {
  const img = el('img', { src: src || CAPA_PADRAO, alt: alt || '', loading: 'lazy', ...props });
  img.addEventListener(
    'error',
    () => {
      if (!img.src.endsWith(CAPA_PADRAO)) img.src = CAPA_PADRAO;
    },
    { once: true }
  );
  return img;
}
