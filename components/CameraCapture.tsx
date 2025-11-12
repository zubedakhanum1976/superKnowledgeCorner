import React, { useState, useRef, useEffect } from 'react';
import { LoadingSpinnerIcon } from './icons';

interface CameraCaptureProps {
  onCapture: (file: File) => void;
  onCancel: () => void;
}

const CameraCapture: React.FC<CameraCaptureProps> = ({ onCapture, onCancel }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mediaStream: MediaStream | null = null;
    const startCamera = async () => {
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: true, // Use a more generic constraint for better device compatibility
          audio: false,
        });
        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      } catch (err) {
        console.error("Error accessing camera:", err);
        if (err instanceof Error) {
            if (err.name === 'NotAllowedError') {
                setError("Camera access was denied. Please allow camera access in your browser settings and refresh the page.");
            } else if (err.name === 'NotFoundError') {
                setError("No camera found. Please ensure a camera is connected and enabled.");
            } else {
                setError(`Could not start camera. Please ensure it is not in use by another app and that permissions are granted. Error: ${err.message}`);
            }
        } else {
            setError("An unknown error occurred while accessing the camera.");
        }
      }
    };

    startCamera();

    return () => {
      // Cleanup: stop all tracks on component unmount using the local stream variable
      if (mediaStream) {
        mediaStream.getTracks().forEach(track => track.stop());
      }
    };
  }, []); // Empty dependency array ensures this runs only once on mount

  const handleTakePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d');
      if (context) {
        // Flip the image horizontally for a mirror effect, which is more intuitive for selfies
        context.translate(video.videoWidth, 0);
        context.scale(-1, 1);
        context.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
        
        // Reset the transformation
        context.setTransform(1, 0, 0, 1, 0, 0);
        
        setCapturedImage(canvas.toDataURL('image/png'));
      }
    }
  };

  const handleRetake = () => {
    setCapturedImage(null);
  };

  const handleConfirm = () => {
    if (canvasRef.current) {
      canvasRef.current.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], 'capture.png', { type: 'image/png' });
          onCapture(file);
        }
      }, 'image/png', 1);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4 animate-fade-in" aria-modal="true" role="dialog">
      <div className="bg-gray-800 rounded-2xl p-4 sm:p-6 w-full max-w-3xl border border-gray-700 text-center">
        <h2 className="text-xl font-bold mb-4 text-gray-200">Take a Photo</h2>
        
        {error ? (
            <div className="bg-red-900/50 text-red-300 p-4 rounded-lg">
                <h3 className="font-bold">Camera Error</h3>
                <p>{error}</p>
            </div>
        ) : (
            <div className="relative aspect-video bg-gray-900 rounded-lg overflow-hidden flex items-center justify-center">
              {!stream && !capturedImage && (
                <div className="flex flex-col items-center text-gray-400">
                    <LoadingSpinnerIcon className="h-8 w-8 animate-spin mb-2" />
                    <p>Starting camera...</p>
                </div>
              )}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover transform -scale-x-100 ${capturedImage || !stream ? 'hidden' : 'block'}`}
              />
              {capturedImage && (
                <img src={capturedImage} alt="Captured" className="w-full h-full object-cover" />
              )}
              <canvas ref={canvasRef} className="hidden" />
            </div>
        )}

        <div className="mt-6 flex flex-col sm:flex-row justify-center gap-3">
          <button
            onClick={onCancel}
            className="w-full sm:w-auto bg-gray-600 hover:bg-gray-500 text-white font-bold py-2.5 px-6 rounded-lg transition-colors"
          >
            Cancel
          </button>
          {!error && (
            <>
              {capturedImage ? (
                <>
                  <button onClick={handleRetake} className="w-full sm:w-auto bg-yellow-600 hover:bg-yellow-500 text-white font-bold py-2.5 px-6 rounded-lg transition-colors">Retake</button>
                  <button onClick={handleConfirm} className="w-full sm:w-auto bg-brand-blue hover:bg-brand-blue-light text-white font-bold py-2.5 px-6 rounded-lg transition-colors">Confirm</button>
                </>
              ) : (
                <button onClick={handleTakePhoto} disabled={!stream} className="w-full sm:w-auto bg-brand-blue hover:bg-brand-blue-light disabled:bg-gray-500 text-white font-bold py-2.5 px-6 rounded-lg transition-colors">Take Photo</button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default CameraCapture;
