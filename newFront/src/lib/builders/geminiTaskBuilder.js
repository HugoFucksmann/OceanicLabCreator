/**
 * Builds the task payload for Gemini image generation models.
 * This function takes user inputs and formats them according to the backend's expected schema.
 *
 * @param {string} modelId - The ID of the selected Gemini model (e.g., 'gemini-2.5-flash-image-preview').
 * @param {string} prompt - The text prompt for image generation.
 * @param {object} userParameters - An object containing user-selected parameters.
 * @param {string} userParameters.aspectRatio - The desired aspect ratio (e.g., '1:1', '16:9').
 * @param {Array<string>} [userParameters.imageParts] - Optional: An array of base64 encoded image strings to include as input.
 * @returns {object} The formatted task payload for the backend.
 */
export function buildGeminiTaskPayload(modelId, prompt, userParameters) {
  if (!modelId || !prompt || !userParameters) {
    throw new Error("Missing required parameters for buildGeminiTaskPayload.");
  }

  const parts = [];

  // Add image parts first (Context)
  if (userParameters.imageParts && Array.isArray(userParameters.imageParts) && userParameters.imageParts.length > 0) {
    userParameters.imageParts.forEach(imagePart => {
      // Handle both string (base64/dataUrl) and object structure from hook
      const data = typeof imagePart === 'object' && imagePart.data ? imagePart.data : imagePart;
      parts.push({ type: "image", data: data });
    });
  }

  // Add text prompt last (Instruction)
  parts.push({ type: "text", data: prompt });

  const parameters = {
    aspectRatio: userParameters.aspectRatio,
    resolution: userParameters.resolution, // Used by Gemini Pro
    textRendering: userParameters.textRendering,
    googleSearchGrounding: userParameters.googleSearchGrounding,
    thinkingMode: userParameters.thinkingMode,
  };

  return {
    model_id: modelId,
    parts: parts,
    parameters: parameters,
  };
}
