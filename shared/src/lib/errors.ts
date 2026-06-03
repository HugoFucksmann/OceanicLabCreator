import { ErrorCodes } from '../constants';

export class ApiError extends Error {
    public readonly statusCode: number;
    public readonly errorCode: string;
    public readonly details: Record<string, unknown> | undefined;

    constructor(statusCode: number, errorCode: string, message: string, details?: Record<string, unknown>) {
        super(message);
        this.statusCode = statusCode;
        this.errorCode = errorCode;
        this.details = details;
        Object.setPrototypeOf(this, ApiError.prototype);
    }
}

export { ErrorCodes };
