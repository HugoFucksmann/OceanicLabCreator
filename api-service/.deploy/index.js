// Entry point para Google Cloud Functions (Gen 2)
const functions = require('@google-cloud/functions-framework');

// Configurar environment antes de importar
process.env.SERVICE_TYPE = 'api';

// Importar la app compilada
const { app } = require('./dist/app');

// Registrar la función HTTP
functions.http('api', app);
