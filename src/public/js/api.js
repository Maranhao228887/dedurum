// Camada única de acesso à API. Cookies de sessão vão automaticamente (same-origin).
let aoExpirarSessao = () => {};

export function definirAoExpirarSessao(fn) {
  aoExpirarSessao = fn;
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function requisitar(url, { method = 'GET', body, signal } = {}) {
  let res;
  try {
    res = await fetch(url, {
      method,
      signal,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('Falha na comunicação com o servidor.', 0);
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    // 401 em rotas protegidas = sessão expirou; /auth/login também devolve 401 (credencial errada).
    if (res.status === 401 && !url.startsWith('/api/auth/login') && !url.startsWith('/api/auth/google')) {
      aoExpirarSessao();
    }
    throw new ApiError(data.error || 'Erro inesperado.', res.status);
  }

  return data;
}

export const api = {
  registrar: (dados) => requisitar('/api/auth/register', { method: 'POST', body: dados }),
  login: (dados) => requisitar('/api/auth/login', { method: 'POST', body: dados }),
  loginGoogle: (credential) => requisitar('/api/auth/google', { method: 'POST', body: { credential } }),
  logout: () => requisitar('/api/auth/logout', { method: 'POST' }),
  me: () => requisitar('/api/auth/me'),

  listarFilmes: () => requisitar('/api/filmes'),
  salvarFilme: (filme) => requisitar('/api/filmes', { method: 'POST', body: filme }),
  removerFilme: (id) => requisitar(`/api/filmes/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  buscarFilmes: (nome, signal) => requisitar(`/api/filmes/buscar?nome=${encodeURIComponent(nome)}`, { signal })
};
