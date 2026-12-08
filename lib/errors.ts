export type FieldErrors = Record<string, string[]>;

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly fieldErrors?: FieldErrors;

  constructor(
    message: string,
    statusCode = 500,
    code = "INTERNAL_ERROR",
    fieldErrors?: FieldErrors
  ) {
    super(message);
    this.name = new.target.name;
    this.statusCode = statusCode;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export class BadRequestError extends AppError {
  constructor(message = "Invalid request.", fieldErrors?: FieldErrors) {
    super(message, 400, "BAD_REQUEST", fieldErrors);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication is required.") {
    super(message, 401, "UNAUTHORIZED");
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission to perform this action.") {
    super(message, 403, "FORBIDDEN");
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found.") {
    super(message, 404, "NOT_FOUND");
  }
}

export class ConflictError extends AppError {
  constructor(message = "Resource already exists.") {
    super(message, 409, "CONFLICT");
  }
}

export class TooManyRequestsError extends AppError {
  constructor(message = "Too many requests. Please try again later.") {
    super(message, 429, "TOO_MANY_REQUESTS");
  }
}

export class ConfigurationError extends AppError {
  constructor(message = "Service configuration error.") {
    super(message, 503, "SERVICE_UNAVAILABLE");
  }
}
