/**
 * Service for common validation logic across the application.
 */
export const validationService = {
    /**
     * Validates an email address format.
     * @param {string} email
     * @returns {boolean}
     */
    isValidEmail: (email) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    },

    /**
     * Validates password strength.
     * Min 6 chars (Supabase default).
     * @param {string} password
     * @returns {boolean}
     */
    isValidPassword: (password) => {
        return password && password.length >= 6;
    },

    /**
     * Validates a prompt for generation.
     * Checks for empty strings and potentially blocked keywords (placeholder).
     * @param {string} prompt
     * @returns {{isValid: boolean, error?: string}}
     */
    validatePrompt: (prompt) => {
        if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
            return { isValid: false, error: 'Prompt cannot be empty.' };
        }
        if (prompt.length > 2000) {
            return { isValid: false, error: 'Prompt is too long (max 2000 characters).' };
        }
        return { isValid: true };
    },

    /**
     * Validates generation parameters based on model constraints.
     * @param {object} params
     * @param {string} modelFamily
     * @returns {{isValid: boolean, error?: string}}
     */
    validateGenerationParams: (params, modelFamily) => {
        if (!params) return { isValid: false, error: 'Parameters are missing.' };

        if (modelFamily === 'imagen') {
            if (params.aspectRatio && !['1:1', '16:9', '9:16', '4:3', '3:4'].includes(params.aspectRatio)) {
                return { isValid: false, error: 'Invalid aspect ratio.' };
            }
        }

        // Add more model-specific validations here

        return { isValid: true };
    }
};
