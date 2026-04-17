import React, { useRef, useState } from 'react';
import { Upload, FileText, Image as ImageIcon, X, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../../lib/utils';

interface UploaderProps {
  onFileSelect: (file: File) => void;
  isLoading: boolean;
}

export default function Uploader({ onFileSelect, isLoading }: UploaderProps) {
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      onFileSelect(e.target.files[0]);
    }
  };

  return (
    <div className="w-full">
      <div
        className={cn(
          "relative border-2 border-dashed rounded-2xl p-12 transition-all duration-200 flex flex-col items-center justify-center gap-4 group",
          dragActive 
            ? "border-blue-500 bg-blue-50/50" 
            : "border-slate-200 hover:border-slate-300 bg-white shadow-sm",
          isLoading && "opacity-60 cursor-not-allowed"
        )}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept="image/*,application/pdf"
          onChange={handleChange}
          disabled={isLoading}
        />

        <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center text-blue-500 group-hover:scale-110 transition-transform">
          {isLoading ? (
            <Loader2 className="w-8 h-8 animate-spin" />
          ) : (
            <Upload className="w-8 h-8" />
          )}
        </div>

        <div className="text-center">
          <p className="text-lg font-medium text-slate-800">
            {isLoading ? "Processing Document..." : "Upload Document"}
          </p>
          <p className="text-sm text-slate-500 mt-1">
            Drag and drop images (PNG, JPG, WEBP) or PDFs
          </p>
        </div>

        {!isLoading && (
          <button
            onClick={() => inputRef.current?.click()}
            className="mt-2 px-6 py-2 bg-slate-900 text-white rounded-full text-sm font-medium hover:bg-slate-800 active:scale-95 transition-all"
          >
            Browse Files
          </button>
        )}

        <div className="absolute bottom-4 flex gap-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
          <span className="flex items-center gap-1"><ImageIcon className="w-3 h-3" /> Image Support</span>
          <span className="flex items-center gap-1"><FileText className="w-3 h-3" /> PDF Support</span>
        </div>
      </div>
    </div>
  );
}
