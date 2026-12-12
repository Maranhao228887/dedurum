import { Router } from 'express';
import * as filmes from '../controllers/filmeController.js';
import { exigirLogin } from '../middlewares/auth.js';
import { asyncHandler } from '../middlewares/errorHandler.js';

const router = Router();

router.use(exigirLogin);

// /buscar deve vir antes de /:id
router.get('/buscar', asyncHandler(filmes.pesquisar));
router.get('/', asyncHandler(filmes.listar));
router.post('/', asyncHandler(filmes.criar));
router.put('/:id', asyncHandler(filmes.atualizar));
router.delete('/:id', asyncHandler(filmes.remover));

export default router;
