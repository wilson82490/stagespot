import { Router } from 'express';
import { createSpace, getMySpaces, getSpace, getSpaces } from '../controllers/spaceController.js';
import { isHost, protect } from '../middlewares/authMiddleware.js';
import { uploadSpaceImages } from '../middlewares/upload.js';

const router = Router();

router.get('/', getSpaces);
// Registered before /:id so "mine" is not treated as a space id.
router.get('/mine', protect, isHost, getMySpaces);
router.get('/:id', getSpace);
router.post('/', protect, isHost, uploadSpaceImages, createSpace);

export default router;
