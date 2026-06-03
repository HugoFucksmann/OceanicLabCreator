/**
 * Base application error class.
 */
export class AppError extends Error {
    constructor(message, code = 'UNKNOWN_ERROR', originalError = null) {
        super(message);
        this.name = 'AppError';
        this.code = code;
        this.originalError = originalError;
    }
}

/**
 * Error thrown when authentication fails or is required but missing.
 */
export class AuthError extends AppError {
    constructor(message = 'Authentication required', originalError = null) {
        super(message, 'AUTH_ERROR', originalError);
        this.name = 'AuthError';
    }
}

/**
 * Error thrown when input validation fails.
 */
export class ValidationError extends AppError {
    constructor(message, field = null) {
        super(message, 'VALIDATION_ERROR');
        this.name = 'ValidationError';
        this.field = field;
    }
}

/**
 * Error thrown when a network request fails.
 */
export class NetworkError extends AppError {
    constructor(message = 'Network request failed', originalError = null) {
        super(message, 'NETWORK_ERROR', originalError);
        this.name = 'NetworkError';
    }
}

/**
 * Error thrown when a resource is not found.
 */
export class NotFoundError extends AppError {
    constructor(resourceName, id) {
        super(`${resourceName} with ID ${id} not found`, 'NOT_FOUND');
        this.name = 'NotFoundError';
    }
}
