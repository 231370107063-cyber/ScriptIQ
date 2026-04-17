import React, { useEffect, useRef, useState } from 'react';
import { OCRBlock } from '../../lib/gemini';

interface CanvasOverlayProps {
  imageUrl: string;
  blocks: OCRBlock[];
  activeBlockIndex: number | null;
  onBlockHover: (index: number | null) => void;
}

export default function CanvasOverlay({ imageUrl, blocks, activeBlockIndex, onBlockHover }: CanvasOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const draw = () => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !img.complete) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = img.clientWidth;
    canvas.height = img.clientHeight;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    blocks.forEach((block, index) => {
      const isActive = activeBlockIndex === index;
      
      // Map 0-1000 normalized to pixel coordinates
      const x = (block.boundingBox.xmin / 1000) * canvas.width;
      const y = (block.boundingBox.ymin / 1000) * canvas.height;
      const width = ((block.boundingBox.xmax - block.boundingBox.xmin) / 1000) * canvas.width;
      const height = ((block.boundingBox.ymax - block.boundingBox.ymin) / 1000) * canvas.height;

      // Color mapping based on language roughly (or just consistent theme)
      const color = isActive ? '#3b82f6' : 'rgba(59, 130, 246, 0.4)';
      
      ctx.strokeStyle = color;
      ctx.lineWidth = isActive ? 3 : 1.5;
      ctx.setLineDash(isActive ? [] : [5, 3]);
      ctx.strokeRect(x, y, width, height);

      if (isActive) {
        ctx.fillStyle = 'rgba(59, 130, 246, 0.1)';
        ctx.fillRect(x, y, width, height);
        
        ctx.fillStyle = '#3b82f6';
        ctx.font = 'bold 10px Inter, sans-serif';
        const label = `${block.languageName} (${Math.round(block.confidence * 100)}%)`;
        const labelWidth = ctx.measureText(label).width;
        ctx.fillRect(x, y - 18, labelWidth + 10, 18);
        ctx.fillStyle = 'white';
        ctx.fillText(label, x + 5, y - 5);
      }
    });
  };

  useEffect(() => {
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [blocks, activeBlockIndex, imageUrl]);

  return (
    <div ref={containerRef} className="relative w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
      <img
        ref={imgRef}
        src={imageUrl}
        alt="Raw Document"
        className="w-full h-auto block"
        onLoad={draw}
      />
      <canvas
        ref={canvasRef}
        className="absolute top-0 left-0 w-full h-full cursor-crosshair"
        onMouseMove={(e) => {
          const rect = canvasRef.current?.getBoundingClientRect();
          if (!rect) return;
          const x = ((e.clientX - rect.left) / rect.width) * 1000;
          const y = ((e.clientY - rect.top) / rect.height) * 1000;

          const hoveredIndex = blocks.findIndex(b => 
            x >= b.boundingBox.xmin && x <= b.boundingBox.xmax &&
            y >= b.boundingBox.ymin && y <= b.boundingBox.ymax
          );
          onBlockHover(hoveredIndex === -1 ? null : hoveredIndex);
        }}
        onMouseLeave={() => onBlockHover(null)}
      />
    </div>
  );
}
