// ==========================================================================
// 1. SELEÇÃO DE ELEMENTOS DO DOM
// ==========================================================================
const splashScreen = document.getElementById('splash-screen');
const authOverlay = document.getElementById('auth-overlay');
const emailLoginForm = document.getElementById('emailLoginForm');
const userEmailInput = document.getElementById('userEmail');
const userPasswordInput = document.getElementById('userPassword');
const btnToggleRegister = document.getElementById('btnToggleRegister');
const btnLogout = document.getElementById('btnLogout');

// Seções e Navegação
const tabSearchBtn = document.getElementById('tabSearchBtn');
const tabListBtn = document.getElementById('tabListBtn');
const searchSection = document.getElementById('searchSection');
const listSection = document.getElementById('listSection');
const catalogContainer = document.getElementById('catalogContainer');

// Elementos de Busca e Modal
const searchInput = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearchBtn');
const searchResults = document.getElementById('searchResults');
const searchResult = document.getElementById('searchResult');
const movieModal = document.getElementById('movieModal');
const closeModal = document.getElementById('closeModal');

let isRegisterMode = false;
let catalogoCache = [];
let debounceTimeout = null;

// ==========================================================================
// 2. CONTROLE DE ABAS E NAVEGAÇÃO
// ==========================================================================
window.trocarAba = function (aba) {
  if (aba === 'search') {
    if (tabSearchBtn) tabSearchBtn.classList.add('active');
    if (tabListBtn) tabListBtn.classList.remove('active');
    if (searchSection) searchSection.classList.add('active');
    if (listSection) listSection.classList.remove('active');
  } else {
    if (tabListBtn) tabListBtn.classList.add('active');
    if (tabSearchBtn) tabSearchBtn.classList.remove('active');
    if (listSection) listSection.classList.add('active');
    if (searchSection) searchSection.classList.remove('active');
    carregarFilmesDoCatalogo();
  }
};

// ==========================================================================
// 3. AUTENTICAÇÃO E SESSÃO DO USUÁRIO
// ==========================================================================
function getLoggedUser() {
  const user = localStorage.getItem('user');
  return user ? JSON.parse(user) : null;
}

function liberarAcessoApp(user) {
  if (authOverlay) {
    authOverlay.classList.add('hidden');
  }
  carregarFilmesDoCatalogo();
}

function bloquearAcessoApp() {
  if (authOverlay) {
    authOverlay.classList.remove('hidden');
  }
  if (catalogContainer) {
    catalogContainer.innerHTML = '';
  }
}

// Integração com Google Identity Services
window.handleCredentialResponse = function (response) {
  try {
    const base64Url = response.credential.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );

    const googleUser = JSON.parse(jsonPayload);
    const usuario = {
      name: googleUser.name,
      email: googleUser.email.toLowerCase(),
      picture: googleUser.picture
    };

    localStorage.setItem('user', JSON.stringify(usuario));
    liberarAcessoApp(usuario);
  } catch (err) {
    console.error('Erro no login Google:', err);
    alert('Não foi possível concluir o login com o Google.');
  }
};

if (btnToggleRegister) {
  btnToggleRegister.addEventListener('click', () => {
    isRegisterMode = !isRegisterMode;
    const submitBtn = emailLoginForm.querySelector('button[type="submit"]');

    if (isRegisterMode) {
      submitBtn.textContent = 'Criar Conta';
      btnToggleRegister.textContent = 'Já tem conta? Entrar';
    } else {
      submitBtn.textContent = 'Entrar com Senha';
      btnToggleRegister.textContent = 'Não tem conta? Cadastre-se';
    }
  });
}

if (emailLoginForm) {
  emailLoginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = userEmailInput.value.trim().toLowerCase();
    const senha = userPasswordInput.value;

    if (!email || !senha) {
      alert('Preencha todos os campos.');
      return;
    }

    if (isRegisterMode) {
      const nomePrompt = prompt('Digite seu nome:') || email.split('@')[0];
      try {
        const response = await fetch('/api/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nome: nomePrompt, email, senha })
        });
        const data = await response.json();

        if (!response.ok) {
          alert(data.error || 'Erro ao registrar.');
          return;
        }

        alert('Conta criada com sucesso! Faça login.');
        btnToggleRegister.click();
      } catch (err) {
        alert('Falha na comunicação com o servidor.');
      }
    } else {
      try {
        const response = await fetch('/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, senha })
        });
        const data = await response.json();

        if (!response.ok) {
          alert(data.error || 'E-mail ou senha incorretos.');
          return;
        }

        const usuario = { name: data.user.nome, email: data.user.email };
        localStorage.setItem('user', JSON.stringify(usuario));
        liberarAcessoApp(usuario);
      } catch (err) {
        alert('Falha na comunicação com o servidor.');
      }
    }
  });
}

