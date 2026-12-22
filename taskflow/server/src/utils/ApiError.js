// An error that carries the HTTP status code we want to send back.
export class ApiError extends Error {
  constructor(statusCode, message, errors) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors; // optional per-field messages, e.g. { title: '...' }
  }
}
