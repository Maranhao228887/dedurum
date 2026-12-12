export function naoEncontrado(req, res, next) {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Rota não encontrada.' });
  }
  next();
}

// eslint-disable-next-line no-unused-vars
export function tratarErros(err, req, res, next) {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({ error: status === 500 ? 'Erro interno do servidor.' : err.message });
}

// Evita try/catch repetido em cada controller.
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
