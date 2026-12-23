'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { createLiquidMetal, type LiquidMetal } from '@/lib/liquidMetal';

interface MetalCanvasProps {
    rootRef: RefObject<HTMLElement>;
    // Called with the running renderer, or null when there is none to show
    onChange: (metal: LiquidMetal | null) => void;
}

export default function MetalCanvas({ rootRef, onChange }: MetalCanvasProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (!rootRef.current || !canvasRef.current) return;
        const metal = createLiquidMetal(rootRef.current, canvasRef.current, () => onChange(null));
        onChange(metal);
        return () => {
            metal?.destroy();
            onChange(null);
        };
    }, [rootRef, onChange]);

    return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 w-full h-full pointer-events-none" />;
}
