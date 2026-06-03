import { z } from "zod";

const partSchema = z.object({
  type: z.enum(['text', 'image']),
  data: z.string().min(1, "Part data cannot be empty."),
  prompt: z.string().optional(),
  referenceType: z.enum(['DEFAULT', 'PERSON', 'PRODUCT', 'ANIMAL', 'STYLE', 'RAW', 'CONTROL']).optional(),
});

/**
 * Base schema for any generation request that is routed by family.
 * It ensures that a model ID and a `parts` array are always provided.
 * The `parts` array contains the multi-modal prompt and image data.
 */
export const familyGenerationSchema = z.object({
  body: z.object({
    model_id: z.string().min(1, "model_id cannot be empty."),
    parts: z.array(partSchema).optional(), // Allow parts to be optional
    provider_payload: z.any().optional(), // Add the new optional payload key
    parameters: z.record(z.string(), z.any()).optional(),
  }).refine(data => data.parts || data.provider_payload, {
    message: "Either 'parts' or 'provider_payload' must be provided.",
    path: ["body"],
  }),
});

