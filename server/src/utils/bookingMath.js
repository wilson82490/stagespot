import { httpError } from './httpError.js';

const MS_PER_HOUR = 1000 * 60 * 60;

/**
 * Turn a start/end pair into a price.
 * The client shows the same math live, but the server is the source of truth.
 */
export function quoteBooking(pricePerHour, start, end) {
  const startDate = new Date(start);
  const endDate = new Date(end);

  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    throw httpError(400, 'Start and end must be valid dates.');
  }

  if (startDate.getTime() < Date.now() - 60 * 1000) {
    throw httpError(400, 'Start time must be in the future.');
  }

  const hours = (endDate.getTime() - startDate.getTime()) / MS_PER_HOUR;

  if (hours < 1) {
    throw httpError(400, 'Bookings must be at least 1 hour.');
  }

  if (hours > 24) {
    throw httpError(400, 'Bookings cannot be longer than 24 hours.');
  }

  const totalPrice = Math.round(hours * Number(pricePerHour) * 100) / 100;

  return { hours, totalPrice, startDate, endDate };
}
