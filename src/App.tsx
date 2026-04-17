/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Languages, Shield, Info, Sparkles, RefreshCcw } from 'lucide-react';
import Uploader from './components/OCR/Uploader';
import ResultView from './components/OCR/ResultView';
import { runOCR, OCRResult } from './lib/gemini';
import confetti from 'canvas-confetti';
import * as pdfjs from 'pdfjs-dist';

// Import worker via Vite ?url suffix to ensure it's bundled and served from the same origin 
// as the main application, satisfying CORS and CSP requirements in the iFrame.
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = pdfjsWorker;

export default function App() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<OCRResult | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const getPdfPreview = async (file: File): Promise<string> => {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjs.getDocument(arrayBuffer).promise;
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale: 1.5 });
    
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error("Could not create canvas context");
    
    canvas.height = viewport.height;
    canvas.width = viewport.width;
    
    await page.render({ canvasContext: context, viewport } as any).promise;
    return canvas.toDataURL('image/png');
  };

  const handleFileSelect = async (file: File) => {
    if (file.size > 15 * 1024 * 1024) {
      setError("File is too large. Please upload a file smaller than 15MB.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      // 1. Prepare Base64 and Preview
      let preview: string;
      if (file.type === 'application/pdf') {
        preview = await getPdfPreview(file);
      } else {
        preview = URL.createObjectURL(file);
      }
      setPreviewUrl(preview);

      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        reader.onload = () => {
          const base64 = reader.result as string;
          resolve(base64.split(',')[1]);
        };
        reader.onerror = reject;
      });
      reader.readAsDataURL(file);
      
      const base64 = await base64Promise;

      // 2. Call Gemini OCR
      const data = await runOCR(base64, file.type);
      
      setResult(data);
      confetti({
        particleCount: 150,
        spread: 100,
        origin: { y: 0.6 },
        colors: ['#3b82f6', '#10b981', '#f59e0b']
      });
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to process document. Please try again.");
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setResult(null);
    setPreviewUrl(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#fafafa] text-slate-900 font-sans selection:bg-blue-100">
      {/* Glossy Header */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-bottom border-slate-200 py-4 px-6 mb-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center text-white shadow-lg shadow-slate-200">
              <Languages className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">ScriptIQ</h1>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Intelligence Engine</p>
            </div>
          </div>
          
          <div className="hidden md:flex items-center gap-6">
            {/* Badges removed per request */}
          </div>

          {result && (
            <button 
              onClick={reset}
              className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-full text-xs font-bold transition-colors"
            >
              <RefreshCcw className="w-3 h-3" />
              Process New
            </button>
          )}
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 pb-24">
        {/* Intro */}
        <AnimatePresence mode="wait">
          {!result && !loading && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-2xl mx-auto text-center mb-12"
            >
              <h2 className="text-4xl font-extrabold tracking-tight text-slate-900 mb-4 sm:text-5xl">
                Translate any document <br /> in seconds.
              </h2>
              <p className="text-lg text-slate-500 leading-relaxed">
                Advanced multi-language OCR that extracts text from images and PDFs, 
                detects language, and provides instant English translations.
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Upload Container */}
        <div className={cn("max-w-4xl mx-auto transition-all duration-500", result ? "max-w-full" : "max-w-3xl")}>
          <AnimatePresence>
            {!result && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ height: 0, opacity: 0, marginBottom: 0 }}
              >
                <Uploader onFileSelect={handleFileSelect} isLoading={loading} />
              </motion.div>
            )}
          </AnimatePresence>

          {error && (
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="mt-6 p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3 text-rose-700 text-sm font-medium shadow-sm"
            >
              <div className="w-8 h-8 rounded-full bg-rose-100 flex items-center justify-center flex-shrink-0">
                <Info className="w-4 h-4" />
              </div>
              {error}
              <button 
                onClick={() => setError(null)}
                className="ml-auto text-rose-400 hover:text-rose-600 font-bold px-2"
              >
                Dismiss
              </button>
            </motion.div>
          )}

          {/* Result Area */}
          <AnimatePresence>
            {result && previewUrl && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: "spring", damping: 20 }}
              >
                <ResultView result={result} imageUrl={previewUrl} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Background Decor */}
      <div className="fixed inset-0 -z-10 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px] [mask-image:radial-gradient(ellipse_50%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-30 pointer-events-none" />
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
