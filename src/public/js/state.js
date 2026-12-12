// Estado compartilhado da aplicação (único ponto de verdade).
export const state = {
  usuario: null,
  catalogo: [],
  filtroAtual: 'todos',
  ordemAtual: 'recentes',
  resultadosBusca: new Map()
};
