/* 
REVISAR GOOGLE_AI_MODELS.md para información sobre los modelos y su implementacion.
*/

import { GoogleAuth } from "google-auth-library";
import { GoogleGenAI, Part as GeminiPart, HarmCategory, HarmBlockThreshold } from "@google/genai";
import {
  TaskData,
  Part,
  TextPart,
  ImagePart,
} from "../../../shared/src/models/task.model";
import { Logger } from "@oceaniclab/shared";
import { sleep } from "./utils";
import https from "https";
import path from "path";

// =============================================================================
// HYBRID CLIENT IMPLEMENTATION
// =============================================================================

// const simpleApiKey = process.env.GEMINI_API_KEY_WORKER;
// if (!simpleApiKey) {
//   throw new Error(
//     "GEMINI_API_KEY_WORKER is not defined in environment variables."
//   );
// }
// const genaiClient = new GoogleGenAI({ apiKey: simpleApiKey });

const keyFilename = path.join(
  __dirname,
  "../../../credentials/oceanic-test-475921-1a6df43fa996-worker.json"
);

// En Cloud Run, no usamos keyFilename. GoogleAuth detectará automáticamente las credenciales.
// Solo usamos keyFilename si el archivo existe (desarrollo local).
import fs from 'fs';
function getGcsTempBucket(): string {
  const bucket = process.env.GCS_TEMP_BUCKET_NAME;
  if (!bucket) {
    throw new Error("GCS_TEMP_BUCKET_NAME environment variable is not set.");
  }
  return bucket;
}

const authOptions: any = {
  scopes: "https://www.googleapis.com/auth/cloud-platform",
};

if (fs.existsSync(keyFilename)) {
  authOptions.keyFilename = keyFilename;
  Logger.info(`[VertexClient] Using credentials file: ${keyFilename}`);
} else {
  Logger.info(`[VertexClient] Using Application Default Credentials`);
}

const auth = new GoogleAuth(authOptions);
const PROJECT_ID = process.env.GCP_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT;
const LOCATION_ID = "us-central1";
const API_ENDPOINT = "us-central1-aiplatform.googleapis.com";

async function makeVertexRequest(
  modelId: string,
  body: object,
  endpointAction: string
): Promise<any> {
  const token = await auth.getAccessToken();

  let locationId = LOCATION_ID;
  let apiEndpoint = API_ENDPOINT;

  // Override for Gemini 3 Pro Image Preview (Global endpoint)
  if (modelId === 'gemini-3-pro-image-preview') {
    locationId = 'global'; // Use global location
    apiEndpoint = 'aiplatform.googleapis.com'; // Use global API endpoint
  }

  // Construct the endpoint. If modelId starts with 'publishers/', use it directly (though rare in this codebase's context).
  // Otherwise, assume it's a Google publisher model.
  // Note: For Gemini on Vertex AI, the endpoint is usually .../publishers/google/models/{modelId}:{action}
  const endpoint = `/v1beta1/projects/${PROJECT_ID}/locations/${locationId}/publishers/google/models/${modelId}:${endpointAction}`;

  const options = {
    hostname: apiEndpoint,
    path: endpoint,
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  };

  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => {
        data += chunk;
      });
      res.on("end", () => {
        if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            reject(
              new Error(
                `Failed to parse successful response from Vertex AI as JSON. Response: ${data}`
              )
            );
          }
        } else {
          reject(new Error(`HTTP error ${res.statusCode}: ${data}`));
        }
      });
    });
    req.on("error", reject);
    req.write(JSON.stringify(body));
    req.end();
  });
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

function parseBase64(dataUrl: string): { mimeType: string; data: string } {
  if (dataUrl.startsWith("data:image")) {
    const match = dataUrl.match(/^data:(image\/\w+);base64,(.*)$/);
    if (!match) {
      // Fallback for simple cases or if regex fails
      const parts = dataUrl.split(",");
      const meta = parts[0].split(";")[0].split(":")[1];
      return { mimeType: meta, data: parts[1] };
    }
    return { mimeType: match[1], data: match[2] };
  }
  // If no data URL prefix, assume raw base64 for a webp image as per frontend compression
  return { mimeType: "image/webp", data: dataUrl };
}