if (btnLogout) {
  btnLogout.addEventListener('click', () => {
    localStorage.removeItem('user');
    bloquearAcessoApp();
  });
}

// ==========================================================================
// 4. PERSISTÊNCIA NO SQLITE VIA API
// ==========================================================================
async function carregarFilmesDoCatalogo() {
  const usuario = getLoggedUser();
  if (!usuario || !usuario.email) return;

  try {
    const res = await fetch(`/api/filmes?email=${encodeURIComponent(usuario.email)}`);
    if (!res.ok) return;

    catalogoCache = await res.json();
    renderizarCatalogo(catalogoCache);
  } catch (err) {
    console.error('Erro ao buscar catálogo:', err);
  }
}

function renderizarCatalogo(filmes) {
  if (!catalogContainer) return;
  catalogContainer.innerHTML = '';

  if (!filmes || filmes.length === 0) {
    catalogContainer.innerHTML = '<p class="aviso-vazio">Nenhum filme salvo no catálogo ainda.</p>';
    return;
  }

  filmes.forEach((filme) => {
    const card = document.createElement('div');
    card.classList.add('movie-card');
    card.dataset.id = filme.id;

    card.innerHTML = `
      <img src="${filme.capaUrl || 'assets/images/foto.png'}" alt="${filme.titulo}" class="movie-poster" />
      <div class="movie-info">
        <h3>${filme.titulo}</h3>
        <p class="movie-meta">${filme.ano || ''} • ${filme.genero || 'Filme'}</p>
        <p class="movie-status"><strong>Status:</strong> ${filme.status || 'Quero Assistir'}</p>
        ${filme.notaPessoal ? `<p class="movie-rating">★ Nota: ${filme.notaPessoal}/10</p>` : ''}
        ${filme.comentario ? `<p class="movie-comment">"${filme.comentario}"</p>` : ''}
        <button class="btn-remover" onclick="removerFilmeDoBanco('${filme.id}')">Excluir</button>
      </div>
    `;

    catalogContainer.appendChild(card);
  });
}

window.salvarFilmeNoBanco = async function (filme) {
  const usuario = getLoggedUser();
  if (!usuario || !usuario.email) {
    alert('Você precisa estar logado para salvar filmes!');
    bloquearAcessoApp();
    return;
  }

  const payload = {
    id: String(filme.id || filme.imdbID),
    titulo: filme.title || filme.titulo || filme.Title || 'Título não informado',
    tituloEn: filme.original_title || filme.tituloEn || null,
    tituloTraduzido: filme.tituloTraduzido || null,
    ano: (filme.release_date ? filme.release_date.split('-')[0] : '') || filme.ano || filme.Year || null,
    genero: filme.genero || (filme.genres ? filme.genres.map(g => g.name).join(', ') : null) || 'Geral',
    capaUrl: filme.poster_path ? `https://image.tmdb.org/t/p/w500${filme.poster_path}` : (filme.capaUrl || filme.Poster || null),
    status: filme.status || 'Quero Assistir',
    notaPessoal: filme.notaPessoal ? Number(filme.notaPessoal) : null,
    comentario: filme.comentario || null,
    usuarioEmail: usuario.email
  };

  try {
    const response = await fetch('/api/filmes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Erro ao persistir.');

    alert('Filme adicionado ao seu catálogo!');
    if (searchResults) searchResults.innerHTML = '';
    await carregarFilmesDoCatalogo();
  } catch (err) {
    console.error('Erro na requisição:', err);
    alert('Não foi possível salvar o filme.');
  }
};

window.removerFilmeDoBanco = async function (filmeId) {
  const usuario = getLoggedUser();
  if (!usuario || !usuario.email) return;

  if (!confirm('Deseja realmente remover este filme do seu catálogo?')) return;

  try {
    const response = await fetch(`/api/filmes/${encodeURIComponent(filmeId)}?email=${encodeURIComponent(usuario.email)}`, {
      method: 'DELETE'
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Erro ao deletar.');

    await carregarFilmesDoCatalogo();
  } catch (err) {
    console.error('Erro ao deletar filme:', err);
    alert('Não foi possível excluir o filme.');
  }
};

// ==========================================================================
// 5. FILTROS E ORDENAÇÃO
// ==========================================================================
window.filtrarLista = function (filtro) {
  document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
  if (event && event.target) event.target.classList.add('active');

  if (filtro === 'todos') {
    renderizarCatalogo(catalogoCache);
  } else {
    const filtrados = catalogoCache.filter(f => f.status === filtro);
    renderizarCatalogo(filtrados);
  }
};

window.ordenarLista = function (criterio) {
  let ordenados = [...catalogoCache];
  if (criterio === 'titulo') {
    ordenados.sort((a, b) => a.titulo.localeCompare(b.titulo));
  } else if (criterio === 'antigos') {
    ordenados.sort((a, b) => (a.ano || 0) - (b.ano || 0));
  } else {
    ordenados.sort((a, b) => (b.ano || 0) - (a.ano || 0));
  }
  renderizarCatalogo(ordenados);
};

// ==========================================================================
// 6. BUSCA DE FILMES EM TEMPO REAL E POR BOTÃO (TMDB)
// ==========================================================================
window.checarEnter = function (event) {
  if (event.key === 'Enter') buscarFilmes();
};

if (clearSearchBtn) {
  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    if (searchResults) searchResults.innerHTML = '';
    if (searchResult) searchResult.innerHTML = '';
  });
}

