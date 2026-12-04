import { Router } from 'express';
import { matchSpaces } from '../controllers/aiController.js';

const router = Router();

router.post('/match', matchSpaces);

export default router;
