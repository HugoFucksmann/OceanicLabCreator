import { v4 as uuidv4 } from 'uuid';
import { db } from '../db';
import { generateImageThumbnail, generateVideoThumbnail } from './thumbnailService';
import { compressImageForUpload } from './blobService'; // Import compression utility
import { buildImagenTaskPayload } from '../lib/builders/imageTaskBuilder';
import { buildGeminiTaskPayload } from '../lib/builders/geminiTaskBuilder';
import { buildVeoTaskPayload } from '../lib/builders/videoTaskBuilder';

/**
 * Service to handle business logic for task creation and management.
 * Decouples logic from React hooks.
 */
export const taskService = {
    /**
     * Validates required parameters for task creation.
     * @throws {Error} If validation fails.
     */
    validateCreationParams: (user, modelId, prompt, userParameters) => {
        if (!user) throw new Error('User must be authenticated.');
        if (!modelId) throw new Error('Model ID is required.');
        if (!prompt) throw new Error('Prompt is required.');
        if (!userParameters) throw new Error('User parameters are required.');
    },

    /**
     * Generates a unique local ID for optimistic UI updates.
     */
    generateLocalId: () => {
        try {
            return uuidv4();
        } catch (e) {
            console.warn('uuidv4 failed, falling back to crypto.randomUUID', e);
            return crypto.randomUUID();
        }
    },

    /**
     * Generates a thumbnail data URL from a file based on model family.
     */
    generateThumbnail: async (file, modelFamily) => {
        if (!file) return null;
        try {
            if (modelFamily === 'imagen' || modelFamily === 'gemini') {
                return await generateImageThumbnail(file);
            } else if (modelFamily === 'veo') {
                return await generateVideoThumbnail(file);
            }
        } catch (error) {
            console.error('Error generating thumbnail:', error);
            return null;
        }
        return null;
    },

    /**
     * Converts a File object to a Base64 string.
     */
    convertFileToBase64: (file) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result.split(',')[1]);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    },

    /**
     * Helper to fetch blob from URL and convert to base64
     */
    fetchAndConvertToBase64: async (url) => {
        try {
            const response = await fetch(url);
            const blob = await response.blob();
            // Reuse existing conversion logic
            const base64 = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result.split(',')[1]);
                reader.onerror = reject;
                reader.readAsDataURL(blob);
            });
            return { base64, mimeType: blob.type };
        } catch (error) {
            console.error('Error fetching/converting URL to base64:', error);
            throw error;
        }
    },

    /**
     * Builds the task payload based on the model family.
     */
    buildPayload: async (modelId, modelFamily, prompt, userParameters, file) => {
        switch (modelFamily) {
            case 'imagen':
                return buildImagenTaskPayload(modelId, prompt, userParameters);
            case 'gemini':
                // Auto-convert file to imageParts if provided but not in parameters
                if (file && (!userParameters.imageParts || userParameters.imageParts.length === 0)) {
                    try {
                        // ✅ Use compression for upload (WebP)
                        const base64Data = await compressImageForUpload(file);
                        userParameters.imageParts = [{
                            data: base64Data,
                            mimeType: 'image/webp' // Compressed is now WebP
                        }];
                    } catch (err) {
                        console.error('Error converting/compressing file for Gemini:', err);
                    }
                }
                return buildGeminiTaskPayload(modelId, prompt, userParameters);
            case 'veo':
                // Process reference images if present
                if (userParameters.reference_images && userParameters.reference_images.length > 0) {
                    try {
                        const processedImages = await Promise.all(userParameters.reference_images.map(async (imgUrl) => {
                            const { base64, mimeType } = await taskService.fetchAndConvertToBase64(imgUrl);
                            return {
                                base64,
                                mimeType: mimeType || 'image/jpeg'
                            };
                        }));
                        userParameters.processedImages = processedImages;
                    } catch (err) {
                        console.error('Error processing reference images for Veo:', err);
                    }
                }
                return buildVeoTaskPayload(modelId, prompt, userParameters);
            default:
                throw new Error(`Unknown model family: ${modelFamily}`);
        }
    },

    /**
     * Creates a local task entry in IndexedDB for optimistic UI.
     */
    createLocalTask: async (localId, user, payload, thumbnailDataUrl, userParameters, modelFamily) => {
        // Determine type based on model family
        const type = modelFamily === 'veo' ? 'video' : 'image';

        const localTask = {
            id: localId,
            status: 'pending',
            payload: payload,
            type: type, // ✅ FIX: Add type field
            model_id: payload.model_id, // ✅ FIX: Add model_id for display
            model_family: modelFamily, // ✅ FIX: Add model_family for filtering
            toolId: userParameters.toolId || null, // ✅ Extract toolId for filtering
            thumbnail_url: thumbnailDataUrl,
            asset_url: null,
            cost: null,
            created_at: new Date().toISOString(),
            user_id: user.id,
            projectId: userParameters.projectId || 'default',
            is_seen: 0, // Initialize as unseen
            storage_path: null,
            signed_asset_url_expires_at: null,
        };
        console.log('[createLocalTask] Inserting task into Dexie:', localTask);
        if (!localTask.id) {
            console.error('[createLocalTask] CRITICAL: Task ID is missing!', localTask);
            throw new Error('Task ID is missing for local creation.');
        }
        await db.tasks.add(localTask);
        return localTask;
    },

    /**
     * Updates a local task with backend response data.
     */
    updateLocalTaskWithBackendData: async (localId, backendTask, thumbnailDataUrl) => {
        // Since we now send the localId to the backend and it respects it,
        // the IDs should match. We just need to update the status and other fields.

        if (backendTask.id !== localId) {
            console.warn(`[taskService] Backend returned different ID (${backendTask.id}) than local (${localId}). This shouldn't happen with the new flow.`);
        }

        // Extract asset_url from results JSONB if not at top level
        const assetUrl = backendTask.asset_url || backendTask.results?.asset_url || backendTask.results?.url || null;

        // ✅ FIX: Normalize status to lowercase for consistency
        const normalizedStatus = backendTask.status?.toLowerCase() || 'pending';

        // --- MULTI-RESULT HANDLING (Task Explosion) ---
        // Check if we have multiple images in results
        let additionalImages = [];
        let primaryAssetUrl = null;

        if (backendTask.results) {
            if (Array.isArray(backendTask.results)) {
                // Case: results is ['url1', 'url2']
                primaryAssetUrl = backendTask.results[0];
                additionalImages = backendTask.results.slice(1);
            } else if (backendTask.results.images && Array.isArray(backendTask.results.images)) {
                // Case: results is { images: ['url1', 'url2'] }
                primaryAssetUrl = backendTask.results.images[0];
                additionalImages = backendTask.results.images.slice(1);
            } else if (backendTask.results.signedUrls && Array.isArray(backendTask.results.signedUrls)) {
                // Case: results is { signedUrls: ['url1', 'url2'] } (Worker standard)
                primaryAssetUrl = backendTask.results.signedUrls[0];
                additionalImages = backendTask.results.signedUrls.slice(1);
            } else {
                // Single result fallback
                primaryAssetUrl = backendTask.asset_url || backendTask.results?.asset_url || backendTask.results?.url || null;
            }
        } else {
            primaryAssetUrl = backendTask.asset_url;
        }

        console.log(`[taskService] Updating local task ${localId} with backend data:`, {
            status: normalizedStatus,
            cost: backendTask.cost,
            primaryAssetUrl,
            additionalImagesCount: additionalImages.length
        });

        // 1. Update the original task with the first image
        await db.tasks.update(localId, {
            status: normalizedStatus,
            cost: backendTask.cost,
            asset_url: primaryAssetUrl,
            results: backendTask.results,
            thumbnail_url: backendTask.thumbnail_url || thumbnailDataUrl,
        });

        // 2. Create new local tasks for additional images
        if (additionalImages.length > 0 && normalizedStatus === 'completed') {
            const originalTask = await db.tasks.get(localId);

            const newTasks = additionalImages.map(imgUrl => ({
                ...originalTask,
                id: uuidv4(), // New local ID
                asset_url: imgUrl,
                // Keep reference to original parent if needed? For now, independent.
                created_at: new Date().toISOString(), // Slightly newer? Or same.
            }));

            console.log(`[taskService] Exploding task ${localId} into ${newTasks.length} additional items`);
            await db.tasks.bulkAdd(newTasks);
        }
    },

    /**
     * Marks a local task as failed.
     */
    markLocalTaskAsFailed: async (localId, errorMessage) => {
        await db.tasks.update(localId, {
            status: 'failed',
            error_message: errorMessage || 'Unknown error',
        });
    }
};
