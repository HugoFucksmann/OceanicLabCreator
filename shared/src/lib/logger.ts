import winston from 'winston';

// Define el formato para el entorno de desarrollo (legible, con colores)
const developmentFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(info => `${info.timestamp} ${info.level}: ${info.message} ${info.meta ? JSON.stringify(info.meta) : ''}`)
);

// Define el formato para el entorno de producción (JSON estructurado)
const productionFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.json()
);

// Crea el logger de Winston
const winstonLogger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug', // Nivel mínimo de log a registrar
  format: process.env.NODE_ENV === 'production' ? productionFormat : developmentFormat,
  transports: [
    new winston.transports.Console(),
    // En un futuro, se podrían añadir transportes para enviar logs a otros servicios
    // como Google Cloud Logging directamente, pero por ahora la consola es suficiente
    // ya que Cloud Run captura y gestiona el stdout.
  ],
  exitOnError: false, // No salir en excepciones no manejadas
});

/**
 * Logger estático que utiliza una instancia de Winston configurada.
 * Proporciona logging estructurado en producción y logging legible en desarrollo.
 */
export class Logger {
  static info(message: string, meta?: Record<string, unknown>): void {
    winstonLogger.info(message, { meta });
  }

  static error(message: string, error?: Error, meta?: Record<string, unknown>): void {
    // Aseguramos que el objeto de error se serialice correctamente
    const errorInfo = error ? { message: error.message, stack: error.stack } : {};
    winstonLogger.error(message, { meta: { ...meta, error: errorInfo } });
  }

  static warn(message: string, meta?: Record<string, unknown>): void {
    winstonLogger.warn(message, { meta });
  }
}
