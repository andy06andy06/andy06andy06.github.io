import type { ReactNode } from 'react';

// Shared text styles for everything shown inside a window
export const text = {
    title: 'font-display text-2xl font-medium leading-tight tracking-[-0.01em] text-bright',
    label: 'text-sm font-medium text-dim',
    heading: 'text-[17px] font-semibold leading-[1.35] text-bright text-pretty',
    body: 'text-[15px] leading-relaxed text-body text-pretty',
    meta: 'text-sm leading-normal text-dim',
};

// A ruled row: short label on the left, content on the right (stacked on phones)
export function Row({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="grid grid-cols-1 gap-1.5 md:grid-cols-[168px_minmax(0,1fr)] md:gap-5 py-[18px] border-t border-line">
            <p className={text.meta}>{label}</p>
            <div className="flex flex-col gap-1.5">{children}</div>
        </div>
    );
}
