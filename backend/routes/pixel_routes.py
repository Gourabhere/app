import os
import asyncio
import aiofiles
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, BackgroundTasks
from fastapi.responses import FileResponse
from pathlib import Path
from datetime import datetime
import logging
import uuid

from models.pixel_models import (
    ProcessingJob, ProcessingResponse, StatusResponse, 
    ImageInfo, ProcessingSettings
)
from services.pixel_extractor import pixel_extractor

logger = logging.getLogger(__name__)

router = APIRouter()

# In-memory storage for processing jobs (in production, use Redis or database)
processing_jobs = {}

async def update_progress(job_id: str, progress: int):
    """Update job progress."""
    if job_id in processing_jobs:
        processing_jobs[job_id].progress = progress
        if progress >= 100:
            processing_jobs[job_id].status = "completed"
            processing_jobs[job_id].completed_at = datetime.utcnow()

async def process_image_task(job_id: str):
    """Background task to process image."""
    try:
        job = processing_jobs[job_id]
        job.status = "processing"
        
        # Get processing parameters
        settings = job.settings
        image_path = job.file_paths["image"]
        
        # Calculate target dimensions
        original_width = job.image_info.width
        original_height = job.image_info.height
        target_width, target_height = pixel_extractor.calculate_processing_size(
            original_width, original_height, settings.processing_size
        )
        
        logger.info(f"Processing image {job_id}: {original_width}x{original_height} -> {target_width}x{target_height}")
        
        # Extract pixels with progress callback
        progress_callback = lambda p: update_progress(job_id, p)
        pixels = await pixel_extractor.extract_pixels(
            image_path, target_width, target_height, 
            settings.color_format, progress_callback
        )
        
        # Format output
        formatted_data = pixel_extractor.format_output(
            pixels, settings.output_format, settings.color_format
        )
        
        # Save output file
        output_filename = f"pixels_{job_id}.{settings.output_format}"
        output_path = f"/app/backend/outputs/{output_filename}"
        
        async with aiofiles.open(output_path, 'w') as f:
            await f.write(formatted_data)
        
        job.file_paths["output"] = output_path
        job.status = "completed"
        job.progress = 100
        job.completed_at = datetime.utcnow()
        
        logger.info(f"Image processing completed for job {job_id}")
        
    except Exception as e:
        logger.error(f"Error processing image {job_id}: {e}")
        job.status = "error"
        job.error_message = str(e)

@router.post("/upload-image", response_model=ProcessingResponse)
async def upload_image(
    background_tasks: BackgroundTasks,
    image: UploadFile = File(...),
    output_format: str = Form(...),
    color_format: str = Form(...),
    processing_size: str = Form(...)
):
    """Upload and queue image for pixel extraction."""
    
    # Validate file type
    if not image.content_type or not image.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    # Validate parameters
    valid_output_formats = ["csv", "json", "txt"]
    valid_color_formats = ["rgb", "hex", "both"]
    valid_processing_sizes = ["small", "medium", "large", "original"]
    
    if output_format not in valid_output_formats:
        raise HTTPException(status_code=400, detail=f"Invalid output format. Must be one of: {valid_output_formats}")
    
    if color_format not in valid_color_formats:
        raise HTTPException(status_code=400, detail=f"Invalid color format. Must be one of: {valid_color_formats}")
    
    if processing_size not in valid_processing_sizes:
        raise HTTPException(status_code=400, detail=f"Invalid processing size. Must be one of: {valid_processing_sizes}")
    
    try:
        # Generate unique job ID
        job_id = str(uuid.uuid4())
        
        # Save uploaded file
        upload_filename = f"image_{job_id}_{image.filename}"
        upload_path = f"/app/backend/uploads/{upload_filename}"
        
        async with aiofiles.open(upload_path, 'wb') as f:
            content = await image.read()
            await f.write(content)
        
        # Get image information
        image_info_dict = pixel_extractor.get_image_info(upload_path)
        image_info = ImageInfo(**image_info_dict)
        
        # Calculate processing dimensions and estimated time
        target_width, target_height = pixel_extractor.calculate_processing_size(
            image_info.width, image_info.height, processing_size
        )
        target_pixels = target_width * target_height
        estimated_time = pixel_extractor.estimate_processing_time(target_pixels)
        
        # Create processing job
        settings = ProcessingSettings(
            output_format=output_format,
            color_format=color_format,
            processing_size=processing_size
        )
        
        job = ProcessingJob(
            id=job_id,
            settings=settings,
            image_info=image_info,
            estimated_time=estimated_time,
            file_paths={"image": upload_path, "output": None}
        )
        
        # Store job
        processing_jobs[job_id] = job
        
        # Start background processing
        background_tasks.add_task(process_image_task, job_id)
        
        logger.info(f"Created processing job {job_id} for image {image.filename}")
        
        return ProcessingResponse(
            success=True,
            process_id=job_id,
            estimated_time=estimated_time,
            image_info=image_info
        )
        
    except Exception as e:
        logger.error(f"Error uploading image: {e}")
        raise HTTPException(status_code=500, detail=f"Error processing upload: {str(e)}")

@router.get("/process-status/{process_id}", response_model=StatusResponse)
async def get_process_status(process_id: str):
    """Get processing status for a job."""
    
    if process_id not in processing_jobs:
        raise HTTPException(status_code=404, detail="Processing job not found")
    
    job = processing_jobs[process_id]
    
    message = ""
    if job.status == "pending":
        message = "Job queued for processing..."
    elif job.status == "processing":
        message = f"Processing pixels... {job.progress}% complete"
    elif job.status == "completed":
        message = "Processing completed successfully!"
    elif job.status == "error":
        message = f"Processing failed: {job.error_message}"
    
    return StatusResponse(
        status=job.status,
        progress=job.progress,
        message=message,
        completed=job.status in ["completed", "error"]
    )

@router.get("/download/{process_id}")
async def download_result(process_id: str):
    """Download processed pixel data."""
    
    if process_id not in processing_jobs:
        raise HTTPException(status_code=404, detail="Processing job not found")
    
    job = processing_jobs[process_id]
    
    if job.status != "completed":
        raise HTTPException(status_code=400, detail="Processing not completed yet")
    
    if not job.file_paths["output"] or not os.path.exists(job.file_paths["output"]):
        raise HTTPException(status_code=404, detail="Result file not found")
    
    # Determine content type
    content_types = {
        "csv": "text/csv",
        "json": "application/json",
        "txt": "text/plain"
    }
    content_type = content_types.get(job.settings.output_format, "application/octet-stream")
    
    # Generate filename
    filename = f"pixel_data_{process_id}.{job.settings.output_format}"
    
    return FileResponse(
        path=job.file_paths["output"],
        filename=filename,
        media_type=content_type
    )