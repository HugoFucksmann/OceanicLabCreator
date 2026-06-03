export enum TaskStatus {
  Pending = "PENDING",
  Processing = "PROCESSING",
  Completed = "COMPLETED",
  Failed = "FAILED",
}

/**
 * Represents a single text component of a multi-modal prompt.
 */
export interface TextPart {
  type: "text";
  data: string;
}

/**
 * Represents a single image component of a multi-modal prompt.
 */
export interface ImagePart {
  type: "image";
  data: string; // base64 encoded string
  prompt?: string; // Descriptive prompt for this image
  referenceType?:
    | "DEFAULT"
    | "PERSON"
    | "PRODUCT"
    | "ANIMAL"
    | "STYLE"
    | "RAW"
    | "CONTROL"
    | "SUBJECT";
}

export type Part = TextPart | ImagePart;

export interface TaskData {
  id?: string;
  tool_id?: string;
  model_id?: string;
  parts?: Part[]; // Unified array for prompts and images
  parameters?: Record<string, any>;
  durationSeconds?: number;
  resolution?: string;
  aspectRatio?: string;
  seed?: number;
  cost?: number;
  [key: string]: any; // Allow other properties
}

export interface Task {
  id: string;
  type: string;
  status: TaskStatus;
  data: TaskData;
  results?: Record<string, unknown>;
  error?: string;
  created_at?: string;
  updated_at?: string;
  user_id?: string;
}
