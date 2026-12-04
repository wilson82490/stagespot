import Booking from '../models/Booking.js';
import Space from '../models/Space.js';
import { quoteBooking } from '../utils/bookingMath.js';
import { httpError } from '../utils/httpError.js';
import { getStripe, isStripeConfigured } from '../utils/stripeClient.js';

// A checkout that was never finished should not block the room forever.
const HOLD_MINUTES = 30;

function populateBooking(id) {
  return Booking.findById(id)
    .populate('space', 'title address images pricePerHour category location')
    .populate('user', 'name email');
}

async function findOverlap(spaceId, startDate, endDate) {
  const holdSince = new Date(Date.now() - HOLD_MINUTES * 60 * 1000);

  // Two ranges overlap when each one starts before the other ends.
  return Booking.findOne({
    space: spaceId,
    startTime: { $lt: endDate },
    endTime: { $gt: startDate },
    $or: [
      { status: 'CONFIRMED' },
      { status: 'PENDING', createdAt: { $gte: holdSince } },
    ],
  });
}

export const createBooking = async (req, res, next) => {
  try {
    const space = await Space.findById(req.body.spaceId || req.body.space);
    if (!space) {
      throw httpError(404, 'Space not found.');
    }

    if (String(space.host) === String(req.user._id)) {
      throw httpError(400, 'You cannot book a space you host.');
    }

    const { totalPrice, startDate, endDate } = quoteBooking(
      space.pricePerHour,
      req.body.startTime,
      req.body.endTime
    );

    const overlap = await findOverlap(space._id, startDate, endDate);
    if (overlap) {
      throw httpError(409, 'That room is already booked for part of this time.');
    }

    const booking = await Booking.create({
      space: space._id,
      user: req.user._id,
      startTime: startDate,
      endTime: endDate,
      totalPrice,
      status: 'PENDING',
    });

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    let checkoutUrl;

    if (!isStripeConfigured()) {
      // Local demo: skip the card form and send the artist straight to confirmation.
      booking.stripeSessionId = `demo_${booking._id}`;
      await booking.save();
      checkoutUrl = `${clientUrl}/dashboard?booking=${booking._id}&demo=1`;
    } else {
      try {
        const stripe = getStripe();
        const session = await stripe.checkout.sessions.create({
          mode: 'payment',
          customer_email: req.user.email,
          client_reference_id: String(booking._id),
          metadata: { bookingId: String(booking._id) },
          line_items: [
            {
              quantity: 1,
              price_data: {
                currency: 'eur',
                unit_amount: Math.round(totalPrice * 100),
                product_data: {
                  name: space.title,
                  description: `Booking from ${startDate.toISOString()} to ${endDate.toISOString()}`,
                },
              },
            },
          ],
          success_url: `${clientUrl}/dashboard?booking=${booking._id}&session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${clientUrl}/spaces/${space._id}?booking=cancelled`,
        });

        booking.stripeSessionId = session.id;
        await booking.save();
        checkoutUrl = session.url;
      } catch (error) {
        await booking.deleteOne();
        console.error(error);
        throw httpError(502, 'Payment could not be started. The time slot was released.');
      }
    }

    const saved = await populateBooking(booking._id);
    res.status(201).json({
      booking: saved,
      checkoutUrl,
      demo: !isStripeConfigured(),
    });
  } catch (error) {
    next(error);
  }
};

export const getMyBookings = async (req, res, next) => {
  try {
    let filter;

    if (req.user.role === 'HOST') {
      const spaces = await Space.find({ host: req.user._id }).select('_id');
      filter = { space: { $in: spaces.map((space) => space._id) } };
    } else {
      filter = { user: req.user._id };
    }

    const bookings = await Booking.find(filter)
      .populate('space', 'title address images pricePerHour category location')
      .populate('user', 'name email')
      .sort({ startTime: -1 });

    res.json(bookings);
  } catch (error) {
    next(error);
  }
};

export const confirmBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      throw httpError(404, 'Booking not found.');
    }

    if (String(booking.user) !== String(req.user._id)) {
      throw httpError(403, 'You can only confirm your own booking.');
    }

    if (booking.status === 'CANCELLED') {
      throw httpError(400, 'This booking was cancelled.');
    }

    if (booking.status === 'CONFIRMED') {
      res.json(await populateBooking(booking._id));
      return;
    }

    const isDemo = String(booking.stripeSessionId || '').startsWith('demo_');

    if (!isDemo) {
      const sessionId = req.body.sessionId;
      if (!sessionId || sessionId !== booking.stripeSessionId) {
        throw httpError(400, 'Missing or mismatched payment session.');
      }

      const stripe = getStripe();
      if (!stripe) {
        throw httpError(500, 'Stripe is not configured.');
      }

      const session = await stripe.checkout.sessions.retrieve(sessionId);
      if (session.payment_status !== 'paid') {
        throw httpError(400, 'Payment is not complete yet.');
      }
    }

    const accessCode = String(Math.floor(1000 + Math.random() * 9000));

    // Update only if it is still pending, so a double click cannot mint two PINs.
    const updated = await Booking.findOneAndUpdate(
      { _id: booking._id, status: 'PENDING' },
      { status: 'CONFIRMED', accessCode },
      { new: true }
    );

    res.json(await populateBooking((updated || booking)._id));
  } catch (error) {
    next(error);
  }
};

export const cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      throw httpError(404, 'Booking not found.');
    }

    if (String(booking.user) !== String(req.user._id)) {
      throw httpError(403, 'You can only cancel your own booking.');
    }

    if (booking.status !== 'CANCELLED') {
      booking.status = 'CANCELLED';
      await booking.save();
    }

    res.json(await populateBooking(booking._id));
  } catch (error) {
    next(error);
  }
};
