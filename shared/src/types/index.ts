import { TaskData } from "../models/task.model";

// Tipos compartidos entre servicios

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  code?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Tipos para la consulta de usuarios inactivos
export interface AuthUser {
  last_sign_in_at: string;
}

export interface ProfileWithAuth {
  id: string;
  email: string;
  user_auth: AuthUser | AuthUser[] | null;
}

export enum TaskType {
  // Generation tasks
  GENERATE_IMAGE = "generation:image",
  GENERATE_VIDEO = "generation:video",

  // Editing tasks
  EDIT_IMAGE_UPSCALE_CREATIVE = "edit:image:upscale:creative",
  EDIT_IMAGE_UPSCALE_FAST = "edit:image:upscale:fast",
  EDIT_IMAGE_UPSCALE_CONSERVATIVE = "edit:image:upscale:conservative",
  EDIT_IMAGE_RESTORE = "edit:image:restore",
  EDIT_IMAGE_ERASE = "edit:image:erase",
  EDIT_IMAGE_INPAINT = "edit:image:inpaint",
  EDIT_IMAGE_RECOLOR = "edit:image:recolor",
  EDIT_IMAGE_SEARCH_AND_REPLACE = "edit:image:search-and-replace",
  EDIT_IMAGE_REMOVE_BACKGROUND = "edit:image:remove-background",
  EDIT_IMAGE_REPLACE_BACKGROUND = "edit:image:replace-background",
  EDIT_IMAGE_OUTPAINT = "edit:image:outpaint",
  EDIT_IMAGE_CONTROL_STRUCTURE = "edit:image:control:structure",
  EDIT_IMAGE_CONTROL_STYLE = "edit:image:control:style",
  EDIT_IMAGE_CONTROL_STYLE_TRANSFER = "edit:image:control:style-transfer",

  // System tasks
  SYSTEM_CLEANUP = "system:cleanup",
  SYSTEM_POLL_STABILITY = "system:poll:stability",
  VIDEO_PROCESS_RESULT = "video:process-result",
  TASK_FAIL = "system:task:fail",
  TASK_FINALIZE = "task:finalize",
}

/**
 * Defines the structure of the payload sent to the worker via Google Cloud Tasks.
 */
export interface TaskPayload {
  taskId: string;
  taskType: string;
  userId: string;
  payload: TaskData;
}

/**
 * Defines the structure of the response sent by the API after successfully creating a task.
 */
export interface TaskCreationResponse {
  taskId: string;
  estimatedPosition: number;
  estimatedWaitTimeSeconds: number;
}
