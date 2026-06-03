import { configureEnvironment } from '@oceaniclab/shared';

// Configure environment variables before anything else
configureEnvironment('api');

import express from 'express';
const cors = require('cors');
import { dependencies } from './dependencies';
import { createAuthMiddleware } from './middleware/auth';
import { errorHandler } from './middleware/errorHandler';
import storageRoutes from './routes/storage';
import generationRoutes from './routes/generation';
import imageRoutes from './routes/image';
import paymentRoutes from './routes/payment';
import billingRoutes from './routes/billing';
import cleanupRoutes from './routes/tasks';
import libraryRoutes from './routes/library';
import userStylesRoutes from './routes/userStyles';
import editRoutes from './routes/edit';
import freeRoutes from './routes/free';
import webhooksRoutes from './routes/webhooks';
import { Logger } from '@oceaniclab/shared';

// ✅ Exportar app para Cloud Functions
export const createApp = async (): Promise<express.Application> => {
    const app = express();
    const { supabase } = dependencies;

    // --- DIAGNOSTIC LOG ---
    try {
        const { data, error } = await supabase.from('ai_models').select('id');
        if (error) throw error;
        console.info(`[Supabase Diagnostic] Successfully connected and fetched ${data.length} models from ai_models table.`);
    } catch (diagnosticError) {
        console.error('[Supabase Diagnostic] Failed to connect or fetch from ai_models table:', diagnosticError);
    }
    // --- END DIAGNOSTIC LOG ---

    // Create middleware instances
    const authMiddleware = createAuthMiddleware(supabase);

    // Middlewares
    app.use(cors({ origin: '*' })); // Consider restricting this in production
    app.use(express.json({ limit: '5mb' })); // Increase body limit for base64 image data

    // Public and Authenticated Routes
    app.use('/api/v1/generation', authMiddleware, generationRoutes(supabase));
    app.use('/api/v1/image', authMiddleware, imageRoutes(supabase));
    app.use('/api/v1/payment', authMiddleware, paymentRoutes(supabase));
    app.use('/api/v1/billing', authMiddleware, billingRoutes(supabase));
    app.use('/api/v1/tasks', cleanupRoutes(supabase)); // No auth middleware here
    app.use('/api/v1/edit', authMiddleware, editRoutes(supabase));
    app.use('/api/v1/user-styles', authMiddleware, userStylesRoutes(supabase));
    app.use('/api/v1/storage', authMiddleware, storageRoutes());
    app.use('/api/v1/library', authMiddleware, libraryRoutes(supabase));
    app.use('/api/v1/free', authMiddleware, freeRoutes(supabase));

    // Webhook Routes
    app.use('/api/v1/webhooks', webhooksRoutes(supabase));

    // Global Error Handler
    app.use(errorHandler);

    // Health Check
    app.get('/health', (req: express.Request, res: express.Response) => res.status(200).send('OK'));

    return app;
};

// ✅ Para Cloud Functions
export let app: express.Application;

// Inicializar app
(async () => {
    app = await createApp();
    Logger.info('API app initialized for Cloud Functions');
})();

// ✅ Para desarrollo local (mantener compatibilidad)
const main = async () => {
    const localApp = await createApp();
    const port = process.env.PORT || 3000;

    localApp.listen(port, () => {
        Logger.info(`API service listening at http://localhost:${port}`);
    });
};

// Solo ejecutar main() si NO es Cloud Functions
if (process.env.FUNCTION_TARGET !== 'api') {
    main().catch(err => {
        Logger.error('Failed to start API service', err);
        process.exit(1);
    });
}
