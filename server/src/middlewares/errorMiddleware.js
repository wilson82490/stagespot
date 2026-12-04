export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    next(err);
    return;
  }

  let statusCode = err.statusCode || 500;
  let message = err.message || 'Something went wrong.';

  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((item) => item.message)
      .join(' ');
  }

  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'That id is not valid.';
  }

  if (err.code === 11000) {
    statusCode = 400;
    message = 'An account with that email already exists.';
  }

  if (statusCode === 500) {
    console.error(err);
    if (process.env.NODE_ENV === 'production') {
      message = 'Something went wrong.';
    }
  }

  res.status(statusCode).json({ message });
}
