/**
 * Builds the task payload for image generation models (e.g., Imagen family).
 * This function takes user inputs and formats them according to the backend's expected schema.
 *
 * @param {string} modelId - The ID of the selected image model (e.g., 'imagen-4.0-generate-001').
 * @param {string} prompt - The text prompt for image generation.
 * @param {object} userParameters - An object containing user-selected parameters.
 * @param {string} userParameters.aspectRatio - The desired aspect ratio (e.g., '1:1', '16:9').
 * @param {number} userParameters.numberOfImages - The number of images to generate (1-4).
 * @param {string} [userParameters.sampleImageSize] - Optional: For 'ultra' models, the output size (e.g., '1K', '2K').
 * @returns {object} The formatted task payload for the backend.
 */
export function buildImagenTaskPayload(modelId, prompt, userParameters) {
  if (!modelId || !prompt || !userParameters) {
    throw new Error("Missing required parameters for buildImagenTaskPayload.");
  }

  const parameters = {
    aspectRatio: userParameters.aspectRatio,
    numberOfImages: userParameters.numberOfImages,
    personGeneration: "allow_adult", // Fixed for Imagen models as per documentation
  };

  // Add sampleImageSize only if it's provided and relevant (e.g., for 'ultra' models)
  if (userParameters.sampleImageSize) {
    parameters.sampleImageSize = userParameters.sampleImageSize;
  }

  return {
    model_id: modelId,
    parts: [
      { type: "text", data: prompt },
    ],
    parameters: parameters,
  };
}
