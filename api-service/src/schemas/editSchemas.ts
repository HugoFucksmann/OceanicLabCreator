import { z } from 'zod';

const stringToNumber = (val: unknown) =>
  typeof val === 'string' && val !== '' ? Number(val) : val;

const upscaleCreativeSchema = z.object({
  prompt: z.string(),
  creativity: z.preprocess(stringToNumber, z.number()),
});

const upscaleFastSchema = z.object({});

const upscaleConservativeSchema = z.object({});

const restoreSchema = z.object({
  colorize: z.boolean().optional(),
  upscale: z.boolean().optional(),
});

const eraseSchema = z.object({});

const inpaintSchema = z.object({
  prompt: z.string(),
});

const recolorSchema = z.object({
  prompt: z.string(),
  select_prompt: z.string(),
});

const searchAndReplaceSchema = z.object({
  prompt: z.string(),
  search_prompt: z.string(),
});

const removeBackgroundSchema = z.object({});

const replaceBackgroundSchema = z.object({
  prompt: z.string(),
});

const outpaintSchema = z.object({
  prompt: z.string(),
  left: z.preprocess(stringToNumber, z.number().int()),
  right: z.preprocess(stringToNumber, z.number().int()),
  up: z.preprocess(stringToNumber, z.number().int()),
  down: z.preprocess(stringToNumber, z.number().int()),
});

const controlStructureSchema = z.object({
  prompt: z.string(),
  control_strength: z.preprocess(stringToNumber, z.number()),
});

const controlStyleSchema = z.object({
  prompt: z.string(),
  control_strength: z.preprocess(stringToNumber, z.number()),
});

const controlStyleTransferSchema = z.object({
  prompt: z.string(),
});

const editSchemas = {
  'upscale:creative': upscaleCreativeSchema,
  'upscale:fast': upscaleFastSchema,
  'upscale:conservative': upscaleConservativeSchema,
  restore: restoreSchema,
  erase: eraseSchema,
  inpaint: inpaintSchema,
  recolor: recolorSchema,
  'search-and-replace': searchAndReplaceSchema,
  'remove-background': removeBackgroundSchema,
  'replace-background': replaceBackgroundSchema,
  outpaint: outpaintSchema,
  'control:structure': controlStructureSchema,
  'control:style': controlStyleSchema,
  'control:style-transfer': controlStyleTransferSchema,
};

export const getEditSchema = (editType: string) => {
  const schema = editSchemas[editType as keyof typeof editSchemas];
  return schema ? z.object({ body: schema }) : null;
};
