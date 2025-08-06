
import { useState, useEffect } from 'react';

export function useColorizeImage(imageUrl: string | null, color: string): string {
  const [colorizedUrl, setColorizedUrl] = useState(imageUrl || '');

  useEffect(() => {
    if (!imageUrl || !color || !imageUrl.startsWith('http')) {
      if(imageUrl) setColorizedUrl(imageUrl);
      return;
    }

    let isCancelled = false;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = 'Anonymous'; 

    img.onload = () => {
      if (isCancelled) return;

      canvas.width = img.width;
      canvas.height = img.height;

      // 1. Draw original image
      ctx.drawImage(img, 0, 0);
      
      // 2. Convert to grayscale
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
        data[i] = avg; // red
        data[i + 1] = avg; // green
        data[i + 2] = avg; // blue
      }
      ctx.putImageData(imageData, 0, 0);
      
      // 3. Apply color tint
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // 4. Boost brightness/contrast by layering the original grayscale image
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.2; // Adjust for intensity
      ctx.drawImage(canvas, 0, 0);
      ctx.globalAlpha = 1.0;

      // Reset composite operation
      ctx.globalCompositeOperation = 'source-over';
      
      if (!isCancelled) {
        setColorizedUrl(canvas.toDataURL());
      }
    };
    
    img.onerror = () => {
        // If there's a CORS issue or other error, just use the original URL
        if (!isCancelled) {
            setColorizedUrl(imageUrl);
        }
    }

    img.src = imageUrl;

    return () => {
      isCancelled = true;
    };
  }, [imageUrl, color]);

  return colorizedUrl;
}
