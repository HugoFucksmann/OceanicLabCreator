import { Router, Request, Response } from "express";
import { SupabaseClientType } from "@oceaniclab/shared";
import { GoogleGenAI, Content, Modality } from "@google/genai";
import { z } from "zod";
import { Logger } from "@oceaniclab/shared";

// This function receives the supabase client instance from index.ts
const createFreeRoutes = (supabase: SupabaseClientType): Router => {
  const router = Router();

  // --- Validation Schema ---
  const freeImageRequestSchema = z.object({
    prompt: z
      .string()
      .min(1, "Prompt cannot be empty.")
      .max(1000, "Prompt is too long."),
    base64Image: z.string().optional(),
    chatHistory: z
      .array(
        z.object({
          role: z.enum(["user", "model"]),
          parts: z.array(
            z.object({
              text: z.string(),
            })
          ),
        })
      )
      .optional(),
  });

  // --- Environment Variables ---
  const apiKeys = [
    process.env.GEMINI_API_KEY_FREE1,
    process.env.GEMINI_API_KEY_FREE2,
    process.env.GEMINI_API_KEY_FREE3,
  ].filter((key) => key) as string[];

  let currentKeyIndex = 0;

  if (apiKeys.length === 0) {
    Logger.warn(
      "No GEMINI_API_KEY_FREE keys found in environment variables. The free generation endpoint will not work."
    );
  }

  /**
   * POST /api/v1/generation/free-image
   * Handles a request for a free image generation.
   */
  router.post("/free-image", async (req: Request, res: Response) => {
    const startTime = Date.now();
    const userId = (req as any).user?.id;

    try {
      if (!userId) {
        Logger.warn("[FreeGen] Request rejected: User not authenticated.");
        return res.status(401).json({ error: "User not authenticated." });
      }

      const validation = freeImageRequestSchema.safeParse(req.body);
      if (!validation.success) {
        Logger.warn(
          `[FreeGen] Request rejected: Invalid body for user ${userId}.`,
          { issues: validation.error.issues }
        );
        return res
          .status(400)
          .json({
            error: "Invalid request body.",
            details: validation.error.issues,
          });
      }

      const { prompt, base64Image, chatHistory } = validation.data;
      Logger.info(
        `[FreeGen] Request received from user ${userId}. Prompt: "${prompt?.substring(
          0,
          80
        )}..."`
      );

      Logger.info(`[FreeGen] Checking generation count for user ${userId}...`);
      const { data: freeGenData, error: dbError } = await supabase
        .from("free_generations")
        .select("generation_count")
        .eq("user_id", userId)
        .single();

      if (dbError && dbError.code !== "PGRST116") {
        throw new Error(`Supabase error: ${dbError.message}`);
      }

      const generationCount = freeGenData?.generation_count || 0;
      Logger.info(
        `[FreeGen] User ${userId} has used ${generationCount}/3 generations.`
      );

      if (generationCount >= 3) {
        Logger.warn(
          `[FreeGen] Request rejected: User ${userId} has reached their limit.`
        );
        return res
          .status(429)
          .json({
            error: "You have reached your limit of 3 free generations.",
          });
      }

      if (apiKeys.length === 0) {
        Logger.error("[FreeGen] Service unavailable: No API keys configured.");
        return res
          .status(503)
          .json({
            error:
              "Service is temporarily unavailable. Please try again later.",
          });
      }

      const apiKey = apiKeys[currentKeyIndex];
      currentKeyIndex = (currentKeyIndex + 1) % apiKeys.length;
      Logger.info(
        `[FreeGen] Using API Key index ${currentKeyIndex} for user ${userId}.`
      );

      const ai = new GoogleGenAI({ apiKey });

      // Build the multimodal content based on user's request
      const contents: Content[] = [];

      // Add chat history if provided
      if (chatHistory) {
        contents.push(...chatHistory);
      }

      // Add the new turn, separating image and text if needed
      if (base64Image) {
        contents.push({
          role: "user",
          parts: [{ inlineData: { mimeType: "image/png", data: base64Image } }],
        });
      }

      // Always add the prompt as the last part of the user's turn
      contents.push({
        role: "user",
        parts: [{ text: prompt }],
      });

      Logger.info(
        `[FreeGen] Sending request to Google GenAI for user ${userId}...`
      );
      const response = await ai.models.generateContent({
        model: "gemini-2.0-flash-preview-image-generation",
        contents,
        config: {
          responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
        // @ts-expect-error - The SDK types seem to be outdated for this preview model.
        // The API throws UNEXPECTED_TOOL_CALL without explicitly disabling tools.
        tools: [],
      });

      let imageData: string | undefined;
      let textResponse: string | undefined;
      const firstCandidate = response.candidates?.[0];

      if (firstCandidate?.content?.parts) {
        for (const part of firstCandidate.content.parts) {
          if (part.inlineData) {
            imageData = part.inlineData.data;
          }
          if (part.text) {
            textResponse = part.text;
          }
        }
      }

      if (!imageData) {
        const blockReason = firstCandidate?.finishReason;
        const safetyRatings = firstCandidate?.safetyRatings;
        const errorMessage =
          textResponse || `Image generation failed. Reason: ${blockReason}`;

        // Log all details in the message string to avoid type conflicts
        const logMessage = `[FreeGen] Image generation failed for user ${userId}. Reason: ${blockReason}. TextResponse: ${textResponse}. SafetyRatings: ${JSON.stringify(
          safetyRatings
        )}`;
        Logger.error(logMessage);

        return res.status(500).json({
          error: errorMessage,
          details: { blockReason, safetyRatings, textResponse },
        });
      }

      Logger.info(
        `[FreeGen] Image received from Google for user ${userId}. Size: ${imageData.length} chars.`
      );
      const MAX_IMAGE_SIZE_BASE_64 = 2800000;
      if (imageData.length > MAX_IMAGE_SIZE_BASE_64) {
        Logger.warn(
          `[FreeGen] Generated image for user ${userId} is too large (${imageData.length} chars).`
        );
        return res
          .status(413)
          .json({
            error:
              "Generated image is too large (over 2MB). Please try a different prompt.",
          });
      }

      Logger.info(
        `[FreeGen] Incrementing generation count for user ${userId}...`
      );
      const { error: updateError } = await supabase.rpc(
        "increment_free_generation_count",
        { p_user_id: userId }
      );

      if (updateError) {
        // Log the error but don't block the user from getting their image
        Logger.error(
          `[FreeGen] FAILED to increment generation count for user ${userId}:`,
          updateError
        );
      } else {
        Logger.info(
          `[FreeGen] Successfully incremented count for user ${userId}.`
        );
      }

      const duration = Date.now() - startTime;
      Logger.info(
        `[FreeGen] Request for user ${userId} completed successfully in ${duration}ms.`
      );
      res.status(200).json({ success: true, imageData });
    } catch (error: unknown) {
      const duration = Date.now() - startTime;
      const logError =
        error instanceof Error ? error : new Error(JSON.stringify(error));
      Logger.error(
        `[FreeGen] Unhandled error for user ${userId} after ${duration}ms:`,
        logError
      );
      if (
        error instanceof Error &&
        error.message?.includes("API key not valid")
      ) {
        return res
          .status(401)
          .json({
            error: "Provider authentication failed. Please check the API key.",
          });
      }
      res.status(500).json({ error: "An internal server error occurred." });
    }
  });

  return router;
};

export default createFreeRoutes;
