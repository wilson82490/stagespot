import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    space: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Space',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    startTime: {
      type: Date,
      required: true,
    },
    endTime: {
      type: Date,
      required: true,
    },
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['PENDING', 'CONFIRMED', 'CANCELLED'],
      default: 'PENDING',
    },
    // Four-digit door PIN. Empty until the booking is confirmed.
    accessCode: {
      type: String,
      match: [/^\d{4}$/, 'Access code must be a 4-digit PIN.'],
    },
    stripeSessionId: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

bookingSchema.index({ space: 1, startTime: 1, endTime: 1 });

const Booking = mongoose.model('Booking', bookingSchema);

export default Booking;
