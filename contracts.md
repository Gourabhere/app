# Pixel Color Extractor - Frontend/Backend Integration Contracts

## API Contracts

### 1. POST /api/upload-image
**Purpose**: Upload and process image to extract pixel color data

**Request**:
```javascript
FormData {
  image: File,
  outputFormat: 'csv' | 'json' | 'txt',
  colorFormat: 'rgb' | 'hex' | 'both',
  processingSize: 'small' | 'medium' | 'large' | 'original'
}
```

**Response**:
```javascript
{
  success: true,
  processId: string,
  estimatedTime: number, // seconds
  imageInfo: {
    width: number,
    height: number,
    pixels: number
  }
}
```

### 2. GET /api/process-status/{processId}
**Purpose**: Check processing status

**Response**:
```javascript
{
  status: 'processing' | 'completed' | 'error',
  progress: number, // 0-100
  message: string
}
```

### 3. GET /api/download/{processId}
**Purpose**: Download processed pixel data

**Response**: File stream with appropriate content-type

## Current Mock Data to Replace

### In PixelProcessor.jsx:
- `generateMockPixelData()` function - Replace with actual API calls
- `processImage()` function - Replace with real processing workflow
- Progress simulation - Replace with real-time status checking

### In ProcessingOptions.jsx:
- Time estimation logic - Backend will provide accurate estimates
- Image dimension reading - Backend will handle actual image processing

### In ImageUploader.jsx:
- File validation - Backend will perform comprehensive validation

## Backend Implementation Plan

### 1. Dependencies to Install
- `Pillow` (PIL) for image processing
- `python-multipart` for file uploads (already installed)
- `aiofiles` for async file operations

### 2. Models
```python
class ProcessingJob(BaseModel):
    id: str
    status: str  # 'processing', 'completed', 'error'
    progress: int
    created_at: datetime
    completed_at: Optional[datetime]
    file_path: str
    output_format: str
    color_format: str
    processing_size: str
    result_path: Optional[str]
    
class ImageInfo(BaseModel):
    width: int
    height: int
    pixels: int
    file_size: int
    format: str
```

### 3. Core Processing Logic
- Extract pixel data left-to-right, top-to-bottom
- Support RGB and Hex color formats
- Implement size scaling for different processing options
- Generate output in CSV, JSON, TXT formats
- Async processing with progress tracking

### 4. File Storage
- Create `/app/backend/uploads/` directory for temporary images
- Create `/app/backend/outputs/` directory for processed data
- Implement file cleanup after download

### 5. Frontend Integration Changes
- Replace mock functions in PixelProcessor.jsx with actual API calls
- Update ProcessingOptions.jsx to use backend estimates
- Add error handling and loading states
- Implement real-time progress updates using polling

## Database Schema

### Collections:
```javascript
// processing_jobs collection
{
  _id: ObjectId,
  job_id: string,
  status: string,
  progress: number,
  created_at: Date,
  completed_at: Date | null,
  image_info: {
    width: number,
    height: number,
    pixels: number,
    format: string,
    size: number
  },
  settings: {
    output_format: string,
    color_format: string,
    processing_size: string
  },
  file_paths: {
    image: string,
    output: string | null
  },
  error_message: string | null
}
```

## Integration Workflow

1. **Frontend uploads image** → Backend validates and stores file
2. **Backend processes pixels** → Async job with progress updates
3. **Frontend polls progress** → Real-time status updates
4. **Processing completes** → File ready for download
5. **Frontend downloads result** → Clean file from server

This contract ensures seamless integration between the existing frontend mock functionality and the upcoming backend implementation.