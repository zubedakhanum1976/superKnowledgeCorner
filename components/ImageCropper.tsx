import React, { useState, useRef } from 'react';
import ReactCrop, { type Crop, type PixelCrop } from 'react-image-crop';
import { CropIcon } from './icons';

interface ImageCropperProps {
  imageUrl: string;
  onCropComplete: (croppedFile: File) => void;
  onCancel: () => void;
}

/**
 * Utility to crop an image using a canvas.
 * @param image The source HTMLImageElement.
 * @param crop The pixel-based crop dimensions.
 * @param fileName The desired name for the output file.
 * @returns A Promise that resolves with the cropped image as a File object.
 */
function getCroppedImg(
  image: HTMLImageElement,
  crop: PixelCrop,
  fileName: string
): Promise<File> {
  const canvas = document.createElement('canvas');
  const scaleX = image.naturalWidth / image.width;
  const scaleY = image.naturalHeight / image.height;
  canvas.width = crop.width;
  canvas.height = crop.height;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return Promise.reject(new Error('Could not get canvas context'));
  }

  const pixelRatio = window.devicePixelRatio || 1;
  canvas.width = crop.width * pixelRatio;
  canvas.height = crop.height * pixelRatio;
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  ctx.imageSmoothingQuality = 'high';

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

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Canvas is empty'));
          return;
        }
        const file = new File([blob], fileName, { type: 'image/png' });
        resolve(file);
      },
      'image/png',
      1
    );
  });
}

const ImageCropper: React.FC<ImageCropperProps> = ({ imageUrl, onCropComplete, onCancel }) => {
  const [crop, setCrop] = useState<Crop>({
    unit: '%',
    x: 25,
    y: 25,
    width: 50,
    height: 50,
  });
  const [completedCrop, setCompletedCrop] = useState<PixelCrop | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  const handleConfirmCrop = async () => {
    if (completedCrop?.width && completedCrop?.height && imgRef.current) {
      try {
        const croppedFile = await getCroppedImg(
          imgRef.current,
          completedCrop,
          'cropped-image.png'
        );
        onCropComplete(croppedFile);
      } catch (e) {
        console.error('Error cropping image:', e);
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4 animate-fade-in" aria-modal="true" role="dialog">
      <div className="bg-gray-800 rounded-2xl p-4 sm:p-6 w-full max-w-3xl border border-gray-700">
        <h2 className="text-xl font-bold mb-4 text-center text-gray-200">Crop Your Image</h2>
        <div className="bg-gray-900/50 rounded-lg p-2 flex justify-center">
            <ReactCrop
              crop={crop}
              onChange={(_, percentCrop) => setCrop(percentCrop)}
              onComplete={(c) => setCompletedCrop(c)}
              aspect={1}
              minWidth={50}
              minHeight={50}
            >
              <img
                ref={imgRef}
                src={imageUrl}
                alt="Image to crop"
                style={{ maxHeight: '65vh', objectFit: 'contain' }}
                className="w-auto h-auto"
              />
            </ReactCrop>
        </div>
        <div className="mt-6 flex flex-col sm:flex-row justify-end gap-3">
          <button
            onClick={onCancel}
            className="w-full sm:w-auto bg-gray-600 hover:bg-gray-500 text-white font-bold py-2.5 px-6 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirmCrop}
            disabled={!completedCrop?.width || !completedCrop?.height}
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-brand-blue hover:bg-brand-blue-light disabled:bg-gray-600 disabled:opacity-50 text-white font-bold py-2.5 px-6 rounded-lg transition-colors"
          >
            <CropIcon className="h-5 w-5" />
            Confirm Crop
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImageCropper;