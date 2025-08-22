from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List, Dict, Any
import uuid

class ImageInfo(BaseModel):
    width: int
    height: int
    pixels: int
    file_size: int
    format: str

class ProcessingSettings(BaseModel):
    output_format: str  # 'csv', 'json', 'txt'
    color_format: str   # 'rgb', 'hex', 'both'
    processing_size: str  # 'small', 'medium', 'large', 'original'

class ProcessingJob(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    status: str = "pending"  # 'pending', 'processing', 'completed', 'error'
    progress: int = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)
    completed_at: Optional[datetime] = None
    image_info: Optional[ImageInfo] = None
    settings: ProcessingSettings
    file_paths: Dict[str, Optional[str]] = {"image": None, "output": None}
    error_message: Optional[str] = None
    estimated_time: Optional[int] = None

class ProcessingJobCreate(BaseModel):
    output_format: str
    color_format: str
    processing_size: str

class ProcessingResponse(BaseModel):
    success: bool
    process_id: str
    estimated_time: int
    image_info: ImageInfo

class StatusResponse(BaseModel):
    status: str
    progress: int
    message: str
    completed: Optional[bool] = None

class PixelData(BaseModel):
    x: int
    y: int
    r: Optional[int] = None
    g: Optional[int] = None
    b: Optional[int] = None
    hex: Optional[str] = None