import { MercadoPagoConfig, Preference, PreApproval, Payment } from 'mercadopago';
import { Logger } from './logger';

// Re-export all necessary components
export { MercadoPagoConfig, Preference, PreApproval, Payment };

const mpAccessToken = process.env.MP_ACCESS_TOKEN;

if (!mpAccessToken) {
  Logger.warn('MP_ACCESS_TOKEN environment variable is not set. Mercado Pago client will not be initialized.');
}

export const mpClient = mpAccessToken 
  ? new MercadoPagoConfig({ accessToken: mpAccessToken })
  : null;

Logger.info(`Mercado Pago client initialized ${mpAccessToken ? 'successfully' : 'in a disabled state'}.`);
