// Constantes compartidas entre servicios
export const DEFAULT_PAGE_SIZE = 10;
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export const SUPPORTED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
];

export const SUPPORTED_VIDEO_TYPES = [
  'video/mp4',
  'video/webm',
  'video/quicktime',
];

export const ErrorCodes = {
  // Authentication & Authorization
  UNAUTHORIZED: 'UNAUTHORIZED',
  INSUFFICIENT_PERMISSIONS: 'INSUFFICIENT_PERMISSIONS',
  
  // Business Logic
  INSUFFICIENT_CREDITS: 'INSUFFICIENT_CREDITS',
  LIBRARY_LIMIT_REACHED: 'LIBRARY_LIMIT_REACHED',
  CONCURRENT_GENERATION_LIMIT_REACHED: 'CONCURRENT_GENERATION_LIMIT_REACHED',
  SYSTEM_OVERLOADED: 'SYSTEM_OVERLOADED',
  CONFLICT: 'CONFLICT', // e.g., resource already exists

  // Data & Parameters
  NOT_FOUND: 'NOT_FOUND',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  MISSING_PARAMETER: 'MISSING_PARAMETER',
  INVALID_REQUEST: 'INVALID_REQUEST', // e.g., trying to cancel a non-active subscription
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',

  // Tasks & Worker
  TASK_NOT_COMPLETED: 'TASK_NOT_COMPLETED',
  TASK_ENQUEUE_FAILED: 'TASK_ENQUEUE_FAILED',

  // External Services & Internal State
  PROVIDER_ERROR: 'PROVIDER_ERROR',
  INTERNAL_SERVER_ERROR: 'INTERNAL_SERVER_ERROR',
  DATABASE_ERROR: 'DATABASE_ERROR',
  NOT_IMPLEMENTED: 'NOT_IMPLEMENTED',
};

