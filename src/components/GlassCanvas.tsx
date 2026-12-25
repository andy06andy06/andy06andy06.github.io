'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { createLiquidGlass, type LiquidGlass } from '@/lib/liquidGlass';

interface GlassCanvasProps {
    rootRef: RefObject<HTMLElement>;
    // Called with the running renderer, or null when there is none to show
    onChange: (glass: LiquidGlass | null) => void;
}

export default function GlassCanvas({ rootRef, onChange }: GlassCanvasProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (!rootRef.current || !canvasRef.current) return;
        const glass = createLiquidGlass(rootRef.current, canvasRef.current, () => onChange(null));
        onChange(glass);
        return () => {
            glass?.destroy();
            onChange(null);
        };
    }, [rootRef, onChange]);

    return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 w-full h-full pointer-events-none" />;
}
