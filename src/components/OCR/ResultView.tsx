import React, { useState } from 'react';
import { OCRResult } from '../../lib/gemini';
import CanvasOverlay from './CanvasOverlay';
import BlockCard from './BlockCard';
import { Download, FileJson, FileType, CheckCircle2, Languages, Layers } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { motion } from 'motion/react';

interface ResultViewProps {
  result: OCRResult;
  imageUrl: string;
}

export default function ResultView({ result, imageUrl }: ResultViewProps) {
  const [activeBlockIndex, setActiveBlockIndex] = useState<number | null>(null);

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ocr-result.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.text('OCR Translation Report', 20, 20);
    
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Detected Languages: ${result.detectedLanguages.join(', ')}`, 20, 30);
    
    let y = 45;
    result.blocks.forEach((block, i) => {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      
      doc.setFontSize(11);
      doc.setTextColor(0);
      doc.setFont('helvetica', 'bold');
      doc.text(`${block.languageName} [${Math.round(block.confidence * 100)}%]`, 20, y);
      y += 6;
      
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100);
      doc.setFontSize(9);
      const originalLines = doc.splitTextToSize(`Original: ${block.text}`, 170);
      doc.text(originalLines, 20, y);
      y += originalLines.length * 5;
      
      doc.setTextColor(0);
      doc.setFontSize(10);
      const translationLines = doc.splitTextToSize(`Translation: ${block.translation}`, 170);
      doc.text(translationLines, 20, y);
      y += (translationLines.length * 5) + 10;
    });
    
    doc.save('ocr-report.pdf');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-12">
      {/* Sidebar Info */}
      <div className="lg:col-span-12 flex flex-wrap gap-4 mb-4">
        <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-full text-sm font-medium border border-blue-100">
          <Languages className="w-4 h-4" />
          {result.detectedLanguages.length} Languages Detected
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-full text-sm font-medium border border-emerald-100">
          <CheckCircle2 className="w-4 h-4" />
          {result.blocks.length} Text Blocks
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 text-slate-700 rounded-full text-sm font-medium border border-slate-100">
          <Layers className="w-4 h-4" />
          {result.totalPages} {result.totalPages === 1 ? 'Page' : 'Pages'} Document
        </div>
      </div>

      {/* Main Preview */}
      <div className="lg:col-span-7 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Document Preview</h2>
          <div className="text-[10px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded leading-none">{result.totalPages > 1 ? 'PAGE 1 OVERLAYS' : 'REAL-TIME POSITIONING'}</div>
        </div>
        <CanvasOverlay 
          imageUrl={imageUrl} 
          blocks={result.blocks.filter(b => !b.pageNumber || b.pageNumber === 1)} 
          activeBlockIndex={activeBlockIndex}
          onBlockHover={setActiveBlockIndex}
        />
        {result.totalPages > 1 && (
          <p className="text-[10px] text-slate-400 text-center uppercase tracking-widest font-bold">
            Note: Overlays are active for Page 1. See all pages in the translation list.
          </p>
        )}
      </div>

      {/* Data Column */}
      <div className="lg:col-span-5 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Translations</h2>
          <div className="flex gap-2">
            <button 
              onClick={exportJSON}
              className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 transition-colors"
              title="Download JSON"
            >
              <FileJson className="w-4 h-4" />
            </button>
            <button 
              onClick={exportPDF}
              className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 transition-colors"
              title="Download PDF Report"
            >
              <FileType className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="space-y-4 max-h-[800px] overflow-y-auto pr-2 custom-scrollbar">
          {result.blocks.map((block, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <BlockCard 
                block={block} 
                isActive={activeBlockIndex === index}
                onHover={(hover) => setActiveBlockIndex(hover ? index : null)}
              />
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
