export class ApiError extends Error {
  constructor(status, error, message, details) {
    super(message);
    this.status = status;
    this.error = error;
    this.details = details;
  }
}

export const unauthorized = (message) => new ApiError(401, 'UNAUTHORIZED', message);
export const forbidden = (message) => new ApiError(403, 'FORBIDDEN', message);
export const notFound = (message) => new ApiError(404, 'NOT_FOUND', message);
export const conflict = (error, message) => new ApiError(409, error, message);
export const invalid = (details) =>
  new ApiError(422, 'VALIDATION_ERROR', details.map((d) => d.message).join('. '), details);
