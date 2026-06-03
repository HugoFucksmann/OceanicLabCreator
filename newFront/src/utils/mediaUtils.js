/**
 * Determines if a task corresponds to a video generation based on its metadata.
 * @param {object} task - The task object.
 * @returns {boolean} True if it's a video task.
 */
export const isVideoTask = (task) => {
    if (!task) return false;

    // 1. Check model family (most reliable)
    const family = task.model_family?.toLowerCase() || task.family?.toLowerCase();
    if (family === 'veo' || family === 'video') return true;
    if (family === 'imagen' || family === 'gemini' || family === 'stable-diffusion') return false;

    // 2. Check type field
    if (task.type === 'video') return true;

    // 3. Check payload model_id (fallback for legacy tasks)
    const modelId = task.model_id || task.payload?.model_id;
    if (modelId && (modelId.includes('veo') || modelId.includes('video'))) return true;

    return false;
};

/**
 * Checks if a URL points to a video file.
 * @param {string} url 
 * @returns {boolean}
 */
export const isVideoUrl = (url) => {
    if (!url) return false;
    // Remove query params for extension check
    const cleanUrl = url.split('?')[0].toLowerCase();
    return cleanUrl.endsWith('.mp4') ||
        cleanUrl.endsWith('.mov') ||
        cleanUrl.endsWith('.webm') ||
        url.toLowerCase().startsWith('data:video/');
};
