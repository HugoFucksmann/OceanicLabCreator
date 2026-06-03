import axios from 'axios';
import { getGCSFileAsPublicUrl, TaskData } from '@oceaniclab/shared';
import { ApiProviderError } from './errors';

const POLLO_API_KEY = process.env.POLLO_API_KEY;
const POLLO_API_HOST = 'https://api.pollo.ai';

if (!POLLO_API_KEY) {
  throw new Error('Missing Pollo AI API key.');
}

const polloApi = axios.create({
  baseURL: POLLO_API_HOST,
  headers: {
    'X-API-KEY': POLLO_API_KEY,
  },
});

async function handlePolloError(error: unknown, apiName: string): Promise<never> {
    if (axios.isAxiosError(error)) {
        if (error.response) {
            const status = error.response.status;
            const errorData = error.response.data as unknown;
            const errorMessage = `Error from ${apiName}: ${status} - ${JSON.stringify(errorData)}`;
            throw new ApiProviderError(errorMessage, status, errorData);
        } else if (error.request) {
            throw new Error(`No response received from ${apiName}: ${error.message}`);
        }
    }
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    throw new Error(`Internal error while calling ${apiName}: ${errorMessage}`);
}

/**
 * Maps our internal snake_case parameter names to Pollo AI's camelCase names.
 * @param payload The task data from our system.
 * @returns A new object with keys mapped to Pollo AI's expected format.
 */
const mapPayloadToPolloParams = (payload: TaskData): Record<string, unknown> => {
    const keyMap: { [key: string]: string } = {
        negative_prompt: 'negativePrompt',
        aspect_ratio: 'aspectRatio',
        generate_audio: 'generateAudio',
        prompt_optimizer: 'promptOptimizer',
        // Add other mappings as needed
    };

    const mappedPayload: { [key: string]: unknown } = {};
    for (const key in payload) {
        if (keyMap[key]) {
            mappedPayload[keyMap[key]] = payload[key as keyof TaskData];
        } else {
            // Pass through keys that don't need mapping (e.g., prompt, seed, length)
            mappedPayload[key] = payload[key as keyof TaskData];
        }
    }
    return mappedPayload;
};

export const generateVideo = async (payload: TaskData, taskId?: string) => {
  const { model, image_url, ...restPayload } = payload;

  if (typeof model !== 'string' || !model) {
    throw new Error('Task payload must include a valid "model" string.');
  }
  
  const API_SERVICE_URL = process.env.API_SERVICE_URL;

  if (!API_SERVICE_URL) {
    throw new Error('API_SERVICE_URL environment variable is not set. Cannot provide webhook URL.');
  }
  
  if (!taskId) {
    throw new Error('A taskId is required to build the webhook URL.');
  }

  // Map our internal parameter names to what Pollo AI expects
  const polloInput = mapPayloadToPolloParams(restPayload);

  if (image_url) {
      // Pollo AI needs a public URL, so we create a temporary signed URL for the GCS file.
      polloInput.image = await getGCSFileAsPublicUrl(image_url as string);
  }

  const endpointMap: { [key: string]: string } = {
    'kling-v2-1': '/generation/kling-ai/kling-v2-1',
    'kling-v2-1-master': '/generation/kling-ai/kling-v2-1-master',
    'veo2': '/generation/google/veo2',
    'veo3': '/generation/google/veo3',
    'veo3-fast': '/generation/google/veo3-fast',
  };

  const endpoint = endpointMap[model] || '/generation/kling-ai/kling-v2-1';

  const requestBody = {
    input: polloInput,
    webhookUrl: `${API_SERVICE_URL}/webhooks/polloai?taskId=${taskId}`,
  };

  try {
    const response = await polloApi.post(endpoint, requestBody);
    return response.data;
  } catch (error: unknown) { // Explicitly type error
      if (axios.isAxiosError(error)) {
        await handlePolloError(error, `Pollo AI Generate Video (${model})`);
      } else {
        // Handle non-Axios errors or re-throw
        throw new Error(`An unexpected error occurred: ${error instanceof Error ? error.message : String(error)}`);
      }
      return {}; // Should not be reached
  }
};

export const getGenerationStatus = async (taskId: string) => {
    try {
        const response = await polloApi.get(`/api/platform/generation/${taskId}/status`);
        return response.data;
    } catch (error: unknown) { // Explicitly type error
        if (axios.isAxiosError(error)) {
            await handlePolloError(error, `Pollo AI Get Status`);
        } else {
            throw new Error(`An unexpected error occurred: ${error instanceof Error ? error.message : String(error)}`);
        }
        return {}; // Should not be reached
    }
};
