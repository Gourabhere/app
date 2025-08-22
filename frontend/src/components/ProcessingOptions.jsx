import React, { useState, useEffect } from 'react';
import { Clock, Settings, Zap } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Label } from './ui/label';
import { Badge } from './ui/badge';

const ProcessingOptions = ({ 
  outputFormat, 
  setOutputFormat, 
  colorFormat, 
  setColorFormat, 
  processingSize, 
  setProcessingSize,
  imageFile,
  estimatedTime,
  setEstimatedTime 
}) => {
  
  const [imageInfo, setImageInfo] = useState(null);

  // Calculate processing dimensions based on size option
  const calculateTargetDimensions = (originalWidth, originalHeight, sizeOption) => {
    if (sizeOption === 'original') {
      return { width: originalWidth, height: originalHeight };
    }
    
    const sizeLimits = {
      'small': 250,
      'medium': 500,
      'large': 1000
    };
    
    const maxDimension = sizeLimits[sizeOption] || 500;
    
    if (originalWidth <= maxDimension && originalHeight <= maxDimension) {
      return { width: originalWidth, height: originalHeight };
    }
    
    const scale = Math.min(maxDimension / originalWidth, maxDimension / originalHeight);
    return {
      width: Math.round(originalWidth * scale),
      height: Math.round(originalHeight * scale)
    };
  };

  useEffect(() => {
    if (imageFile) {
      const img = new Image();
      img.onload = () => {
        const info = {
          width: img.width,
          height: img.height,
          pixels: img.width * img.height
        };
        setImageInfo(info);
        
        // Calculate target dimensions and estimated time
        const targetDims = calculateTargetDimensions(info.width, info.height, processingSize);
        const targetPixels = targetDims.width * targetDims.height;
        
        // More realistic estimate: ~50,000 pixels per second
        const estimatedSeconds = Math.max(1, Math.ceil(targetPixels / 50000));
        setEstimatedTime(estimatedSeconds);
      };
      img.src = URL.createObjectURL(imageFile);
    }
  }, [imageFile, processingSize, setEstimatedTime]);

  const processingOptions = [
    { 
      value: 'small', 
      label: 'Small (≤250px)', 
      icon: Zap, 
      color: 'bg-green-100 text-green-700',
      description: 'Fast processing, lower detail'
    },
    { 
      value: 'medium', 
      label: 'Medium (≤500px)', 
      icon: Settings, 
      color: 'bg-blue-100 text-blue-700',
      description: 'Balanced speed and detail'
    },
    { 
      value: 'large', 
      label: 'Large (≤1000px)', 
      icon: Clock, 
      color: 'bg-orange-100 text-orange-700',
      description: 'High detail, slower processing'
    },
    { 
      value: 'original', 
      label: 'Original Size', 
      icon: Clock, 
      color: 'bg-red-100 text-red-700',
      description: 'Maximum detail, longest processing'
    }
  ];

  const formatEstimatedTime = (seconds) => {
    if (seconds < 60) {
      return `~${seconds} seconds`;
    } else if (seconds < 3600) {
      const minutes = Math.ceil(seconds / 60);
      return `~${minutes} minute${minutes > 1 ? 's' : ''}`;
    } else {
      const hours = Math.ceil(seconds / 3600);
      return `~${hours} hour${hours > 1 ? 's' : ''}`;
    }
  };

  return (
    <Card className="p-6">
      <CardHeader className="px-0 pt-0">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Settings className="w-5 h-5" />
          Processing Options
        </CardTitle>
      </CardHeader>
      <CardContent className="px-0 space-y-6">
        {/* Output Format Selection */}
        <div className="space-y-2">
          <Label htmlFor="output-format" className="text-sm font-medium">
            Output Format
          </Label>
          <Select value={outputFormat} onValueChange={setOutputFormat}>
            <SelectTrigger>
              <SelectValue placeholder="Select output format" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="csv">
                <div className="flex flex-col items-start">
                  <span>CSV (x,y,red,green,blue,hex)</span>
                  <span className="text-xs text-muted-foreground">Spreadsheet compatible</span>
                </div>
              </SelectItem>
              <SelectItem value="json">
                <div className="flex flex-col items-start">
                  <span>JSON (structured data)</span>
                  <span className="text-xs text-muted-foreground">API and programming friendly</span>
                </div>
              </SelectItem>
              <SelectItem value="txt">
                <div className="flex flex-col items-start">
                  <span>TXT (simple text list)</span>
                  <span className="text-xs text-muted-foreground">Human readable format</span>
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Color Format Selection */}
        <div className="space-y-2">
          <Label htmlFor="color-format" className="text-sm font-medium">
            Color Format
          </Label>
          <Select value={colorFormat} onValueChange={setColorFormat}>
            <SelectTrigger>
              <SelectValue placeholder="Select color format" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="rgb">
                <div className="flex flex-col items-start">
                  <span>RGB Values Only</span>
                  <span className="text-xs text-muted-foreground">Red, Green, Blue (0-255)</span>
                </div>
              </SelectItem>
              <SelectItem value="hex">
                <div className="flex flex-col items-start">
                  <span>Hex Codes Only</span>
                  <span className="text-xs text-muted-foreground">#RRGGBB format</span>
                </div>
              </SelectItem>
              <SelectItem value="both">
                <div className="flex flex-col items-start">
                  <span>Both RGB & Hex</span>
                  <span className="text-xs text-muted-foreground">Complete color information</span>
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Processing Size Selection */}
        <div className="space-y-2">
          <Label htmlFor="processing-size" className="text-sm font-medium">
            Processing Quality
          </Label>
          <Select value={processingSize} onValueChange={setProcessingSize}>
            <SelectTrigger>
              <SelectValue placeholder="Select processing size" />
            </SelectTrigger>
            <SelectContent>
              {processingOptions.map((option) => {
                const Icon = option.icon;
                return (
                  <SelectItem key={option.value} value={option.value}>
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4" />
                      <div className="flex flex-col items-start">
                        <span>{option.label}</span>
                        <span className="text-xs text-muted-foreground">{option.description}</span>
                      </div>
                    </div>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>

        {/* Image Info and Estimated Time */}
        {imageInfo && (
          <div className="space-y-3 p-4 bg-muted/50 rounded-lg">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium">Original Size:</span>
                <br />
                <span className="text-muted-foreground">{imageInfo.width} × {imageInfo.height}</span>
              </div>
              <div>
                <span className="font-medium">Total Pixels:</span>
                <br />
                <span className="text-muted-foreground">{imageInfo.pixels.toLocaleString()}</span>
              </div>
            </div>

            {processingSize && (
              <div className="text-sm">
                <span className="font-medium">Processing Size:</span>
                <br />
                <span className="text-muted-foreground">
                  {(() => {
                    const targetDims = calculateTargetDimensions(imageInfo.width, imageInfo.height, processingSize);
                    return `${targetDims.width} × ${targetDims.height} (${(targetDims.width * targetDims.height).toLocaleString()} pixels)`;
                  })()}
                </span>
              </div>
            )}
            
            {estimatedTime && (
              <div className="flex items-center gap-2 pt-2 border-t">
                <Clock className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-medium">Estimated Time:</span>
                <Badge variant="secondary" className="font-mono">
                  {formatEstimatedTime(estimatedTime)}
                </Badge>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ProcessingOptions;