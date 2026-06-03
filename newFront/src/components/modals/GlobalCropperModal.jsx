import React, { useState, useRef, useEffect } from "react";
import ReactCrop, { centerCrop, makeAspectCrop } from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import { useCropperStore } from "./../../store/useCropperStore";
import { X, Check, Square, Monitor, Smartphone, Maximize } from "lucide-react";

// Helper to get the cropped image data URL
function getCroppedImg(image, crop) {
  const canvas = document.createElement("canvas");
  const scaleX = image.naturalWidth / image.width;
  const scaleY = image.naturalHeight / image.height;

  canvas.width = crop.width;
  canvas.height = crop.height;
  const ctx = canvas.getContext("2d");

  ctx.drawImage(
    image,
    crop.x * scaleX,
    crop.y * scaleY,
    crop.width * scaleX,
    crop.height * scaleY,
    0,
    0,
    crop.width,
    crop.height
  );

  return new Promise((resolve) => {
    resolve(canvas.toDataURL("image/jpeg"));
  });
}

const AspectRatioButton = ({ aspect, currentAspect, onClick, icon: Icon, label }) => {
  const isActive = currentAspect === aspect;
  return (
    <button
      onClick={() => onClick(aspect)}
      className={`
        flex flex-col items-center gap-2 px-3 py-3 rounded-xl transition-all duration-200 border
        ${isActive
          ? 'bg-primary-600 text-white border-primary-500 shadow-lg shadow-primary-900/20'
          : 'bg-neutral-800 border-neutral-700 text-neutral-400 hover:bg-neutral-700 hover:text-white hover:border-neutral-600'}
      `}
    >
      <Icon size={20} />
      <span className="text-[11px] font-medium tracking-wide">{label}</span>
    </button>
  );
};

export const GlobalCropperModal = () => {
  const { isOpen, imageToCrop, onConfirm, onCancel, closeCropper } = useCropperStore();
  const [crop, setCrop] = useState();
  const [aspect, setAspect] = useState(1); // Default to square (1:1)
  const imgRef = useRef(null);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setAspect(1);
      setCrop(undefined);
    }
  }, [isOpen]);

  const handleClose = () => {
    if (onCancel) onCancel();
    closeCropper();
  };

  if (!isOpen) {
    return null;
  }

  const onImageLoad = (e) => {
    const { width, height } = e.currentTarget;
    const newCrop = centerCrop(
      makeAspectCrop(
        {
          unit: 'px',
          width: Math.min(width, height) * 0.9,
        },
        1, // Initial aspect 1:1
        width,
        height
      ),
      width,
      height
    );
    setCrop(newCrop);
  };

  const handleConfirm = async () => {
    if (imgRef.current && crop?.width && crop?.height) {
      const croppedImageUrl = await getCroppedImg(imgRef.current, crop);
      if (onConfirm) {
        onConfirm(croppedImageUrl);
      }
      closeCropper();
    }
  };

  const handleAspectChange = (newAspect) => {
    setAspect(newAspect);

    if (imgRef.current) {
      const { width, height } = imgRef.current;

      // If switching to Free, we don't enforce aspect on the crop rect immediately,
      // but we might want to reset the crop to a default if it's currently invalid?
      // Actually, just updating the aspect state is enough for ReactCrop to unlock the ratio.
      // But if we want to snap the current crop to the new ratio:

      if (newAspect) {
        const newCrop = centerCrop(
          makeAspectCrop(
            {
              unit: 'px',
              width: width * 0.9, // Reset width to 90% of image
            },
            newAspect,
            width,
            height
          ),
          width,
          height
        );
        setCrop(newCrop);
      }
      // If Free (undefined), we leave the crop as is (or could reset it), 
      // but ReactCrop will now allow free resizing.
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/90 backdrop-blur-md transition-opacity"
        onClick={handleClose}
      />

      {/* Modal Content */}
      <div className="relative w-full max-w-6xl h-[90vh] bg-neutral-900 rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-white/10 animate-in fade-in zoom-in-95 duration-200">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-neutral-900 shrink-0">
          <h2 className="text-lg font-semibold text-white tracking-tight">Crop Image</h2>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-white/10 rounded-full text-neutral-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">

          {/* Image Area */}
          <div className="flex-1 bg-black/50 flex items-center justify-center p-8 overflow-hidden relative">
            {/* 
               ReactCrop wrapper needs to be inline-block or fit-content usually, 
               but here we want to center it. 
            */}
            <ReactCrop
              crop={crop}
              onChange={(pixelCrop, percentCrop) => setCrop(pixelCrop)}
              aspect={aspect}
              className="max-h-full max-w-full shadow-2xl"
              style={{ maxHeight: '100%', maxWidth: '100%' }}
            >
              <img
                ref={imgRef}
                src={imageToCrop}
                onLoad={onImageLoad}
                alt="Crop preview"
                className="max-h-full max-w-full object-contain block"
                // Ensure image doesn't overflow parent
                style={{ maxHeight: 'calc(90vh - 80px)', maxWidth: '100%' }}
                crossOrigin={imageToCrop?.startsWith('http') ? "anonymous" : undefined}
              />
            </ReactCrop>
          </div>

          {/* Sidebar Controls */}
          <div className="w-full lg:w-80 bg-neutral-900 border-t lg:border-t-0 lg:border-l border-white/5 p-6 flex flex-col gap-8 shrink-0 z-10">

            <div>
              <label className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-4 block">
                Aspect Ratio
              </label>
              <div className="grid grid-cols-3 gap-3">
                <AspectRatioButton
                  aspect={1}
                  currentAspect={aspect}
                  onClick={handleAspectChange}
                  icon={Square}
                  label="Square"
                />
                <AspectRatioButton
                  aspect={16 / 9}
                  currentAspect={aspect}
                  onClick={handleAspectChange}
                  icon={Monitor}
                  label="16:9"
                />
                <AspectRatioButton
                  aspect={9 / 16}
                  currentAspect={aspect}
                  onClick={handleAspectChange}
                  icon={Smartphone}
                  label="9:16"
                />
                <AspectRatioButton
                  aspect={4 / 3}
                  currentAspect={aspect}
                  onClick={handleAspectChange}
                  icon={Maximize}
                  label="4:3"
                />
                <AspectRatioButton
                  aspect={undefined}
                  currentAspect={aspect}
                  onClick={handleAspectChange}
                  icon={Maximize}
                  label="Free"
                />
              </div>
            </div>

            <div className="mt-auto pt-6 border-t border-white/5 flex flex-col gap-3">
              <button
                onClick={handleConfirm}
                className="w-full py-3 bg-primary-600 hover:bg-primary-500 text-white rounded-xl font-semibold transition-all shadow-lg shadow-primary-600/20 flex items-center justify-center gap-2 active:scale-[0.98]"
              >
                <Check size={20} />
                Apply Crop
              </button>
              <button
                onClick={handleClose}
                className="w-full py-3 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white rounded-xl font-medium transition-colors active:scale-[0.98]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
