import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

class PixelApiService {
  
  async uploadImage(imageFile, settings) {
    const formData = new FormData();
    formData.append('image', imageFile);
    formData.append('output_format', settings.outputFormat);
    formData.append('color_format', settings.colorFormat);
    formData.append('processing_size', settings.processingSize);

    try {
      const response = await axios.post(`${API}/upload-image`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Upload error:', error);
      throw new Error(error.response?.data?.detail || 'Upload failed');
    }
  }

  async getProcessStatus(processId) {
    try {
      const response = await axios.get(`${API}/process-status/${processId}`);
      return response.data;
    } catch (error) {
      console.error('Status check error:', error);
      throw new Error(error.response?.data?.detail || 'Status check failed');
    }
  }

  async downloadResult(processId) {
    try {
      const response = await axios.get(`${API}/download/${processId}`, {
        responseType: 'blob',
      });
      return response;
    } catch (error) {
      console.error('Download error:', error);
      throw new Error(error.response?.data?.detail || 'Download failed');
    }
  }
}

export const pixelApi = new PixelApiService();
export default pixelApi;