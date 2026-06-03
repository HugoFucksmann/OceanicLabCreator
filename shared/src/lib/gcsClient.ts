import { Storage } from '@google-cloud/storage';
import { Logger } from './logger';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';

let storage: Storage;

function getStorageClient(): Storage {
    if (!storage) {
        Logger.info('[GCSClient] Initializing new Google Cloud Storage client...');

        const credentialsPath = process.env.INTERNAL_GCS_CREDENTIALS;

        try {
            // En Cloud Run, usar credenciales por defecto (Application Default Credentials)
            // En desarrollo local, usar archivo de credenciales si existe
            if (credentialsPath && fs.existsSync(credentialsPath)) {
                storage = new Storage({
                    keyFilename: credentialsPath,
                });
                Logger.info('[GCSClient] Using credentials file: ' + credentialsPath);
            } else {
                // Usar Application Default Credentials (funciona en Cloud Run)
                storage = new Storage();
                Logger.info('[GCSClient] Using Application Default Credentials');
            }
            Logger.info('[GCSClient] Google Cloud Storage client initialized successfully.');
        } catch (error) {
            Logger.error('[GCSClient] Failed to initialize Google Cloud Storage client:', error as Error);
            throw error;
        }
    }
    return storage;
}

const GCS_TEMP_BUCKET = process.env.GCS_TEMP_BUCKET_NAME;
const GCS_FINAL_BUCKET = process.env.GCS_FINAL_BUCKET_NAME;

async function uploadBufferToBucket(bucketName: string, fileBuffer: Buffer, fileName: string, mimeType: string): Promise<string> {
    const bucket = getStorageClient().bucket(bucketName);
    const blob = bucket.file(fileName);
    const blobStream = blob.createWriteStream({
        resumable: false,
        contentType: mimeType,
    });

    return new Promise((resolve, reject) => {
        blobStream.on('error', (err: Error) => reject(err));
        blobStream.on('finish', () => {
            const gcsPath = `gs://${bucketName}/${fileName}`;
            resolve(gcsPath);
        });
        blobStream.end(fileBuffer);
    });
}

export const uploadTempFile = async (file: Express.Multer.File): Promise<string> => {
    if (!GCS_TEMP_BUCKET) {
        throw new Error('GCS_TEMP_BUCKET_NAME environment variable must be set.');
    }
    const extension = file.originalname.split('.').pop() || 'tmp';
    const fileName = `${uuidv4()}.${extension}`;
    return uploadBufferToBucket(GCS_TEMP_BUCKET, file.buffer, fileName, file.mimetype);
};

export const uploadFinalResult = async (fileBuffer: Buffer, fileName: string, mimeType: string): Promise<string> => {
    if (!GCS_FINAL_BUCKET) {
        throw new Error('GCS_FINAL_BUCKET_NAME environment variable must be set.');
    }
    return uploadBufferToBucket(GCS_FINAL_BUCKET, fileBuffer, fileName, mimeType);
};

async function uploadFileToBucket(bucketName: string, filePath: string, fileName: string, mimeType: string): Promise<string> {
    const bucket = getStorageClient().bucket(bucketName);
    const blob = bucket.file(fileName);
    const blobStream = blob.createWriteStream({
        resumable: false,
        contentType: mimeType,
    });

    const readStream = fs.createReadStream(filePath);

    return new Promise((resolve, reject) => {
        readStream.pipe(blobStream)
            .on('error', (err: Error) => reject(err))
            .on('finish', () => {
                const gcsPath = `gs://${bucketName}/${fileName}`;
                Logger.info(`Successfully uploaded file to ${gcsPath}`);
                resolve(gcsPath);
            });
    });
}

export const uploadTempResult = async (source: Buffer | string, fileName: string, mimeType: string): Promise<string> => {
    if (!GCS_TEMP_BUCKET) {
        throw new Error('GCS_TEMP_BUCKET_NAME environment variable must be set.');
    }
    if (typeof source === 'string') {
        return uploadFileToBucket(GCS_TEMP_BUCKET, source, fileName, mimeType);
    } else {
        return uploadBufferToBucket(GCS_TEMP_BUCKET, source, fileName, mimeType);
    }
};

export const downloadGCSFile = async (gcsUrl: string): Promise<Buffer> => {
    const [bucketName, ...filePathParts] = gcsUrl.replace('gs://', '').split('/');
    const fileName = filePathParts.join('/');
    const [buffer] = await getStorageClient().bucket(bucketName).file(fileName).download();
    return buffer;
};

