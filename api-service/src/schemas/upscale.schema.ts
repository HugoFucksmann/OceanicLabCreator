import { z } from 'zod';

// Validates the TaskData structure for an upscale task
export const upscaleSchema = z.object({
  body: z.object({
    tool_id: z.literal('upscale'),
    model_id: z.string(),
    parts: z.array(z.object({
        type: z.literal('image'),
        data: z.string().startsWith('data:image'),
    })).min(1),
    parameters: z.object({
      factor: z.enum(['x2', 'x4']),
      source_item_id: z.string().optional(), // Keep other potential params
    }),
    project_id: z.string().optional(),
  }),
});
