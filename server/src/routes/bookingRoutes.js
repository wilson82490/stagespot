import { Router } from 'express';
import {
  cancelBooking,
  confirmBooking,
  createBooking,
  getMyBookings,
} from '../controllers/bookingController.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = Router();

router.post('/', protect, createBooking);
router.get('/my-bookings', protect, getMyBookings);
router.post('/confirm/:id', protect, confirmBooking);
router.post('/:id/cancel', protect, cancelBooking);

export default router;
