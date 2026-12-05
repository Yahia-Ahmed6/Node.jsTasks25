// Plain fields (no constructor parameter properties) so Node can run this file
// directly with its built-in TypeScript type stripping.
export class ApplicationError extends Error {
  readonly status: number;
  readonly details: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = new.target.name;
    this.status = status;
    this.details = details;
  }
}

export class UnauthorizedError extends ApplicationError {
  constructor(message = "Authentication required") {
    super(401, message);
  }
}

export class ForbiddenError extends ApplicationError {
  constructor(message = "Forbidden") {
    super(403, message);
  }
}

export class NotFoundError extends ApplicationError {
  constructor(message = "Not found") {
    super(404, message);
  }
}

export class ConflictError extends ApplicationError {
  constructor(message = "Conflict") {
    super(409, message);
  }
}

export class UnprocessableError extends ApplicationError {
  constructor(message = "Unprocessable request", details?: unknown) {
    super(422, message, details);
  }
}