export const deleteGCSFile = async (gcsUrl: string): Promise<void> => {
    const [bucketName, ...filePathParts] = gcsUrl.replace('gs://', '').split('/');
    const fileName = filePathParts.join('/');
    await getStorageClient().bucket(bucketName).file(fileName).delete();
    Logger.info(`Successfully deleted file from ${gcsUrl}`);
};

export const getGCSFileAsPublicUrl = async (gcsUrl: string): Promise<string> => {
    const [bucketName, ...filePathParts] = gcsUrl.replace('gs://', '').split('/');
    const fileName = filePathParts.join('/');

    // First, get the content type from the file's metadata.
    const [metadata] = await getStorageClient().bucket(bucketName).file(fileName).getMetadata();
    const contentType = metadata.contentType || 'image/png'; // Default to image/png

    const options = {
        version: 'v4' as const,
        action: 'read' as const,
        expires: Date.now() + 2 * 60 * 60 * 1000, // 2 hours
        responseType: contentType, // Explicitly set the content type for the response
    };

    const [url] = await getStorageClient().bucket(bucketName).file(fileName).getSignedUrl(options);
    return url;
};

export const copyToFinalBucket = async (sourceGcsUrl: string): Promise<string> => {
    if (!GCS_FINAL_BUCKET) {
        throw new Error('GCS_FINAL_BUCKET_NAME environment variable must be set.');
    }
    const [sourceBucketName, ...sourceFilePathParts] = sourceGcsUrl.replace('gs://', '').split('/');
    const sourceFileName = sourceFilePathParts.join('/');

    const sourceFile = getStorageClient().bucket(sourceBucketName).file(sourceFileName);
    const destinationFile = getStorageClient().bucket(GCS_FINAL_BUCKET).file(sourceFileName);

    await sourceFile.copy(destinationFile);

    const finalGcsPath = `gs://${GCS_FINAL_BUCKET}/${sourceFileName}`;
    Logger.info(`Successfully copied ${sourceGcsUrl} to ${finalGcsPath}`);
    return finalGcsPath;
};

export const moveFileToPermanentStorage = async (tempGcsUrl: string, userId: string, taskId: string): Promise<string> => {
    if (!GCS_FINAL_BUCKET) {
        throw new Error('GCS_FINAL_BUCKET_NAME environment variable must be set.');
    }
    const [sourceBucketName, ...sourceFilePathParts] = tempGcsUrl.replace('gs://', '').split('/');
    const sourceFileName = sourceFilePathParts.join('/');

    const extension = sourceFileName.split('.').pop() || 'tmp';
    const permanentFileName = `${userId}/${taskId}/result.${extension}`;

    const sourceFile = getStorageClient().bucket(sourceBucketName).file(sourceFileName);
    const destinationFile = getStorageClient().bucket(GCS_FINAL_BUCKET).file(permanentFileName);

    await sourceFile.move(destinationFile);

    const permanentGcsPath = `gs://${GCS_FINAL_BUCKET}/${permanentFileName}`;
    Logger.info(`Successfully moved ${tempGcsUrl} to ${permanentGcsPath}`);
    return permanentGcsPath;
};

export const getFileMetadata = async (gcsUrl: string): Promise<{ size: number; contentType: string; }> => {
    const [bucketName, ...filePathParts] = gcsUrl.replace('gs://', '').split('/');
    const fileName = filePathParts.join('/');

    const [metadata] = await getStorageClient().bucket(bucketName).file(fileName).getMetadata();

    return {
        size: Number(metadata.size),
        contentType: metadata.contentType || 'application/octet-stream',
    };
};

export const getUploadSignedUrl = async (fileName: string, contentType: string): Promise<{ signedUrl: string; gcsUri: string; }> => {
    if (!GCS_TEMP_BUCKET) {
        throw new Error('GCS_TEMP_BUCKET_NAME environment variable must be set.');
    }

    Logger.info(`Generating signed URL for: ${fileName}, contentType: ${contentType}, bucket: ${GCS_TEMP_BUCKET}`);

    const options = {
        version: 'v4' as const,
        action: 'write' as const,
        expires: Date.now() + 15 * 60 * 1000, // 15 minutes
        contentType: contentType,
    };

    const [url] = await getStorageClient().bucket(GCS_TEMP_BUCKET).file(fileName).getSignedUrl(options);

    Logger.info(`Generated signed URL domain: ${new URL(url).hostname}`);

    return {
        signedUrl: url,
        gcsUri: `gs://${GCS_TEMP_BUCKET}/${fileName}`
    };
};
