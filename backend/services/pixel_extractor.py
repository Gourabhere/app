import asyncio
import json
import csv
import io
from PIL import Image
from typing import List, Tuple, Dict, Any
import logging

logger = logging.getLogger(__name__)

class PixelExtractor:
    def __init__(self):
        self.processing_jobs = {}

    def get_image_info(self, image_path: str) -> Dict[str, Any]:
        """Get basic image information."""
        try:
            with Image.open(image_path) as img:
                return {
                    "width": img.width,
                    "height": img.height,
                    "pixels": img.width * img.height,
                    "file_size": len(open(image_path, 'rb').read()),
                    "format": img.format or "UNKNOWN"
                }
        except Exception as e:
            logger.error(f"Error reading image info: {e}")
            raise

    def calculate_processing_size(self, original_width: int, original_height: int, size_option: str) -> Tuple[int, int]:
        """Calculate the target dimensions based on processing size option."""
        if size_option == "original":
            return original_width, original_height
        
        size_limits = {
            "small": 250,
            "medium": 500,
            "large": 1000
        }
        
        max_dimension = size_limits.get(size_option, 500)
        
        # Calculate scaling to fit within max dimension while maintaining aspect ratio
        if original_width <= max_dimension and original_height <= max_dimension:
            return original_width, original_height
        
        scale = min(max_dimension / original_width, max_dimension / original_height)
        new_width = int(original_width * scale)
        new_height = int(original_height * scale)
        
        return new_width, new_height

    def estimate_processing_time(self, pixel_count: int) -> int:
        """Estimate processing time based on pixel count."""
        # Estimate: ~50,000 pixels per second for processing
        base_time = max(1, pixel_count // 50000)
        return min(base_time, 300)  # Cap at 5 minutes

    async def extract_pixels(self, image_path: str, target_width: int, target_height: int, 
                           color_format: str, progress_callback=None) -> List[Dict[str, Any]]:
        """Extract pixel data from image."""
        pixels = []
        
        try:
            with Image.open(image_path) as img:
                # Convert to RGB if necessary
                if img.mode != 'RGB':
                    img = img.convert('RGB')
                
                # Resize if needed
                if img.width != target_width or img.height != target_height:
                    img = img.resize((target_width, target_height), Image.Resampling.LANCZOS)
                
                total_pixels = target_width * target_height
                processed = 0
                
                # Process pixels left to right, top to bottom
                for y in range(target_height):
                    for x in range(target_width):
                        r, g, b = img.getpixel((x, y))
                        hex_color = f"#{r:02x}{g:02x}{b:02x}"
                        
                        pixel_data = {"x": x, "y": y}
                        
                        if color_format in ["rgb", "both"]:
                            pixel_data.update({"r": r, "g": g, "b": b})
                        
                        if color_format in ["hex", "both"]:
                            pixel_data["hex"] = hex_color
                        
                        pixels.append(pixel_data)
                        processed += 1
                        
                        # Update progress every 1000 pixels to avoid too many callbacks
                        if processed % 1000 == 0 and progress_callback:
                            progress = int((processed / total_pixels) * 100)
                            await progress_callback(progress)
                        
                        # Allow other tasks to run
                        if processed % 10000 == 0:
                            await asyncio.sleep(0.01)
                
                # Final progress update
                if progress_callback:
                    await progress_callback(100)
                
        except Exception as e:
            logger.error(f"Error extracting pixels: {e}")
            raise
            
        return pixels

    def format_output(self, pixels: List[Dict[str, Any]], output_format: str, color_format: str) -> str:
        """Format pixel data according to specified output format."""
        
        if output_format == "csv":
            return self._format_as_csv(pixels, color_format)
        elif output_format == "json":
            return self._format_as_json(pixels, color_format)
        elif output_format == "txt":
            return self._format_as_txt(pixels, color_format)
        else:
            raise ValueError(f"Unsupported output format: {output_format}")

    def _format_as_csv(self, pixels: List[Dict[str, Any]], color_format: str) -> str:
        """Format pixels as CSV."""
        output = io.StringIO()
        
        # Determine CSV headers
        if color_format == "rgb":
            fieldnames = ["x", "y", "red", "green", "blue"]
        elif color_format == "hex":
            fieldnames = ["x", "y", "hex"]
        else:  # both
            fieldnames = ["x", "y", "red", "green", "blue", "hex"]
        
        writer = csv.DictWriter(output, fieldnames=fieldnames)
        writer.writeheader()
        
        for pixel in pixels:
            row = {"x": pixel["x"], "y": pixel["y"]}
            
            if color_format in ["rgb", "both"]:
                row.update({
                    "red": pixel.get("r", ""),
                    "green": pixel.get("g", ""),
                    "blue": pixel.get("b", "")
                })
            
            if color_format in ["hex", "both"]:
                row["hex"] = pixel.get("hex", "")
            
            writer.writerow(row)
        
        return output.getvalue()

    def _format_as_json(self, pixels: List[Dict[str, Any]], color_format: str) -> str:
        """Format pixels as JSON."""
        return json.dumps({
            "metadata": {
                "format": color_format,
                "pixel_count": len(pixels),
                "generated_at": "2025-01-22T00:00:00.000Z",
                "description": "Pixel color data extracted from image"
            },
            "pixels": pixels
        }, indent=2)

    def _format_as_txt(self, pixels: List[Dict[str, Any]], color_format: str) -> str:
        """Format pixels as plain text."""
        lines = []
        
        for pixel in pixels:
            x, y = pixel["x"], pixel["y"]
            
            if color_format == "rgb":
                r, g, b = pixel.get("r", 0), pixel.get("g", 0), pixel.get("b", 0)
                lines.append(f"Pixel ({x}, {y}): RGB({r}, {g}, {b})")
            elif color_format == "hex":
                hex_color = pixel.get("hex", "#000000")
                lines.append(f"Pixel ({x}, {y}): {hex_color}")
            else:  # both
                r, g, b = pixel.get("r", 0), pixel.get("g", 0), pixel.get("b", 0)
                hex_color = pixel.get("hex", "#000000")
                lines.append(f"Pixel ({x}, {y}): RGB({r}, {g}, {b}) | {hex_color}")
        
        return "\n".join(lines)

# Global instance
pixel_extractor = PixelExtractor()