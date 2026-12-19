const errorHandler = (err, req, res, next) => {
  let status = err.statusCode || err.status || 500;
  let message = err.message || 'Internal Server Error';

  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `Duplicate value for ${field}`;
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    status = 401;
    message = 'Invalid or expired token';
  }

  // Guard against invalid status codes
  if (!Number.isInteger(status) || status < 400 || status > 599) {
    status = 500;
  }

  // NEW: log server errors, and hide internal details in production
  if (status >= 500) {
    if (process.env.NODE_ENV !== 'test') console.error(err);
    if (process.env.NODE_ENV === 'production') message = 'Internal Server Error';
  }

  const body = { success: false, message };
  if (process.env.NODE_ENV !== 'production') body.stack = err.stack;

  res.status(status).json(body);
};

module.exports = errorHandler;