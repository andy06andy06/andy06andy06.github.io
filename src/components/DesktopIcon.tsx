import { LucideIcon } from 'lucide-react';

interface DesktopIconProps {
    id: string;
    name: string;
    subtitle: string;
    icon: LucideIcon;
    // Without the canvas the button draws its own plain glass disc
    hasGlass: boolean;
    onClick: (id: string) => void;
}

export default function DesktopIcon({ id, name, subtitle, icon: Icon, hasGlass, onClick }: DesktopIconProps) {
    return (
        <button
            type="button"
            data-app={id}
            className="flex flex-col items-center gap-4 pb-1.5 w-[104px] md:w-auto rounded-[28px]"
            onClick={() => onClick(id)}
        >
            <span
                data-drop
                className={`flex items-center justify-center rounded-full size-24 md:size-[clamp(96px,11.4vw,164px)] text-white ${hasGlass ? '' : 'bg-white/10 border border-white/40'}`}
            >
                <Icon size={42} strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="flex flex-col items-center gap-0.5">
                <span className="text-[17px] font-semibold leading-[1.3] text-bright">{name}</span>
                <span className="text-sm leading-[1.4] text-dim whitespace-nowrap">{subtitle}</span>
            </span>
        </button>
    );
}
