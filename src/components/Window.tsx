'use client';

import React, { useRef } from 'react';
import { motion, useDragControls } from 'framer-motion';
import { X, Minus } from 'lucide-react';

interface WindowProps {
    id: string;
    title: string;
    children: React.ReactNode;
    isOpen: boolean;
    isActive: boolean;
    isMinimized: boolean;
    zIndex: number;
    onClose: (id: string) => void;
    onMinimize: (id: string) => void;
    onBringToFront: (id: string) => void;
    className?: string;
    defaultPosition?: { x: number; y: number };
}

export default function Window({
    id,
    title,
    children,
    isOpen,
    isActive,
    isMinimized,
    zIndex,
    onClose,
    onMinimize,
    onBringToFront,
    className,
    defaultPosition = { x: 50, y: 50 }
}: WindowProps) {
    const windowRef = useRef<HTMLDivElement>(null);
    const [position, setPosition] = React.useState(defaultPosition);
    const [customSize, setCustomSize] = React.useState<{ width: number; height: number } | null>(null);
    const dragControls = useDragControls();

    const handleResizeStart = (e: React.PointerEvent, direction: 'e' | 's' | 'se') => {
        e.stopPropagation();
        e.preventDefault();

        const startX = e.clientX;
        const startY = e.clientY;
        const rect = windowRef.current?.getBoundingClientRect();
        if (!rect) return;
        
        const startWidth = rect.width;
        const startHeight = rect.height;

        const onPointerMove = (moveEvent: PointerEvent) => {
            let newWidth = startWidth;
            let newHeight = startHeight;

            if (direction === 'e' || direction === 'se') {
                newWidth = startWidth + (moveEvent.clientX - startX);
            }
            if (direction === 's' || direction === 'se') {
                newHeight = startHeight + (moveEvent.clientY - startY);
            }

            setCustomSize({
                width: Math.max(300, newWidth),
                height: Math.max(200, newHeight)
            });
        };

        const onPointerUp = () => {
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);
        };

        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp);
    };

    // Depend on the primitives so a new defaultPosition object each render doesn't re-run this
    const { x: defaultX, y: defaultY } = defaultPosition;
    React.useEffect(() => {
        if (!isOpen) return;
        const place = () => {
            const el = windowRef.current;
            if (!el) return;
            const isMobile = window.innerWidth < 768;
            const roomX = window.innerWidth - el.offsetWidth - 16;
            const roomY = window.innerHeight - el.offsetHeight - 80; // taskbar plus margin
            setPosition(isMobile
                ? { x: 12, y: 12 }
                : { x: Math.max(16, Math.min(defaultX, roomX)), y: Math.max(16, Math.min(defaultY, roomY)) });
        };
        place();
        window.addEventListener('resize', place);
        return () => window.removeEventListener('resize', place);
    }, [isOpen, defaultX, defaultY]);

    // Move keyboard focus into a window when it opens or is restored
    React.useEffect(() => {
        if (isOpen && !isMinimized) windowRef.current?.focus({ preventScroll: true });
    }, [isOpen, isMinimized]);

    if (!isOpen) return null;

    // Always leave part of the title bar on screen, above the taskbar
    const width = windowRef.current?.offsetWidth ?? 0;
    const dragBounds = {
        top: -position.y,
        bottom: window.innerHeight - 120 - position.y,
        left: 120 - width - position.x,
        right: window.innerWidth - 120 - position.x,
    };

    return (
        <motion.section
            ref={windowRef}
            data-window={id}
            tabIndex={-1}
            aria-label={title}
            drag
            dragControls={dragControls}
            dragListener={false}
            dragMomentum={false}
            dragConstraints={dragBounds}
            dragElastic={0}
            // The liquid metal pours into the frame first, then the content fades in over it
            initial={{ opacity: 0 }}
            animate={{ opacity: isMinimized ? 0 : 1 }}
            transition={isMinimized ? { duration: 0 } : { duration: 0.34, delay: 0.1 }}
            onPointerDown={() => {
                if (!isActive) onBringToFront(id);
            }}
            className={`absolute flex-col bg-panel rounded-[18px] overflow-hidden outline-none shadow-[0_0_0_1px_var(--color-edge),0_30px_80px_rgba(0,0,0,0.6)] w-[calc(100vw-24px)] h-[calc(100dvh-88px)] md:max-w-[calc(100vw-32px)] md:max-h-[calc(100dvh-96px)] ${isMinimized ? 'hidden' : 'flex'} ${className ?? ''}`}
            style={{
                left: position.x,
                top: position.y,
                zIndex,
                minWidth: 'min(300px, 90vw)',
                minHeight: 'min(200px, 50vh)',
                ...(customSize && { width: customSize.width, height: customSize.height }),
            }}
        >
            {/* Title Bar */}
            <div
                className="flex items-center justify-between h-[52px] shrink-0 pl-[22px] pr-1.5 bg-raised cursor-grab active:cursor-grabbing select-none"
                style={{ touchAction: 'none' }}
                onPointerDown={(e) => dragControls.start(e)}
            >
                <span className="text-[15px] font-semibold text-[#e3e6e8]">{title}</span>

                <div className="flex gap-0.5" onPointerDown={(e) => e.stopPropagation()}>
                    <button
                        type="button"
                        aria-label={`Minimize ${title}`}
                        className="size-11 flex items-center justify-center rounded-xl text-[#c6cbd0] hover:bg-line hover:text-white transition-colors focus-visible:-outline-offset-4"
                        onClick={() => onMinimize(id)}
                    >
                        <Minus size={18} aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        aria-label={`Close ${title}`}
                        className="size-11 flex items-center justify-center rounded-xl text-[#c6cbd0] hover:bg-line hover:text-white transition-colors focus-visible:-outline-offset-4"
                        onClick={() => onClose(id)}
                    >
                        <X size={18} aria-hidden="true" />
                    </button>
                </div>
            </div>

            {/* Window Content */}
            <div className="flex-1 min-h-0 overflow-y-auto px-5 pt-[22px] pb-7 md:px-8 md:pt-7 md:pb-9 select-text">
                {children}
            </div>

            {/* Resize Handles */}
            <div
                className="absolute top-[52px] bottom-0 right-0 w-2 cursor-e-resize touch-none"
                onPointerDown={(e) => handleResizeStart(e, 'e')}
            />
            <div
                className="absolute bottom-0 left-0 w-full h-2 cursor-s-resize touch-none"
                onPointerDown={(e) => handleResizeStart(e, 's')}
            />
            <div
                className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize touch-none"
                onPointerDown={(e) => handleResizeStart(e, 'se')}
            />
        </motion.section>
    );
}
