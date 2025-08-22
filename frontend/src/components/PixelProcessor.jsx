import React, { useState, useRef } from 'react';
import { Play, Download, Eye, Loader2, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import { Textarea } from './ui/textarea';
import { Alert, AlertDescription } from './ui/alert';
import { useToast } from '../hooks/use-toast';
import { pixelApi } from '../services/pixelApi';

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
  const [currentJob, setCurrentJob] = useState(null);
  const [error, setError] = useState(null);
  const { toast } = useToast();
  const pollIntervalRef = useRef(null);

  const pollStatus = async (processId) => {
    try {
      const status = await pixelApi.getProcessStatus(processId);
      setProgress(status.progress);
      
      if (status.completed) {
        clearInterval(pollIntervalRef.current);
        
        if (status.status === 'completed') {
          setIsProcessing(false);
          toast({
            title: "Processing Complete",
            description: "Your pixel data is ready for download!",
          });
        } else if (status.status === 'error') {
          setIsProcessing(false);
          setError(status.message);
          toast({
            title: "Processing Failed",
            description: status.message,
            variant: "destructive",
          });
        }
      }
    } catch (err) {
      console.error('Error polling status:', err);
      clearInterval(pollIntervalRef.current);
      setIsProcessing(false);
      setError('Failed to check processing status');
    }
  };

  const processImage = async () => {
    if (!imageFile) return;

    setIsProcessing(true);
    setProgress(0);
    setError(null);

    try {
      // Upload and start processing
      const response = await pixelApi.uploadImage(imageFile, {
        outputFormat,
        colorFormat,
        processingSize
      });

      setCurrentJob(response);
      
      toast({
        title: "Processing Started",
        description: `Estimated time: ${response.estimated_time} seconds`,
      });

      // Start polling for status updates
      pollIntervalRef.current = setInterval(() => {
        pollStatus(response.process_id);
      }, 1000);

    } catch (error) {
      console.error('Processing error:', error);
      setIsProcessing(false);
      setError(error.message);
      toast({
        title: "Processing Failed",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const downloadData = async () => {
    if (!currentJob) return;

    try {
      const response = await pixelApi.downloadResult(currentJob.process_id);
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      
      // Get filename from response headers or generate one
      const contentDisposition = response.headers['content-disposition'];
      let filename = `pixel_data_${Date.now()}.${outputFormat}`;
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }
      
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast({
        title: "Download Complete",
        description: `Downloaded ${filename}`,
      });

    } catch (error) {
      console.error('Download error:', error);
      toast({
        title: "Download Failed",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const previewData = async () => {
    if (!currentJob || processedData) return;

    try {
      const response = await pixelApi.downloadResult(currentJob.process_id);
      const dataText = await response.data.text();
      setProcessedData(dataText);
      setShowPreview(true);
    } catch (error) {
      console.error('Preview error:', error);
      toast({
        title: "Preview Failed",
        description: "Could not load data preview",
        variant: "destructive",
      });
    }
  };

  const getPreviewData = () => {
    if (!processedData) return '';
    const lines = processedData.split('\n');
    const preview = lines.slice(0, 10).join('\n');
    const remaining = lines.length - 10;
    return remaining > 0 ? `${preview}\n... and ${remaining} more lines` : preview;
  };

  const resetProcessor = () => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
    }
    setCurrentJob(null);
    setProcessedData(null);
    setProgress(0);
    setIsProcessing(false);
    setError(null);
    setShowPreview(false);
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
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {error}
            </AlertDescription>
          </Alert>
        )}

        {!currentJob && !isProcessing && (
          <Button
            onClick={processImage}
            disabled={!imageFile}
            className="w-full"
            size="lg"
          >
            <Play className="w-4 h-4 mr-2" />
            Extract Pixel Data
          </Button>
        )}

        {isProcessing && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span>Processing pixels...</span>
              <Badge variant="outline">{progress}%</Badge>
            </div>
            <Progress value={progress} className="w-full" />
            {currentJob && (
              <p className="text-sm text-muted-foreground text-center">
                Estimated time: ~{currentJob.estimated_time} seconds
              </p>
            )}
          </div>
        )}

        {currentJob && !isProcessing && progress >= 100 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Badge variant="default" className="bg-green-100 text-green-700">
                Processing Complete
              </Badge>
              <Badge variant="outline">
                {currentJob.image_info.width} × {currentJob.image_info.height} pixels
              </Badge>
            </div>

            <div className="flex gap-3">
              <Button onClick={downloadData} className="flex-1">
                <Download className="w-4 h-4 mr-2" />
                Download {outputFormat.toUpperCase()}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  if (!processedData) {
                    previewData();
                  } else {
                    setShowPreview(!showPreview);
                  }
                }}
              >
                <Eye className="w-4 h-4 mr-2" />
                {showPreview ? 'Hide' : 'Preview'}
              </Button>
            </div>

            {showPreview && processedData && (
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
              onClick={resetProcessor}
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