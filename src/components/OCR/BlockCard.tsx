import React from 'react';
import { OCRBlock } from '../../lib/gemini';
import { cn } from '../../lib/utils';
import { Languages, ShieldCheck, ArrowRight } from 'lucide-react';

interface BlockCardProps {
  block: OCRBlock;
  isActive: boolean;
  onHover: (hover: boolean) => void;
}

export default function BlockCard({ block, isActive, onHover }: BlockCardProps) {
  const confidenceColor = block.confidence > 0.9 ? 'text-emerald-600' : block.confidence > 0.7 ? 'text-amber-600' : 'text-rose-600';

  return (
    <div
      className={cn(
        "p-4 rounded-xl border transition-all duration-200 cursor-default",
        isActive 
          ? "border-blue-500 bg-blue-50/50 shadow-md translate-x-1" 
          : "border-slate-100 bg-white hover:bg-slate-50 hover:border-slate-200"
      )}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center">
            <Languages className="w-3.5 h-3.5 text-slate-500" />
          </div>
          <span className="text-xs font-bold text-slate-700 uppercase tracking-tight">
            {block.languageName} {block.pageNumber && `• PAGE ${block.pageNumber}`}
          </span>
        </div>
        <div className={cn("flex items-center gap-1 text-[10px] font-bold uppercase", confidenceColor)}>
          <ShieldCheck className="w-3 h-3" />
          {Math.round(block.confidence * 100)}% Confidence
        </div>
      </div>

      <div className="space-y-3">
        <div className="text-sm text-slate-500 leading-relaxed italic">
          "{block.text}"
        </div>
        
        <div className="flex items-start gap-2 pt-2 border-t border-slate-100">
          <ArrowRight className="w-3.5 h-3.5 text-blue-500 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-slate-900 leading-relaxed font-medium">
            {block.translation}
          </div>
        </div>
      </div>
    </div>
  );
}
