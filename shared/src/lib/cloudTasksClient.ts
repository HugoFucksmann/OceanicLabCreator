import { CloudTasksClient } from '@google-cloud/tasks';
import { Logger } from './logger';
import { TaskPayload } from '../types';
import { TaskData } from '../models/task.model';

const project = process.env.GOOGLE_CLOUD_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT || 'oceaniclabcreator-469401';
const queue = process.env.GOOGLE_CLOUD_QUEUE_ID || process.env.GCLOUD_QUEUE_ID || 'generations';
const location = process.env.GOOGLE_CLOUD_LOCATION_ID || process.env.GOOGLE_CLOUD_LOCATION || 'us-central1';
const workerUrl = process.env.WORKER_URL;
const workerUrlLocal = process.env.WORKER_URL;
const serviceAccountEmail = process.env.GOOGLE_CLOUD_SERVICE_ACCOUNT_EMAIL;

let client: CloudTasksClient | null = null;

function getClient(): CloudTasksClient {
  if (!client) {
    Logger.info(`[CloudTasksClient] Initializing. WORKER_URL=${workerUrl}, SA=${serviceAccountEmail}, Queue=${queue}, Project=${project}`);
    if (!workerUrl || !serviceAccountEmail) {
      Logger.error('Missing WORKER_URL or GOOGLE_CLOUD_SERVICE_ACCOUNT_EMAIL for Cloud Tasks.');
      throw new Error('Missing WORKER_URL or GOOGLE_CLOUD_SERVICE_ACCOUNT_EMAIL for Cloud Tasks.');
    }
    client = new CloudTasksClient();
  }
  return client;
}

/**
 * Creates and enqueues a task for the worker service.
 * In development, it calls the local worker directly.
 * In production, it uses Google Cloud Tasks.
 * @param taskId The unique ID of the task from the database.
 * @param type The type of the task (e.g., 'generation:image').
 * @param userId The ID of the user who initiated the task.
 * @param payload The data required for the worker to execute the task.
 * @param delayInSeconds The number of seconds to delay the task execution.
 */
export const createTask = async (
  taskId: string,
  type: string,
  userId: string,
  payload: TaskData,
  delayInSeconds = 0
): Promise<void> => {
  const taskPayload: TaskPayload = {
    taskId,
    taskType: type,
    userId,
    payload,
  };

  // --- DEVELOPMENT MODE ---
  // Bypass Google Cloud Tasks and call the worker directly.
  if (process.env.NODE_ENV !== 'production') {
    if (!workerUrlLocal) {
      Logger.warn('WORKER_URL is not set. Skipping direct worker call.');
      return;
    }
    Logger.info(`[DEV MODE] Calling worker directly at ${workerUrlLocal}`);
    try {
      const response = await fetch(workerUrlLocal, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(taskPayload),
      });

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`Worker responded with status ${response.status}: ${errorBody}`);
      }
      // Consume the body to prevent potential issues, even if we don't use it.
      const responseBody = await response.text();
      Logger.info(`[DEV MODE] Worker responded with status ${response.status} and body: ${responseBody}`);
    } catch (error) {
      Logger.error('[DEV MODE] Error calling local worker:', error instanceof Error ? error : undefined);
      // Re-throw the error to be caught by the calling handler
      throw error;
    }
    return;
  }

  // --- PRODUCTION MODE ---
  // Use Google Cloud Tasks.
  const tasksClient = getClient();
  Logger.info(`[CloudTasksClient] Using WORKER_URL: ${workerUrl}`);
  Logger.info(`Creating task for original task ID: ${taskId}`, { type, delayInSeconds });

  const parent = tasksClient.queuePath(project, location, queue);

  const task = {
    httpRequest: {
      httpMethod: 'POST' as const,
      url: workerUrl!,
      headers: {
        'Content-Type': 'application/json',
      },
      body: Buffer.from(JSON.stringify(taskPayload)).toString('base64'),
      oidcToken: {
        serviceAccountEmail: serviceAccountEmail!,
      },
    },
    scheduleTime: {},
  };

  if (delayInSeconds > 0) {
    task.scheduleTime = {
      seconds: Date.now() / 1000 + delayInSeconds,
    };
  }

  try {
    const [response] = await tasksClient.createTask({ parent, task });
    Logger.info(`Created Cloud Task ${response.name}`);
  } catch (error) {
    Logger.error('Error creating Cloud Task:', error instanceof Error ? error : undefined);
    // Re-throw the error to be caught by the calling handler
    throw new Error('Failed to enqueue task in Google Cloud.');
  }
};
