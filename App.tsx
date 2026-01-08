
import React, { useState, useRef, useEffect } from 'react';
import { useThree } from './hooks/useThree';
import { FileUpload } from './components/FileUpload';
import { CloseIcon } from './components/IconComponents';

export default function App() {
  const [stlFile, setStlFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const arButtonContainerRef = useRef<HTMLDivElement>(null);
  
  useThree(canvasContainerRef, arButtonContainerRef, stlFile, setIsReady, setError);

  const handleFileSelect = (file: File) => {
    if (file && file.name.toLowerCase().endsWith('.stl')) {
      setStlFile(file);
      setError(null);
    } else {
      setError('Please upload a valid .stl file.');
      setStlFile(null);
    }
  };

  const clearFile = () => {
    setStlFile(null);
    setIsReady(false);
  };

  return (
    <div className="relative w-full h-full font-sans">
      <div ref={canvasContainerRef} className="absolute inset-0 z-0" />
      
      <div className="absolute inset-0 z-10 flex flex-col items-center justify-between p-4 md:p-6 pointer-events-none">
        {/* Header */}
        <header className="w-full max-w-4xl p-4 bg-black/50 rounded-xl pointer-events-auto">
          <h1 className="text-xl font-bold text-center md:text-2xl text-cyan-300">
            STL Augmented Reality Viewer
          </h1>
        </header>

        {/* Main Content & Instructions */}
        <main className="flex-grow flex flex-col justify-center items-center w-full max-w-md pointer-events-auto">
          {!stlFile && (
            <div className="w-full p-6 space-y-4 text-center bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-lg">
              <h2 className="text-lg font-semibold">Step 1: Upload your 3D Model</h2>
              <p className="text-sm text-gray-300">Select a file in .STL format to begin.</p>
              <FileUpload onFileSelect={handleFileSelect} disabled={!!stlFile} />
              {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
            </div>
          )}

          {stlFile && (
             <div className="w-full p-6 space-y-4 text-center bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-lg">
                <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-300">Loaded:</p>
                    <button onClick={clearFile} className="p-1 text-gray-400 rounded-full hover:bg-gray-700 hover:text-white transition-colors">
                        <CloseIcon className="w-5 h-5" />
                    </button>
                </div>
                <p className="font-mono text-cyan-300 break-all">{stlFile.name}</p>
                 <div className="pt-4 border-t border-gray-600">
                    <h2 className="text-lg font-semibold">Step 2: Start AR Session</h2>
                    <p className="mt-2 text-sm text-gray-300">Point your camera at a flat surface, then tap the button below to enter AR mode and place your model.</p>
                </div>
             </div>
          )}
        </main>

        {/* Footer with AR Button */}
        <footer className="w-full flex justify-center items-center pointer-events-auto">
          <div ref={arButtonContainerRef} className={stlFile && isReady ? 'opacity-100' : 'opacity-0 scale-50'}>
            {/* The Three.js ARButton will be injected here */}
          </div>
        </footer>
      </div>
    </div>
  );
}
