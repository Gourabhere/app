import React, { useState } from "react";
import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import ImageUploader from "./components/ImageUploader";
import ProcessingOptions from "./components/ProcessingOptions";
import PixelProcessor from "./components/PixelProcessor";
import { Toaster } from "./components/ui/toaster";
import { Palette, Zap, Database } from "lucide-react";

const Home = () => {
  const [selectedImage, setSelectedImage] = useState(null);
  const [outputFormat, setOutputFormat] = useState('csv');
  const [colorFormat, setColorFormat] = useState('both');
  const [processingSize, setProcessingSize] = useState('medium');
  const [estimatedTime, setEstimatedTime] = useState(null);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-lg">
              <Palette className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-800">
                Pixel Color Extractor
              </h1>
              <p className="text-sm text-slate-600">
                Extract pixel-by-pixel color data from any image
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 mb-4 px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
            <Zap className="w-4 h-4" />
            AI-Ready Image Analysis
          </div>
          <h2 className="text-4xl font-bold text-slate-800 mb-4">
            Transform Images into Pixel Data
          </h2>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Upload any image and extract comprehensive pixel-by-pixel color information. 
            Perfect for AI image generation, analysis, and visualization projects.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <div className="bg-white rounded-xl p-6 shadow-lg border border-slate-200 hover:shadow-xl transition-all duration-300">
            <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-emerald-500 rounded-lg flex items-center justify-center mb-4">
              <Database className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-xl font-semibold text-slate-800 mb-2">Multiple Formats</h3>
            <p className="text-slate-600">Export data in CSV, JSON, or TXT formats for seamless integration with your tools.</p>
          </div>
          
          <div className="bg-white rounded-xl p-6 shadow-lg border border-slate-200 hover:shadow-xl transition-all duration-300">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-violet-500 rounded-lg flex items-center justify-center mb-4">
              <Palette className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-xl font-semibold text-slate-800 mb-2">Color Precision</h3>
            <p className="text-slate-600">Get exact RGB values and hex codes for every single pixel in your image.</p>
          </div>
          
          <div className="bg-white rounded-xl p-6 shadow-lg border border-slate-200 hover:shadow-xl transition-all duration-300">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-red-500 rounded-lg flex items-center justify-center mb-4">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-xl font-semibold text-slate-800 mb-2">Smart Processing</h3>
            <p className="text-slate-600">Choose processing quality and get real-time estimates for processing time.</p>
          </div>
        </div>

        {/* Application Interface */}
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left Column */}
          <div className="space-y-6">
            <ImageUploader 
              onImageSelect={setSelectedImage}
              selectedImage={selectedImage}
            />
            
            <ProcessingOptions
              outputFormat={outputFormat}
              setOutputFormat={setOutputFormat}
              colorFormat={colorFormat}
              setColorFormat={setColorFormat}
              processingSize={processingSize}
              setProcessingSize={setProcessingSize}
              imageFile={selectedImage}
              estimatedTime={estimatedTime}
              setEstimatedTime={setEstimatedTime}
            />
          </div>

          {/* Right Column */}
          <div>
            <PixelProcessor
              imageFile={selectedImage}
              outputFormat={outputFormat}
              colorFormat={colorFormat}
              processingSize={processingSize}
              estimatedTime={estimatedTime}
            />
          </div>
        </div>

        {/* Information Section */}
        <div className="mt-16 bg-white rounded-xl p-8 shadow-lg border border-slate-200">
          <h3 className="text-2xl font-bold text-slate-800 mb-4">How It Works</h3>
          <div className="grid md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center mx-auto mb-3 text-sm font-bold">1</div>
              <h4 className="font-semibold text-slate-800 mb-2">Upload Image</h4>
              <p className="text-sm text-slate-600">Choose any JPG, PNG, GIF, or WebP image file</p>
            </div>
            <div className="text-center">
              <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center mx-auto mb-3 text-sm font-bold">2</div>
              <h4 className="font-semibold text-slate-800 mb-2">Configure Options</h4>
              <p className="text-sm text-slate-600">Select output format, color format, and processing quality</p>
            </div>
            <div className="text-center">
              <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center mx-auto mb-3 text-sm font-bold">3</div>
              <h4 className="font-semibold text-slate-800 mb-2">Process Data</h4>
              <p className="text-sm text-slate-600">Our engine analyzes every pixel left-to-right, top-to-bottom</p>
            </div>
            <div className="text-center">
              <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center mx-auto mb-3 text-sm font-bold">4</div>
              <h4 className="font-semibold text-slate-800 mb-2">Download Results</h4>
              <p className="text-sm text-slate-600">Get your pixel data file ready for AI training or analysis</p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-slate-800 text-slate-300 py-8 mt-16">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <p className="text-sm">
            Built for AI researchers, developers, and digital artists who need precise pixel data.
          </p>
        </div>
      </footer>

      <Toaster />
    </div>
  );
};

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;