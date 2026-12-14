import { useRef, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';

interface DraggableChipRowProps {
  children: ReactNode;
  className?: string;
}

export function DraggableChipRow({ children, className = '' }: DraggableChipRowProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isPointerDownRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);
  const hasDraggedRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;
    isPointerDownRef.current = true;
    hasDraggedRef.current = false;
    startXRef.current = e.pageX - el.offsetLeft;
    scrollLeftRef.current = el.scrollLeft;
  };

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!isPointerDownRef.current) return;
    const el = containerRef.current;
    if (!el) return;
    const x = e.pageX - el.offsetLeft;
    const delta = x - startXRef.current;
    if (Math.abs(delta) > 5) {
      hasDraggedRef.current = true;
      setIsDragging(true);
      e.preventDefault();
      el.scrollLeft = scrollLeftRef.current - delta;
    }
  };

  const stopDragging = () => {
    isPointerDownRef.current = false;
    setIsDragging(false);
  };

  const handleClickCapture = (e: MouseEvent<HTMLDivElement>) => {
    if (hasDraggedRef.current) {
      e.preventDefault();
      e.stopPropagation();
      hasDraggedRef.current = false;
    }
  };

  return (
    <div
      ref={containerRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={stopDragging}
      onMouseLeave={stopDragging}
      onClickCapture={handleClickCapture}
      className={`flex items-center flex-nowrap overflow-x-auto no-scrollbar touch-pan-x select-none pb-0.5 ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      } ${className}`}
    >
      {children}
    </div>
  );
}
