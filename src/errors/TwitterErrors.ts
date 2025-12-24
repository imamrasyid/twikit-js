export class TwitterError extends Error {
  constructor(message: string, public statusCode?: number) {
    super(message);
    this.name = 'TwitterError';
  }
}

export class AuthenticationError extends TwitterError {
  constructor(message: string = 'Authentication failed') {
    super(message, 401);
    this.name = 'AuthenticationError';
  }
}

export class RateLimitError extends TwitterError {
  constructor(message: string = 'Rate limit exceeded') {
    super(message, 429);
    this.name = 'RateLimitError';
  }
}

export class NotFoundError extends TwitterError {
  constructor(message: string = 'Resource not found') {
    super(message, 404);
    this.name = 'NotFoundError';
  }
}

export class ForbiddenError extends TwitterError {
  constructor(message: string = 'Access forbidden') {
    super(message, 403);
    this.name = 'ForbiddenError';
  }
}

export class BadRequestError extends TwitterError {
  constructor(message: string = 'Bad request') {
    super(message, 400);
    this.name = 'BadRequestError';
  }
}

export class AccountSuspendedError extends TwitterError {
  constructor(message: string = 'Account suspended') {
    super(message, 403);
    this.name = 'AccountSuspendedError';
  }
}

export class AccountLockedError extends TwitterError {
  constructor(message: string = 'Account locked') {
    super(message, 423);
    this.name = 'AccountLockedError';
  }
}