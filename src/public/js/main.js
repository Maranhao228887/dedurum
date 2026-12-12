// Ponto de entrada. Carregue no HTML com: <script type="module" src="js/main.js"></script>
import { iniciarAuth } from './auth.js';
import { buscarFilme, iniciarBusca, limparBusca } from './busca.js';
import { carregarCatalogo, filtrarLista, limparCatalogo, ordenarLista, salvarFilmePorId } from './catalogo.js';
import { esconderSplash, iniciarModal, trocarAba } from './navegacao.js';

// Funções chamadas por atributos inline (onclick="...") do HTML.
// Módulos ES não vazam para o escopo global, então expomos só o necessário.
Object.assign(window, {
  trocarAba,
  filtrarLista,
  ordenarLista,
  buscarFilme,
  buscarFilmes: buscarFilme,
  salvarFilme: salvarFilmePorId,
  salvarFilmePorId,
  carregarMinhaLista: carregarCatalogo,
  checarEnter: (e) => {
    if (e.key === 'Enter') buscarFilme();
  }
});

esconderSplash();
iniciarModal();
iniciarBusca();

iniciarAuth({
  onLogin: () => carregarCatalogo(),
  onLogout: () => {
    limparCatalogo();
    limparBusca();
  }
});
