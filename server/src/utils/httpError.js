/** Build an Error that the API error handler turns into a JSON response. */
export function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}
