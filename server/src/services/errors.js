export class HttpError extends Error {
  constructor(status, message, code = 'REQUEST_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function requireCondition(condition, status, message, code) {
  if (!condition) throw new HttpError(status, message, code);
}
