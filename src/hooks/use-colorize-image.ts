import { useMemo } from 'react';

// Helper function to convert hex to HSL
const hexToHsl = (hex: string): { h: number, s: number, l: number } => {
  let r = 0, g = 0, b = 0;
  if (hex.length === 4) {
    r = parseInt(hex[1] + hex[1], 16);
    g = parseInt(hex[2] + hex[2], 16);
    b = parseInt(hex[3] + hex[3], 16);
  } else if (hex.length === 7) {
    r = parseInt(hex[1] + hex[2], 16);
    g = parseInt(hex[3] + hex[4], 16);
    b = parseInt(hex[5] + hex[6], 16);
  }
  r /= 255; g /= 255; b /= 255;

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

    // Convert base and target colors from HEX to HSL
    const baseHsl = hexToHsl(baseColorHex);
    const targetHsl = hexToHsl(targetColorHex);

    // Calculate the difference in hue
    const hueDiff = targetHsl.h - baseHsl.h;

    // Calculate the saturation and brightness multipliers
    // Add a small epsilon to avoid division by zero
    const saturationMultiplier = targetHsl.s / (baseHsl.s + 0.0001);
    const brightnessMultiplier = targetHsl.l / (baseHsl.l + 0.0001);

    // Construct the CSS filter string
    // We use sepia(1) to make the image monochrome based on its existing tones
    // then apply the hue-rotate, saturation, and brightness adjustments.
    return `sepia(1) hue-rotate(${hueDiff}deg) saturate(${saturationMultiplier * 100}%) brightness(${brightnessMultiplier * 100}%)`;

  }, [targetColorHex, baseColorHex]);

  return filterValue;
}
