import { z } from "zod";

// Schema para una imagen de referencia individual
const referenceImageSchema = z.object({
  referenceId: z.number(),
  referenceType: z.enum([
    "REFERENCE_TYPE_UNSPECIFIED",
    "REFERENCE_TYPE_RAW",
    "REFERENCE_TYPE_MASK",
    "REFERENCE_TYPE_STYLE",
    "REFERENCE_TYPE_SUBJECT",
    "REFERENCE_TYPE_CONTROL"
  ]),
  referenceImage: z.object({
    gcsUri: z.string().url("La URI de GCS debe ser una URL válida."),
  }),
  subjectImageConfig: z.object({
    subjectDescription: z.string().optional(),
    subjectType: z.enum([
      "SUBJECT_TYPE_UNSPECIFIED",
      "SUBJECT_TYPE_DEFAULT",
      "SUBJECT_TYPE_PERSON",
      "SUBJECT_TYPE_PRODUCT"
    ]).optional(),
  }).optional(),
});

// Schema principal para la solicitud de edición
export const imageEditSchema = z.object({
  body: z.object({
    model_id: z.string({ message: "model_id es requerido." }).min(1),
    prompt: z.string({ message: "prompt es requerido." }).min(1),
    instances: z.array(z.object({
        prompt: z.string().min(1),
        referenceImages: z.array(referenceImageSchema).optional(),
    })).min(1, "Se requiere al menos una instancia."),
    parameters: z.object({
        aspectRatio: z.string().optional(),
        sampleCount: z.number().optional(),
        negativePrompt: z.string().optional(),
        enhancePrompt: z.boolean().optional(),
        personGeneration: z.string().optional(),
        safetySetting: z.string().optional(),
        addWatermark: z.boolean().optional(),
        includeRaiReason: z.boolean().optional(),
        language: z.string().optional(),
        seed: z.number().optional(),
    }),
  }),
});
