document.addEventListener('DOMContentLoaded', () => {
  // 1. Elementos da interface (tenta os seletores mais comuns do seu HTML)
  const inputBusca = document.querySelector('input[type="text"]') || document.getElementById('inputBusca');
  const btnBuscar = document.querySelector('button.bg-red-600') || document.querySelector('button') || document.getElementById('btnBuscar');
  // Procura a tela de loading/splash e oculta
  const loadingScreen = document.getElementById('loading') || 
                        document.getElementById('splash') || 
                        document.querySelector('.loading-screen') ||
                        document.querySelector('.splash-screen');
  
  if (loadingScreen) {
    loadingScreen.style.display = 'none';
  }
  // Container onde a lista de sugestões suspensa é exibida
  let containerSugestoes = document.getElementById('sugestoesBusca') || document.querySelector('.sugestoes-container');

  // Caso o container da lista ainda não exista no HTML, cria dinamicamente logo abaixo do input
  if (!containerSugestoes && inputBusca) {
    containerSugestoes = document.createElement('div');
    containerSugestoes.id = 'sugestoesBusca';
    containerSugestoes.className = 'absolute left-0 right-0 top-full mt-2 bg-slate-900/95 border border-slate-800 rounded-xl overflow-hidden shadow-2xl z-50 hidden max-h-96 overflow-y-auto backdrop-blur-md';
    if (inputBusca.parentElement) {
      inputBusca.parentElement.style.position = 'relative';
      inputBusca.parentElement.appendChild(containerSugestoes);
    }
  }

  // Imagem reserva padrão para evitar o ícone de imagem quebrada
  const PLACEHOLDER_IMG = 'https://via.placeholder.com/92x138/1e293b/94a3b8?text=Sem+Foto';

  // 2. Função de requisição para o Backend
  async function realizarBusca(termo) {
    if (!termo || termo.trim().length === 0) {
      if (containerSugestoes) {
        containerSugestoes.innerHTML = '';
        containerSugestoes.classList.add('hidden');
      }
      return;
    }

    try {
      // Faz a requisição na rota do backend (testa /api/filmes/busca ou rota padrão /filmes)
      let url = `/api/filmes/busca?query=${encodeURIComponent(termo.trim())}`;
      let response = await fetch(url);

      // Se a rota não responder 200, tenta a rota alternativa comum
      if (!response.ok && response.status === 404) {
        response = await fetch(`/api/filmes?busca=${encodeURIComponent(termo.trim())}`);
      }

      if (!response.ok) {
        throw new Error(`Erro de rede: ${response.status}`);
      }

      const data = await response.json();

      // Normalização: OMDb devolve data.Search; TMDb devolve data.results; rotas personalizadas devolvem array direto
      let listaFilmes = [];
      if (Array.isArray(data)) {
        listaFilmes = data;
      } else if (data.Search && Array.isArray(data.Search)) {
        listaFilmes = data.Search;
      } else if (data.results && Array.isArray(data.results)) {
        listaFilmes = data.results;
      } else if (data.filmes && Array.isArray(data.filmes)) {
        listaFilmes = data.filmes;
      }

      renderizarListaSugestoes(listaFilmes);
    } catch (erro) {
      console.error('Erro ao realizar busca de filmes:', erro);
      if (containerSugestoes) {
        containerSugestoes.innerHTML = `
          <div class="p-4 text-center text-red-400 text-sm">
            Erro ao conectar com a busca. Verifique o servidor.
          </div>
        `;
        containerSugestoes.classList.remove('hidden');
      }
    }
  }

  // 3. Renderização visual da lista com os dados protegidos
  function renderizarListaSugestoes(filmes) {
    if (!containerSugestoes) return;

    if (!filmes || filmes.length === 0) {
      containerSugestoes.innerHTML = `
        <div class="p-4 text-center text-slate-400 text-sm">
          Nenhum filme encontrado.
        </div>
      `;
      containerSugestoes.classList.remove('hidden');
      return;
    }

    containerSugestoes.innerHTML = filmes.slice(0, 8).map(filme => {
      // Suporte duplo: OMDb (Title, Year, Poster) e TMDb/Custom (title, release_date, poster_path)
      const titulo = filme.Title || filme.title || filme.nome || 'Título não informado';
      
      let ano = filme.Year || filme.release_date || filme.ano || 'N/A';
      if (ano && typeof ano === 'string' && ano.includes('-')) {
        ano = ano.split('-')[0];
      }

      // Trata a imagem do pôster
      let poster = filme.Poster || filme.poster_path || filme.poster || filme.imagem;
      if (!poster || poster === 'N/A') {
        poster = PLACEHOLDER_IMG;
      } else if (poster.startsWith('/')) {
        poster = `https://image.tmdb.org/t/p/w200${poster}`;
      }

      const id = filme.imdbID || filme.id || '';

      return `
        <div class="item-sugestao flex items-center gap-3 p-3 hover:bg-slate-800/80 cursor-pointer transition-colors border-b border-slate-800/50 last:border-0"
             onclick="abrirDetalhesFilme('${id}', '${titulo.replace(/'/g, "\\'")}')">
          <img src="${poster}" 
               alt="${titulo}" 
               class="w-10 h-14 object-cover rounded bg-slate-950 flex-shrink-0"
               onerror="this.onerror=null; this.src='${PLACEHOLDER_IMG}';" />
          <div class="flex flex-col text-left overflow-hidden">
            <span class="font-medium text-sm text-slate-100 truncate">${titulo}</span>
            <span class="text-xs text-slate-400 font-mono mt-0.5">${ano}</span>
          </div>
        </div>
      `;
    }).join('');

    containerSugestoes.classList.remove('hidden');
  }

  // 4. Eventos do Input de Busca (Debounce)
  if (inputBusca) {
    let timeoutBusca = null;

    inputBusca.addEventListener('input', (e) => {
      clearTimeout(timeoutBusca);
      const valor = e.target.value;
      timeoutBusca = setTimeout(() => {
        realizarBusca(valor);
      }, 300);
    });

    inputBusca.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        realizarBusca(inputBusca.value);
      }
    });
  }

  // 5. Botão Buscar
  if (btnBuscar) {
    btnBuscar.addEventListener('click', (e) => {
      e.preventDefault();
      if (inputBusca) realizarBusca(inputBusca.value);
    });
  }

  // Fecha o dropdown se o usuário clicar fora
  document.addEventListener('click', (e) => {
    if (containerSugestoes && inputBusca && !inputBusca.contains(e.target) && !containerSugestoes.contains(e.target)) {
      containerSugestoes.classList.add('hidden');
    }
  });
});

// 6. Função de clique no filme da lista
function abrirDetalhesFilme(id, titulo) {
  console.log('Filme selecionado:', id, titulo);
  // Se você tiver uma página de detalhes ou modal, configure aqui:
  // window.location.href = `/filme.html?id=${id}`;
}