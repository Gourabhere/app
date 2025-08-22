// Mock data for pixel color extraction
// This simulates the backend pixel processing functionality

export const mockPixelData = {
  // Sample pixel data for a small 5x5 image
  samplePixels: [
    { x: 0, y: 0, r: 255, g: 0, b: 0, hex: '#ff0000' },
    { x: 1, y: 0, r: 0, g: 255, b: 0, hex: '#00ff00' },
    { x: 2, y: 0, r: 0, g: 0, b: 255, hex: '#0000ff' },
    { x: 3, y: 0, r: 255, g: 255, b: 0, hex: '#ffff00' },
    { x: 4, y: 0, r: 255, g: 0, b: 255, hex: '#ff00ff' },
    // ... more pixels would be here
  ],

  // Mock processing function
  generatePixelData: (width, height, colorFormat) => {
    const pixels = [];
    
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        // Generate random RGB values
        const r = Math.floor(Math.random() * 256);
        const g = Math.floor(Math.random() * 256);
        const b = Math.floor(Math.random() * 256);
        
        // Convert to hex
        const hex = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
        
        // Create pixel object based on color format preference
        let pixel = { x, y };
        
        if (colorFormat === 'rgb' || colorFormat === 'both') {
          pixel.r = r;
          pixel.g = g;
          pixel.b = b;
        }
        
        if (colorFormat === 'hex' || colorFormat === 'both') {
          pixel.hex = hex;
        }
        
        pixels.push(pixel);
      }
    }
    
    return pixels;
  },

  // Mock processing time calculation
  calculateProcessingTime: (pixelCount) => {
    // Simulate 10,000 pixels per second processing
    return Math.max(1, Math.ceil(pixelCount / 10000));
  },

  // Format converters
  formatAsCSV: (pixels, colorFormat) => {
    let header;
    
    if (colorFormat === 'rgb') {
      header = 'x,y,red,green,blue\n';
    } else if (colorFormat === 'hex') {
      header = 'x,y,hex\n';
    } else {
      header = 'x,y,red,green,blue,hex\n';
    }
    
    const rows = pixels.map(pixel => {
      if (colorFormat === 'rgb') {
        return `${pixel.x},${pixel.y},${pixel.r},${pixel.g},${pixel.b}`;
      } else if (colorFormat === 'hex') {
        return `${pixel.x},${pixel.y},${pixel.hex}`;
      } else {
        return `${pixel.x},${pixel.y},${pixel.r},${pixel.g},${pixel.b},${pixel.hex}`;
      }
    }).join('\n');
    
    return header + rows;
  },

  formatAsJSON: (pixels, colorFormat) => {
    return JSON.stringify({
      metadata: {
        format: colorFormat,
        pixelCount: pixels.length,
        generatedAt: new Date().toISOString(),
        note: "This is mock data for testing purposes"
      },
      pixels: pixels
    }, null, 2);
  },

  formatAsTXT: (pixels, colorFormat) => {
    return pixels.map(pixel => {
      if (colorFormat === 'rgb') {
        return `Pixel (${pixel.x}, ${pixel.y}): RGB(${pixel.r}, ${pixel.g}, ${pixel.b})`;
      } else if (colorFormat === 'hex') {
        return `Pixel (${pixel.x}, ${pixel.y}): ${pixel.hex}`;
      } else {
        return `Pixel (${pixel.x}, ${pixel.y}): RGB(${pixel.r}, ${pixel.g}, ${pixel.b}) | ${pixel.hex}`;
      }
    }).join('\n');
  }
};

export default mockPixelData;