function unpackParts(parts: Part[]): { prompt: string; images: ImagePart[] } {
  const prompt = (parts.find((p) => p.type === "text") as TextPart)?.data || "";
  const images = parts.filter((p) => p.type === "image") as ImagePart[];
  return { prompt, images };
}

const generationConfig = {
  maxOutputTokens: 32768,
  temperature: 1,
  topP: 0.95,
  responseModalities: ["IMAGE"],
  safetySettings: [
    {
      category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
      threshold: HarmBlockThreshold.BLOCK_NONE,
    },
    {
      category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
      threshold: HarmBlockThreshold.BLOCK_NONE,
    },
    {
      category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
      threshold: HarmBlockThreshold.BLOCK_NONE,
    },
    {
      category: HarmCategory.HARM_CATEGORY_HARASSMENT,
      threshold: HarmBlockThreshold.BLOCK_NONE,
    }
  ],
};

// =============================================================================
// MODEL HANDLERS
// =============================================================================

export async function generateImageWithGemini(
  taskData: TaskData
): Promise<Buffer> {
  const { model_id, parts = [], parameters } = taskData;

  if (!model_id) {
    throw new Error("model_id is not defined in taskData.");
  }

  if (parts.length === 0) {
    throw new Error("parts is empty in taskData.");
  }

  const geminiParts: GeminiPart[] = parts.map((part) => {
    if (part.type === "text") {
      return { text: part.data };
    } else {
      const { mimeType, data } = parseBase64(part.data);
      return { inlineData: { mimeType, data } };
    }
  });

  // Map parameters to generationConfig
  const config: any = {
    max_output_tokens: generationConfig.maxOutputTokens,
    temperature: generationConfig.temperature,
    top_p: generationConfig.topP,
    response_modalities: ["TEXT", "IMAGE"], // Match user example
  };

  // Image specific configuration
  const imageConfig: any = {};

  if (parameters) {
    if (parameters.aspectRatio) imageConfig.aspect_ratio = parameters.aspectRatio;
    if (parameters.resolution) imageConfig.image_size = parameters.resolution; // Map resolution to image_size
  }

  // Only add image_config if there are parameters
  if (Object.keys(imageConfig).length > 0) {
    config.image_config = imageConfig;
  }

  const body: any = {
    contents: [{ role: "user", parts: geminiParts }],
    generation_config: config,
    safety_settings: generationConfig.safetySettings,
  };

  // Handle Google Search Grounding (usually a tool)
  // User said: "tambien vamos a quitar de la tool de generacion tools: [{googleSearch: {}}], Pero el back debe estar preparado."
  // So we keep the logic but ensure it matches the example: tools: [{googleSearch: {}}] -> REST: tools: [{google_search: {}}]
  if (parameters?.googleSearchGrounding) {
    body.tools = [{ google_search: {} }];
  }

  Logger.info(`[VertexClient] Sending generateContent request to Vertex AI for model ${model_id}`);

  // Use makeVertexRequest instead of genaiClient
  const result = await makeVertexRequest(model_id, body, "generateContent");

  const imagePart = result.candidates?.[0]?.content?.parts?.find(
    (p: any) => p.inlineData
  );
  if (!imagePart?.inlineData?.data) {
    throw new Error(
      `Vertex AI Gemini did not return an image. Response: ${JSON.stringify(result)}`
    );
  }
  return Buffer.from(imagePart.inlineData.data, "base64");
}

