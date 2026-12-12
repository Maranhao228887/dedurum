import { refs } from './dom.js';
import { carregarCatalogo } from './catalogo.js';

export function trocarAba(aba) {
  const naBusca = aba === 'search';

  refs.tabSearchBtn?.classList.toggle('active', naBusca);
  refs.tabListBtn?.classList.toggle('active', !naBusca);
  refs.searchSection?.classList.toggle('active', naBusca);
  refs.listSection?.classList.toggle('active', !naBusca);

  if (!naBusca) carregarCatalogo();
}

export function iniciarModal() {
  refs.closeModal?.addEventListener('click', () => {
    refs.movieModal?.classList.remove('active');
    refs.movieModal?.setAttribute('aria-hidden', 'true');
  });
}

export function esconderSplash() {
  const splash = refs.splashScreen;
  if (!splash) return;

  setTimeout(() => {
    splash.style.opacity = '0';
    setTimeout(() => {
      splash.style.display = 'none';
    }, 300);
  }, 400);
}
