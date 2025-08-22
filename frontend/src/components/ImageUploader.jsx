import React, { useState, useCallback } from 'react';
import { Upload, Image, X } from 'lucide-react';
import { Card } from './ui/card';
import { Button } from './ui/button';

const ImageUploader = ({ onImageSelect, selectedImage }) => {
  const [dragActive, setDragActive] = useState(false);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('image/')) {
        onImageSelect(file);
      }
    }
  }, [onImageSelect]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  }, []);

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files[0]) {
      onImageSelect(e.target.files[0]);
    }
  };

  const removeImage = () => {
    onImageSelect(null);
  };

  return (
    <Card className="p-6">
      {selectedImage ? (
        <div className="relative">
          <img
            src={URL.createObjectURL(selectedImage)}
            alt="Selected"
            className="max-w-full max-h-64 mx-auto rounded-lg shadow-lg"
          />
          <Button
            variant="destructive"
            size="sm"
            className="absolute top-2 right-2"
            onClick={removeImage}
          >
            <X className="w-4 h-4" />
          </Button>
          <div className="mt-4 text-sm text-muted-foreground text-center">
            <p><strong>File:</strong> {selectedImage.name}</p>
            <p><strong>Size:</strong> {(selectedImage.size / 1024 / 1024).toFixed(2)} MB</p>
          </div>
        </div>
      ) : (
        <div
          className={`relative border-2 border-dashed rounded-lg p-8 text-center transition-all duration-300 ${
            dragActive 
              ? 'border-primary bg-primary/5 scale-105' 
              : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50'
          }`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
        >
          <div className="mx-auto w-16 h-16 mb-4 rounded-full bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
            <Image className="w-8 h-8 text-blue-600" />
          </div>
          <h3 className="text-lg font-semibold mb-2">Upload your image</h3>
          <p className="text-muted-foreground mb-4">
            Drag and drop your image here, or click to browse
          </p>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileInput}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          <Button variant="outline" className="pointer-events-none">
            <Upload className="w-4 h-4 mr-2" />
            Choose Image
          </Button>
          <p className="text-xs text-muted-foreground mt-2">
            Supports JPG, PNG, GIF, WebP
          </p>
        </div>
      )}
    </Card>
  );
};

export default ImageUploader;