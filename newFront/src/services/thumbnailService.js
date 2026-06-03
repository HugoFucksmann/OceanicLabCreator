import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile } from '@ffmpeg/util';

// --- Configuración de FFMPEG ---
// Asumo que los archivos de core y wasm están en public/vendor/ffmpeg
// y que vite los copiará al directorio de build.
const CORE_URL = '/vendor/ffmpeg/ffmpeg-core.js';
const WASM_URL = '/vendor/ffmpeg/ffmpeg-core.wasm';

let ffmpeg;

/**
 * Carga la instancia de FFmpeg si aún no está cargada.
 * @returns {Promise<FFmpeg>}
 */
const loadFFmpeg = async () => {
  if (!ffmpeg) {
    ffmpeg = new FFmpeg();
    await ffmpeg.load({ coreURL: CORE_URL, wasmURL: WASM_URL });
  }
  return ffmpeg;
};

/**
 * Genera una miniatura para un archivo de imagen.
 * @param {File} file - El archivo de imagen.
 * @param {number} [maxSize=256] - El tamaño máximo (ancho o alto) de la miniatura.
 * @returns {Promise<string>} Una URL de datos (data URL) de la miniatura en formato WebP.
 */
export const generateImageThumbnail = (file, maxSize = 256) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;

        if (width > height) {
          if (width > maxSize) {
            height *= maxSize / width;
            width = maxSize;
          }
        } else {
          if (height > maxSize) {
            width *= maxSize / height;
            height = maxSize;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/webp', 0.8)); // Formato WebP para eficiencia
      };
      img.onerror = reject;
      img.src = event.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

/**
 * Genera una miniatura para un archivo de video usando Canvas API (sin FFmpeg).
 * Método ligero y rápido que funciona en todos los navegadores modernos.
 * @param {File|Blob} file - El archivo de video.
 * @param {number} [maxSize=256] - El tamaño máximo (ancho o alto) de la miniatura.
 * @param {number} [seekTime=1] - Tiempo en segundos para capturar el frame.
 * @returns {Promise<string>} Una URL de datos (data URL) de la miniatura en formato WebP.
 */
export const generateVideoThumbnailSimple = (file, maxSize = 256, seekTime = 1) => {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    // Crear URL temporal para el video
    const videoUrl = URL.createObjectURL(file);

    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    video.onloadedmetadata = () => {
      // Buscar al tiempo especificado
      video.currentTime = Math.min(seekTime, video.duration);
    };

    video.onseeked = () => {
      try {
        // Calcular dimensiones manteniendo aspect ratio
        let { videoWidth: width, videoHeight: height } = video;

        if (width > height) {
          if (width > maxSize) {
            height *= maxSize / width;
            width = maxSize;
          }
        } else {
          if (height > maxSize) {
            width *= maxSize / height;
            height = maxSize;
          }
        }

        canvas.width = width;
        canvas.height = height;

        // Dibujar el frame actual del video en el canvas
        ctx.drawImage(video, 0, 0, width, height);

        // Convertir a WebP para eficiencia
        const thumbnailDataUrl = canvas.toDataURL('image/webp', 0.8);

        // Limpieza
        URL.revokeObjectURL(videoUrl);
        video.remove();

        resolve(thumbnailDataUrl);
      } catch (error) {
        URL.revokeObjectURL(videoUrl);
        video.remove();
        reject(error);
      }
    };

    video.onerror = (error) => {
      URL.revokeObjectURL(videoUrl);
      video.remove();
      reject(error);
    };

    video.src = videoUrl;
  });
};

/**
 * Genera una miniatura para un archivo de video usando FFmpeg.
 * Extrae un fotograma del segundo 1 del video.
 * @param {File} file - El archivo de video.
 * @returns {Promise<string>} Una URL de datos (data URL) de la miniatura en formato JPG.
 */
export const generateVideoThumbnail = async (file) => {
  // ✅ Try simple method first (faster, no WASM loading)
  try {
    return await generateVideoThumbnailSimple(file);
  } catch (simpleError) {
    console.warn('[Thumbnail] Simple method failed, falling back to FFmpeg:', simpleError);

    // Fallback to FFmpeg if simple method fails
    const ffmpegInstance = await loadFFmpeg();
    const inputFileName = `input-${file.name}`;
    const outputFileName = 'output.jpg';

    await ffmpegInstance.writeFile(inputFileName, await fetchFile(file));

    // Extraer un fotograma del segundo 1
    await ffmpegInstance.exec([
      '-i', inputFileName,
      '-ss', '00:00:01.000',
      '-vframes', '1',
      outputFileName
    ]);

    const data = await ffmpegInstance.readFile(outputFileName);

    // Convertir el resultado a una data:URL para evitar fugas de memoria con ObjectURL
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(new Blob([data.buffer], { type: 'image/jpeg' }));
    });

    // Limpieza de archivos en el sistema de memoria de ffmpeg
    await ffmpegInstance.deleteFile(inputFileName);
    await ffmpegInstance.deleteFile(outputFileName);

    return dataUrl;
  }
};