export async function generateImageWithImagen(
  payload: TaskData | any, // Can be legacy TaskData or new provider_payload
  modelId: string
): Promise<Buffer[]> {
  // This function handles both legacy and new payload structures.
  let body: any;

  // Check if this is a new provider_payload or a legacy TaskData object
  if (payload.instances) {
    Logger.info(
      `[VertexClient] Using pre-formatted provider_payload for Imagen.`
    );
    // Deep copy to avoid mutation issues and parse data URLs from frontend.
    body = JSON.parse(JSON.stringify(payload));

    if (body.instances && Array.isArray(body.instances)) {
      for (const instance of body.instances) {
        if (
          instance.referenceImages &&
          Array.isArray(instance.referenceImages)
        ) {
          for (const refImg of instance.referenceImages) {
            if (
              refImg.referenceImage?.bytesBase64Encoded &&
              refImg.referenceImage.bytesBase64Encoded.startsWith("data:")
            ) {
              refImg.referenceImage.bytesBase64Encoded = parseBase64(
                refImg.referenceImage.bytesBase64Encoded
              ).data;
            }
          }
        }
      }
    }
  } else {
    // Legacy path: build the body from TaskData parts
    Logger.info(
      `[VertexClient] Building legacy payload for Imagen from parts.`
    );
    const { parts = [], parameters, seed } = payload as TaskData;
    const { number_of_images, sampleCount, aspect_ratio, enhance_prompt, negative_prompt } =
      (parameters || {}) as any;

    const { prompt, images } = unpackParts(parts);

    if (!prompt) {
      throw new Error("A text prompt is required for Imagen models.");
    }

    const instance: any = { prompt };
    // Note: This legacy path for reference images might not be fully compatible
    // with Imagen 3, but is kept for older models.
    if (images.length > 0) {
      instance.image = {
        bytesBase64Encoded: parseBase64(images[0].data).data,
      };
    }

    body = {
      instances: [instance],
      parameters: {
        sampleCount: sampleCount || number_of_images || 1,
        aspectRatio: aspect_ratio,
        seed: seed,
        enhancePrompt: enhance_prompt || false,
        negativePrompt: negative_prompt,
        addWatermark: true,
        includeRaiReason: true,
        language: "auto",
      },
    };
  }

  // Enhanced sanitized logging
  const sanitizedBody = JSON.parse(JSON.stringify(body));
  if (sanitizedBody.instances && Array.isArray(sanitizedBody.instances)) {
    sanitizedBody.instances.forEach((instance: any) => {
      if (instance.image && instance.image.bytesBase64Encoded) {
        instance.image.bytesBase64Encoded = `<base64_omitted_length_${instance.image.bytesBase64Encoded.length}>`;
      }
      if (instance.referenceImages && Array.isArray(instance.referenceImages)) {
        instance.referenceImages.forEach((refImg: any) => {
          if (
            refImg.referenceImage &&
            refImg.referenceImage.bytesBase64Encoded
          ) {
            refImg.referenceImage.bytesBase64Encoded = `<base64_omitted_length_${refImg.referenceImage.bytesBase64Encoded.length}>`;
          }
        });
      }
    });
  }
  Logger.info(
    `[VertexClient] Sending payload to Imagen model ${modelId}:`,
    sanitizedBody
  );

  const result = await makeVertexRequest(modelId, body, "predict");

  if (!result.predictions || result.predictions.length === 0) {
    throw new Error("Imagen API did not return any predictions.");
  }

  return result.predictions.map((p: any) =>
    Buffer.from(p.bytesBase64Encoded, "base64")
  );
}

export async function upscaleImage(taskData: TaskData): Promise<Buffer> {
  const { parts = [], parameters } = taskData;
  const { factor } = (parameters || {}) as { factor?: "x2" | "x4" };

  const { images } = unpackParts(parts);

  if (images.length === 0) {
    throw new Error("Input image is required for upscaling.");
  }

  if (!factor) {
    throw new Error("Upscale factor (x2 or x4) is required.");
  }

  const imageBase64 = parseBase64(images[0].data).data;

  const body = {
    instances: [
      {
        prompt: "upscale",
        image: {
          bytesBase64Encoded: imageBase64,
        },
      },
    ],
    parameters: {
      sampleCount: 1,
      mode: "upscale",
      upscaleConfig: {
        upscaleFactor: factor, // Pass factor directly, e.g., "x2" or "x4"
      },
    },
  };

  const result = await makeVertexRequest(
    "imagegeneration@002",
    body,
    "predict"
  );

  if (!result.predictions || result.predictions.length === 0) {
    throw new Error("Upscale API did not return any predictions.");
  }

  return Buffer.from(result.predictions[0].bytesBase64Encoded, "base64");
}

