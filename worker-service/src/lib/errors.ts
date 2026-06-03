/**
 * Custom error class to represent a structured error from an external API provider.
 */
export class ApiProviderError extends Error {
    statusCode: number;
    providerMessage: string;
    providerBody: unknown;

    constructor(message: string, statusCode: number, providerBody: unknown) {
        super(message);
        this.name = 'ApiProviderError';
        this.statusCode = statusCode;
        this.providerMessage = message; // Redundant but can be useful
        this.providerBody = providerBody;
        
        // This is necessary for custom errors in TypeScript
        Object.setPrototypeOf(this, ApiProviderError.prototype);
    }

    /**
     * Converts the error details into a structured object suitable for logging or storing in the database.
     */
    toSerializableObject() {
        return {
            name: this.name,
            statusCode: this.statusCode,
            message: this.message,
            providerBody: this.providerBody,
        };
    }
}
