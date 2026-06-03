import { z } from "zod";

export const signedUrlSchema = z.object({
  body: z.object({
    fileName: z.string().min(1, "El nombre del archivo es requerido."),
    contentType: z.string().min(1, "El tipo de contenido es requerido."),
  }),
});

export const getSignedUrlForExistingObjectSchema = z.object({
  body: z.object({
    gcsPaths: z.array(z.string()).min(1, "El array de rutas de GCS no puede estar vacío."),
  }),
});