// Busca ao clicar no botão "Buscar"
window.buscarFilmes = async function () {
  const query = searchInput.value.trim();
  if (!query) return;

  try {
    const res = await fetch(`/api/filmes/buscar?nome=${encodeURIComponent(query)}`);
    const filmes = await res.json();

    if (searchResults) searchResults.innerHTML = '';
    if (searchResult) {
      searchResult.innerHTML = '';
      if (!filmes || filmes.length === 0) {
        searchResult.innerHTML = '<p class="aviso-vazio">Nenhum filme encontrado.</p>';
        return;
      }

      filmes.forEach(filme => {
        const titulo = filme.title || filme.titulo || 'Título não informado';
        const ano = (filme.release_date ? filme.release_date.split('-')[0] : '') || filme.ano || 'N/A';
        const poster = filme.poster_path 
          ? `https://image.tmdb.org/t/p/w200${filme.poster_path}` 
          : (filme.capaUrl || 'assets/images/foto.png');

        const item = document.createElement('div');
        item.classList.add('search-item-card');

        item.innerHTML = `
          <img src="${poster}" alt="${titulo}" />
          <div>
            <h4>${titulo} (${ano})</h4>
            <button class="btn-primary btn-sm" onclick='salvarFilmeNoBanco(${JSON.stringify(filme).replace(/'/g, "&apos;")})'>+ Salvar</button>
          </div>
        `;
        searchResult.appendChild(item);
      });
    }
  } catch (err) {
    console.error('Erro na busca:', err);
    if (searchResult) searchResult.innerHTML = '<p class="erro-busca">Erro ao conectar com o servidor.</p>';
  }
};

// Busca em tempo real no dropdown ao digitar
if (searchInput) {
  searchInput.addEventListener('input', () => {
    const query = searchInput.value.trim();
    clearTimeout(debounceTimeout);

    if (!query) {
      if (searchResults) searchResults.innerHTML = '';
      return;
    }

    debounceTimeout = setTimeout(async () => {
      try {
        const res = await fetch(`/api/filmes/buscar?nome=${encodeURIComponent(query)}`);
        const filmes = await res.json();

        if (!searchResults) return;
        searchResults.innerHTML = '';

        if (!filmes || filmes.length === 0) return;

        filmes.slice(0, 5).forEach(filme => {
          const titulo = filme.title || filme.titulo || 'Título não informado';
          const ano = (filme.release_date ? filme.release_date.split('-')[0] : '') || filme.ano || 'N/A';
          const poster = filme.poster_path 
            ? `https://image.tmdb.org/t/p/w92${filme.poster_path}` 
            : (filme.capaUrl || 'assets/images/foto.png');

          const divItem = document.createElement('div');
          divItem.classList.add('dropdown-item');
          divItem.innerHTML = `
            <img src="${poster}" alt="${titulo}" />
            <div class="dropdown-item-info">
              <strong>${titulo}</strong>
              <small>${ano}</small>
            </div>
          `;

          divItem.addEventListener('click', () => {
            window.salvarFilmeNoBanco(filme);
          });

          searchResults.appendChild(divItem);
        });
      } catch (err) {
        console.error('Erro nas sugestões:', err);
      }
    }, 300);
  });
}

// Fechar modal
if (closeModal) {
  closeModal.addEventListener('click', () => {
    if (movieModal) {
      movieModal.classList.remove('active');
      movieModal.setAttribute('aria-hidden', 'true');
    }
  });
}

// ==========================================================================
// 7. INICIALIZAÇÃO DA APLICAÇÃO
// ==========================================================================
window.addEventListener('DOMContentLoaded', () => {
  if (splashScreen) {
    setTimeout(() => {
      splashScreen.style.opacity = '0';
      setTimeout(() => {
        splashScreen.style.display = 'none';
      }, 300);
    }, 400);
  }

  const usuarioLogado = getLoggedUser();
  if (usuarioLogado && usuarioLogado.email) {
    liberarAcessoApp(usuarioLogado);
  } else {
    bloquearAcessoApp();
  }
});