/**
 * Builds the task payload for Veo video generation models.
 * This function takes user inputs and formats them according to the backend's expected schema.
 *
 * @param {string} modelId - The ID of the selected Veo model (e.g., 'veo-3.1-generate-preview').
 * @param {string} prompt - The text prompt for video generation.
 * @param {object} userParameters - An object containing user-selected parameters.
 * @param {string} userParameters.resolution - The desired video resolution (e.g., '720p', '1080p').
 * @param {string} userParameters.aspectRatio - The desired aspect ratio (e.g., '16:9', '9:16').
 * @param {number} userParameters.durationSeconds - The desired video duration in seconds (e.g., 4, 6, 8).
 * @returns {object} The formatted task payload for the backend.
 */
export function buildVeoTaskPayload(modelId, prompt, userParameters) {
  if (!modelId || !prompt || !userParameters) {
    throw new Error("Missing required parameters for buildVeoTaskPayload.");
  }

  const providerPayload = {
    model_id: modelId,
    prompt: prompt,
    resolution: userParameters.resolution,
    aspectRatio: userParameters.aspectRatio,
    durationSeconds: userParameters.durationSeconds,
  };

  // Handle processed images based on reference type
  if (userParameters.processedImages && userParameters.processedImages.length > 0) {
    const images = userParameters.processedImages;
    const refType = userParameters.reference_type;

    if (refType === 'first_last_frames') {
      // First image is the starting frame
      if (images[0]) {
        providerPayload.image = { bytesBase64Encoded: images[0].base64 };
      }
      // Second image is the ending frame (if provided)
      if (images[1]) {
        providerPayload.lastFrame = { bytesBase64Encoded: images[1].base64 };
      }
    } else {
      // Handle 'style' or 'ingredients' (subject)
      // Vertex AI expects: 'style' or 'asset' (for subject)
      let vertexRefType = 'style'; // Default to style

      if (refType === 'ingredients') {
        vertexRefType = 'asset'; // 'asset' represents subject/ingredient images
      }

      // Map to reference images with correct Vertex AI structure
      providerPayload.referenceImages = images.map(img => ({
        referenceType: vertexRefType,
        image: { 
          bytesBase64Encoded: img.base64,
          mimeType: img.mimeType || 'image/jpeg' // Use mimeType from processed image or default to jpeg
        }
      }));
    }
  }

  return {
    model_id: modelId,
    provider_payload: providerPayload,
    task_type: "video",
  };
}
