import { useMemo } from 'react';
import { BASE_FRAME_COLOR } from '@/lib/constants';

// Helper function to convert hex to HSL
const hexToHsl = (hex: string): { h: number, s: number, l: number } | null => {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) return null;
  const hexValue = hex.substring(1);
  let r = 0, g = 0, b = 0;
  
  const shorthandRegex = /^([a-f\d])([a-f\d])([a-f\d])$/i;
  const fullHex = hexValue.replace(shorthandRegex, (m, r, g, b) => r + r + g + g + b + b);
  const result = /^([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(fullHex);

  if (result) {
    r = parseInt(result[1], 16);
    g = parseInt(result[2], 16);
    b = parseInt(result[3], 16);
  } else {
    return null;
  }
  
  r /= 255;
  g /= 255;
  b /= 255;
  
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return { h: h * 360, s: s * 100, l: l * 100 };
};

export function useColorizeImage(targetColorHex: string, baseColorHex: string = BASE_FRAME_COLOR): string {
  const filterValue = useMemo(() => {
    if (!targetColorHex) {
      return 'none';
    }

    const baseHsl = hexToHsl(baseColorHex);
    const targetHsl = hexToHsl(targetColorHex);
    
    if (!baseHsl || !targetHsl) {
        return 'none';
    }

    const hueDiff = targetHsl.h - baseHsl.h;

    // This is the most effective filter for re-coloring a base image of a specific hue.
    // We only need to rotate the hue. Saturation and brightness adjustments are less predictable
    // and can wash out the image. Hue-rotate preserves the original image's tones.
    return `hue-rotate(${hueDiff}deg)`;

  }, [targetColorHex, baseColorHex]);

  return filterValue;
}
