// src/types/generation.types.ts

// --- Common Interfaces ---

export interface FrontendTaskMetadata {
  projectId: string;
  // Optional: Any other data the frontend needs to track locally
  // but the backend doesn't need.
  cost?: number;
}

// --- Gemini Family Payload ---

export type GeminiPartReferenceType = 'DEFAULT' | 'RAW';
export type GeminiPartCategory =
  | 'style'
  | 'character'
  | 'composition'
  | 'reference';

export interface GeminiPart {
  type: 'text' | 'image';
  data: string; // prompt for text, dataURL for image
  // Optional fields for images
  prompt?: string;
  referenceType?: GeminiPartReferenceType;
  category?: GeminiPartCategory;
}

export interface GeminiTaskPayload {
  family: 'gemini';
  tool_id: 'text-to-image' | 'chat-edit';
  model_id: string;
  parts: GeminiPart[];
  parameters: {
    aspect_ratio?: string;
    number_of_images?: number;
    enhance_prompt?: boolean;
  };
  resolution?: string; // For outpainting in chat-edit
}

// --- VEO Family Payload ---

export type VeoInputImageReferenceType =
  | 'STYLE'
  | 'ASSET'
  | 'START_FRAME'
  | 'END_FRAME'
  | 'LAST_FRAME';

export interface VeoInputImage {
  bytesBase64Encoded: string;
  mimeType: string;
  referenceType: VeoInputImageReferenceType;
}

export interface VeoTaskPayload {
  family: 'veo';
  tool_id: 'video-gen' | 'video-edit';
  model_id: string;
  provider_payload: {
    prompt: string;
    durationSeconds?: number;
    aspectRatio?: string;
    resolution?: string;
    sampleCount?: number;
    seed?: number;
    input_images?: VeoInputImage[];
  };
}

// --- Unified Task Type ---
export type UnifiedTaskPayload = GeminiTaskPayload | VeoTaskPayload;

export interface UnifiedTask {
  payload: UnifiedTaskPayload;
  metadata: FrontendTaskMetadata;
}
