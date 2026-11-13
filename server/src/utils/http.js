/** Error carrying an HTTP status; the error middleware turns it into JSON. */
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const badRequest = (message) => new HttpError(400, message);
export const unauthorized = (message = "Sign in to continue") => new HttpError(401, message);
export const forbidden = (message = "You don't have access to this") => new HttpError(403, message);
export const notFound = (message = "Not found") => new HttpError(404, message);
export const conflict = (message) => new HttpError(409, message);

/** True for MongoDB duplicate-key errors (unique index violations). */
export const isDuplicateKey = (error) => error?.code === 11000;
