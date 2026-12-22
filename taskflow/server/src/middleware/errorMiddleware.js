// One place that turns every error into a consistent JSON response.
export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

const isDatabaseDown = (err) =>
  ['MongooseServerSelectionError', 'MongoServerSelectionError', 'MongoNetworkError', 'MongoNotConnectedError']
    .includes(err.name) || /buffering timed out/.test(err.message);

// Express recognises an error handler by its four arguments.
export function errorHandler(err, req, res, next) {
  let status = err.statusCode || 500;
  let message = err.message;
  let errors = err.errors;

  if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body is not valid JSON';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Request body is too large';
  } else if (err.name === 'ValidationError') {
    status = 400;
    errors = Object.fromEntries(Object.values(err.errors).map((e) => [e.path, e.message]));
    message = Object.values(errors)[0];
  } else if (err.code === 11000) {
    status = 409; // unique index violation (two registrations at the same moment)
    message = 'An account with this email already exists';
    errors = undefined;
  } else if (isDatabaseDown(err)) {
    status = 503;
    message = 'The database is unavailable. Please try again shortly';
    errors = undefined;
  } else if (status === 500) {
    message = 'Something went wrong on the server'; // never leak internal details
    errors = undefined;
  }

  if (status >= 500) console.error(err);
  res.status(status).json({ message, errors });
}