export async function generateVideo(taskData: any): Promise<string[]> {
  // Return array of strings (gcsUris)
  const { model_id, prompt, image, lastFrame, referenceImages, ...parameters } =
    taskData;

  if (!model_id) {
    throw new Error("model_id is not defined in taskData.");
  }

  Logger.info(`[VertexClient] Starting generateVideo for model ${model_id}`, {
    prompt,
    hasImage: !!image,
    hasLastFrame: !!lastFrame,
    referenceImageCount: referenceImages?.length || 0,
  });

  // Dynamically build the instance based on provided data
  const instance: any = { prompt: prompt || "" };
  if (image) {
    instance.image = image;
  }
  if (lastFrame) {
    instance.lastFrame = lastFrame;
  }
  if (referenceImages) {
    instance.referenceImages = referenceImages; // Moved to instance
  }

  // Dynamically build parameters
  const finalParameters: any = {
    durationSeconds: parameters.durationSeconds,
    resolution: parameters.resolution,
    aspectRatio: parameters.aspectRatio,
    seed: parameters.seed,
    sampleCount: parameters.sampleCount,
    generateAudio: parameters.generateAudio,
    negativePrompt: parameters.negativePrompt,
    storageUri: `gs://${getGcsTempBucket()}/videos/${taskData.id || new Date().getTime()}/`,
    video: parameters.video,
  };

  const body = {
    instances: [instance],
    parameters: finalParameters,
  };

  // Sanitize body for logging
  const sanitizedBody = JSON.parse(JSON.stringify(body));
  if (sanitizedBody.instances) {
    sanitizedBody.instances.forEach((inst: any) => {
      if (inst.image && inst.image.bytesBase64Encoded) {
        inst.image.bytesBase64Encoded = `<base64_omitted_length_${inst.image.bytesBase64Encoded.length}>`;
      }
      if (inst.lastFrame && inst.lastFrame.bytesBase64Encoded) {
        inst.lastFrame.bytesBase64Encoded = `<base64_omitted_length_${inst.lastFrame.bytesBase64Encoded.length}>`;
      }
      if (inst.referenceImages) {
        inst.referenceImages.forEach((ref: any) => {
          if (ref.referenceImage && ref.referenceImage.bytesBase64Encoded) {
            ref.referenceImage.bytesBase64Encoded = `<base64_omitted_length_${ref.referenceImage.bytesBase64Encoded.length}>`;
          }
        });
      }
    });
  }

  Logger.info(
    `[VertexClient] Sending predictLongRunning request for model ${model_id}`,
    sanitizedBody
  );
  const initialResponse = await makeVertexRequest(
    model_id,
    body,
    "predictLongRunning"
  );

  const operationName = initialResponse.name;
  if (!operationName) {
    throw new Error(
      "Failed to start video generation job; no operation name returned."
    );
  }
  Logger.info(
    `[VertexClient] Video generation job started with operation name: ${operationName}`
  );

  const POLLING_INTERVAL_MS = 10000;
  const MAX_POLLING_ATTEMPTS = 60;
  let attempts = 0;

  while (attempts < MAX_POLLING_ATTEMPTS) {
    attempts++;
    await sleep(POLLING_INTERVAL_MS);
    Logger.info(
      `[VertexClient] Polling attempt ${attempts} for operation: ${operationName}`
    );

    const pollingBody = { operationName };
    const statusResponse = await makeVertexRequest(
      model_id,
      pollingBody,
      "fetchPredictOperation"
    );

    if (statusResponse.done) {
      Logger.info(`[VertexClient] Operation ${operationName} is done.`);
      if (statusResponse.response?.videos && statusResponse.response.videos.length > 0) {
        const gcsUris = statusResponse.response.videos.map((v: any) => v.gcsUri).filter(Boolean);
        if (gcsUris.length > 0) {
          Logger.info(
            `[VertexClient] Videos generated at GCS URIs: ${gcsUris.join(', ')}`
          );
          return gcsUris;
        }
      }
      const errorDetails = JSON.stringify(
        statusResponse.error ||
        "Operation finished but no response/videos were found."
      );
      Logger.error(
        `[VertexClient] Operation finished with an error: ${errorDetails}`
      );
      throw new Error(`Operation finished with an error: ${errorDetails}`);
    }
    Logger.info(
      `[VertexClient] Operation not done yet. Polling again in ${POLLING_INTERVAL_MS}.`
    );
  }

  throw new Error(`Video generation timed out for operation: ${operationName}`);
}
