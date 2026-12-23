'use client';

import { useState, useEffect } from 'react';
import { LucideIcon } from 'lucide-react';

interface TaskbarProps {
    // Apps with an open window
    apps: Array<{ id: string; name: string; icon: LucideIcon }>;
    activeWindow: string | null;
    onWindowClick: (id: string) => void;
    onStartClick: () => void;
}

export default function Taskbar({ apps, activeWindow, onWindowClick, onStartClick }: TaskbarProps) {
    const [time, setTime] = useState<Date | null>(null);

    useEffect(() => {
        setTime(new Date());
        const interval = setInterval(() => setTime(new Date()), 1000);
        return () => clearInterval(interval);
    }, []);

    // Keep the background slightly translucent: under a fully opaque bar, Chromium culls the
    // covered strip of the WebGL canvas from the wrong (top) edge
    return (
        <nav
            aria-label="Taskbar"
            className="absolute inset-x-0 bottom-0 z-50 h-16 px-4 flex items-center justify-between gap-3 bg-bar/95 border-t border-line"
        >
            <div className="flex items-center gap-2 min-w-0 overflow-x-auto p-1">
                <button
                    type="button"
                    onClick={onStartClick}
                    className="h-11 px-[22px] rounded-full bg-silver hover:bg-white text-ink text-[15px] font-semibold shrink-0 transition-colors"
                >
                    Start
                </button>

                {apps.map(({ id, name, icon: Icon }) => {
                    const isActive = activeWindow === id;
                    return (
                        <button
                            key={id}
                            type="button"
                            aria-label={name}
                            aria-pressed={isActive}
                            onClick={() => onWindowClick(id)}
                            className={`h-11 px-4 rounded-full flex items-center gap-[9px] text-sm font-medium shrink-0 transition-colors ${isActive ? 'bg-active text-white' : 'bg-raised text-body hover:bg-chip hover:text-white'}`}
                        >
                            <Icon size={16} aria-hidden="true" />
                            <span className="hidden md:inline">{name}</span>
                        </button>
                    );
                })}
            </div>

            <span className="pr-2 text-[15px] font-medium tabular-nums whitespace-nowrap">
                {time ? time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '••:••'}
            </span>
        </nav>
    );
}
