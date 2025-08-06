import { useMemo } from 'react';

// Helper function to convert hex to HSL
const hexToHsl = (hex: string): { h: number, s: number, l: number } => {
  let r = 0, g = 0, b = 0;
  // 3 digits
  if (hex.length === 4) {
    r = parseInt(hex[1] + hex[1], 16);
    g = parseInt(hex[2] + hex[2], 16);
    b = parseInt(hex[3] + hex[3], 16);
  // 6 digits
  } else if (hex.length === 7) {
    r = parseInt(hex[1] + hex[2], 16);
    g = parseInt(hex[3] + hex[4], 16);
    b = parseInt(hex[5] + hex[6], 16);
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

export function useColorizeImage(targetColorHex: string, baseColorHex: string): string {
  const filterValue = useMemo(() => {
    if (!targetColorHex || !baseColorHex) {
      return 'none';
    }

    const baseHsl = hexToHsl(baseColorHex);
    const targetHsl = hexToHsl(targetColorHex);
    
    // Calculate the differences
    const hueDiff = targetHsl.h - baseHsl.h;
    // Add epsilon to avoid division by zero
    const saturationRatio = targetHsl.s / (baseHsl.s + 1e-6); 
    const lightnessRatio = targetHsl.l / (baseHsl.l + 1e-6);

    // This is a simplified approach. A more accurate model would involve more complex filters.
    // The key is to rotate the hue and then adjust saturation and brightness.
    // 'saturate()' and 'brightness()' are multipliers.
    
    // We can't just set them, we must multiply.
    // CSS filters don't have a concept of a "base" color to transform from in the context of `filter` property.
    // The filters are applied to the source image colors. So we use `hue-rotate` which works well.
    // For saturation and brightness, it is more complex.
    // A simple `saturate()` and `brightness()` won't work perfectly for all colors.
    // A better approach is to make the image grayscale and then apply color, but that's complex with just CSS filters.
    // Let's stick to a hue-rotate and a gentle brightness/saturation adjustment.

    // This filter combination is a common way to 're-color' an image that is mostly monochromatic or has a consistent hue.
    // 1. `sepia(1)`: makes the image shades of brown/yellow, creating a good base for hue rotation.
    // 2. `saturate(0)` would make it grayscale, but sepia is better for recoloring.
    // Let's try again with a better logic without sepia.

    return `hue-rotate(${hueDiff}deg) saturate(${saturationRatio}) brightness(${lightnessRatio})`;

  }, [targetColorHex, baseColorHex]);

  return filterValue;
}
