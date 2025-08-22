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
        
        // Calculate estimated processing time based on size
        let pixelCount;
        if (processingSize === 'original') {
          pixelCount = info.pixels;
        } else if (processingSize === 'large') {
          pixelCount = Math.min(info.pixels, 1000 * 1000);
        } else if (processingSize === 'medium') {
          pixelCount = Math.min(info.pixels, 500 * 500);
        } else {
          pixelCount = Math.min(info.pixels, 250 * 250);
        }
        
        // Estimated processing: ~10,000 pixels per second
        const estimatedSeconds = Math.max(1, Math.ceil(pixelCount / 10000));
        setEstimatedTime(estimatedSeconds);
      };
      img.src = URL.createObjectURL(imageFile);
    }
  }, [imageFile, processingSize, setEstimatedTime]);

  const processingOptions = [
    { value: 'small', label: 'Small (250x250)', icon: Zap, color: 'bg-green-100 text-green-700' },
    { value: 'medium', label: 'Medium (500x500)', icon: Settings, color: 'bg-yellow-100 text-yellow-700' },
    { value: 'large', label: 'Large (1000x1000)', icon: Clock, color: 'bg-orange-100 text-orange-700' },
    { value: 'original', label: 'Original Size', icon: Clock, color: 'bg-red-100 text-red-700' }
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
              <SelectItem value="csv">CSV (x,y,red,green,blue,hex)</SelectItem>
              <SelectItem value="json">JSON (structured data)</SelectItem>
              <SelectItem value="txt">TXT (simple text list)</SelectItem>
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
              <SelectItem value="rgb">RGB Values Only</SelectItem>
              <SelectItem value="hex">Hex Codes Only</SelectItem>
              <SelectItem value="both">Both RGB & Hex</SelectItem>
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
                      {option.label}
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