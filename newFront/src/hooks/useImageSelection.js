import { useCallback } from 'react';
import { useUIStore } from '../store/useUIStore';
import { useCropperStore } from '../store/useCropperStore';

export const useImageSelection = () => {
    const { openLibrarySelector } = useUIStore();
    const { startCropping } = useCropperStore();

    const selectImage = useCallback((onImageReady) => {
        openLibrarySelector({
            filter: 'image',
            onSelect: (item) => {
                // Determine URL based on item type
                let imageUrl = null;
                let isBlobUrl = false;

                if (item.type === 'local_upload') {
                    imageUrl = item.url;
                } else {
                    // Library item - Priority: Local Blob -> Remote URL
                    if (item.file_blob) {
                        imageUrl = URL.createObjectURL(item.file_blob);
                        isBlobUrl = true;
                    } else {
                        imageUrl = item.asset_url || item.thumbnail_url || item.file_url;
                    }
                }

                if (imageUrl) {
                    startCropping(
                        imageUrl,
                        (croppedUrl) => {
                            onImageReady(croppedUrl);
                            if (isBlobUrl) URL.revokeObjectURL(imageUrl);
                        },
                        () => {
                            // On Cancel
                            if (isBlobUrl) URL.revokeObjectURL(imageUrl);
                        }
                    );
                } else {
                    console.error('No valid URL found for selected item:', item);
                }
            }
        });
    }, [openLibrarySelector, startCropping]);

    return { selectImage };
};
