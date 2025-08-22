import React, { useState } from 'react';
import { Play, Download, Eye, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import { Textarea } from './ui/textarea';

const PixelProcessor = ({ 
  imageFile, 
  outputFormat, 
  colorFormat, 
  processingSize, 
  estimatedTime 
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [processedData, setProcessedData] = useState(null);
  const [showPreview, setShowPreview] = useState(false);

  // Mock pixel data generator
  const generateMockPixelData = (width, height) => {
    const pixels = [];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const r = Math.floor(Math.random() * 256);
        const g = Math.floor(Math.random() * 256);
        const b = Math.floor(Math.random() * 256);
        const hex = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
        
        let pixelData = {};
        if (colorFormat === 'rgb') {
          pixelData = { x, y, r, g, b };
        } else if (colorFormat === 'hex') {
          pixelData = { x, y, hex };
        } else {
          pixelData = { x, y, r, g, b, hex };
        }
        
        pixels.push(pixelData);
      }
    }
    return pixels;
  };

  const formatOutput = (pixels) => {
    switch (outputFormat) {
      case 'csv':
        let csvHeader;
        if (colorFormat === 'rgb') {
          csvHeader = 'x,y,red,green,blue\n';
        } else if (colorFormat === 'hex') {
          csvHeader = 'x,y,hex\n';
        } else {
          csvHeader = 'x,y,red,green,blue,hex\n';
        }
        
        const csvRows = pixels.map(pixel => {
          if (colorFormat === 'rgb') {
            return `${pixel.x},${pixel.y},${pixel.r},${pixel.g},${pixel.b}`;
          } else if (colorFormat === 'hex') {
            return `${pixel.x},${pixel.y},${pixel.hex}`;
          } else {
            return `${pixel.x},${pixel.y},${pixel.r},${pixel.g},${pixel.b},${pixel.hex}`;
          }
        }).join('\n');
        
        return csvHeader + csvRows;
        
      case 'json':
        return JSON.stringify({ 
          metadata: {
            format: colorFormat,
            pixelCount: pixels.length,
            generated: new Date().toISOString()
          },
          pixels 
        }, null, 2);
        
      case 'txt':
        return pixels.map(pixel => {
          if (colorFormat === 'rgb') {
            return `(${pixel.x}, ${pixel.y}) RGB(${pixel.r}, ${pixel.g}, ${pixel.b})`;
          } else if (colorFormat === 'hex') {
            return `(${pixel.x}, ${pixel.y}) ${pixel.hex}`;
          } else {
            return `(${pixel.x}, ${pixel.y}) RGB(${pixel.r}, ${pixel.g}, ${pixel.b}) ${pixel.hex}`;
          }
        }).join('\n');
        
      default:
        return '';
    }
  };

  const processImage = async () => {
    if (!imageFile) return;

    setIsProcessing(true);
    setProgress(0);

    try {
      // Simulate processing with progress updates
      const steps = 10;
      for (let i = 0; i <= steps; i++) {
        await new Promise(resolve => setTimeout(resolve, (estimatedTime * 1000) / steps));
        setProgress((i / steps) * 100);
      }

      // Generate mock data based on processing size
      let width = 100, height = 100;
      if (processingSize === 'small') {
        width = height = 25;
      } else if (processingSize === 'medium') {
        width = height = 50;
      } else if (processingSize === 'large') {
        width = height = 100;
      } else {
        width = height = 150; // Original size mock
      }

      const pixels = generateMockPixelData(width, height);
      const formattedData = formatOutput(pixels);
      
      setProcessedData(formattedData);
      setIsProcessing(false);
    } catch (error) {
      console.error('Processing error:', error);
      setIsProcessing(false);
    }
  };

  const downloadData = () => {
    if (!processedData) return;

    const fileExtension = outputFormat;
    const fileName = `pixel_data_${Date.now()}.${fileExtension}`;
    
    const blob = new Blob([processedData], { 
      type: outputFormat === 'json' ? 'application/json' : 'text/plain' 
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getPreviewData = () => {
    if (!processedData) return '';
    const lines = processedData.split('\n');
    const preview = lines.slice(0, 10).join('\n');
    const remaining = lines.length - 10;
    return remaining > 0 ? `${preview}\n... and ${remaining} more lines` : preview;
  };

  return (
    <Card className="p-6">
      <CardHeader className="px-0 pt-0">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Play className="w-5 h-5" />
          Process Image
        </CardTitle>
      </CardHeader>
      <CardContent className="px-0 space-y-6">
        {!processedData && (
          <Button
            onClick={processImage}
            disabled={!imageFile || isProcessing}
            className="w-full"
            size="lg"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" />
                Extract Pixel Data
              </>
            )}
          </Button>
        )}

        {isProcessing && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span>Processing pixels...</span>
              <Badge variant="outline">{Math.round(progress)}%</Badge>
            </div>
            <Progress value={progress} className="w-full" />
          </div>
        )}

        {processedData && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Badge variant="default" className="bg-green-100 text-green-700">
                Processing Complete
              </Badge>
              <Badge variant="outline">
                {processedData.split('\n').length} data points
              </Badge>
            </div>

            <div className="flex gap-3">
              <Button onClick={downloadData} className="flex-1">
                <Download className="w-4 h-4 mr-2" />
                Download {outputFormat.toUpperCase()}
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowPreview(!showPreview)}
              >
                <Eye className="w-4 h-4 mr-2" />
                {showPreview ? 'Hide' : 'Preview'}
              </Button>
            </div>

            {showPreview && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Data Preview:</label>
                <Textarea
                  value={getPreviewData()}
                  readOnly
                  className="h-40 font-mono text-xs"
                />
              </div>
            )}

            <Button
              variant="outline"
              onClick={() => {
                setProcessedData(null);
                setProgress(0);
              }}
              className="w-full"
            >
              Process Another Image
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default PixelProcessor;