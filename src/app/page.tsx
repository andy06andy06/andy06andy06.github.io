'use client';

import { useCallback, useRef, useState } from 'react';
import { User, CodeXml, Wrench, Mail, Smile } from 'lucide-react';

import { profile } from '@/data/portfolio';
import Taskbar from '@/components/Taskbar';
import DesktopIcon from '@/components/DesktopIcon';
import Window from '@/components/Window';
import ClickSound from '@/components/ClickSound';
import MetalCanvas from '@/components/MetalCanvas';
import type { LiquidMetal } from '@/lib/liquidMetal';
import About from '@/components/About';
import Projects from '@/components/Projects';
import Skills from '@/components/Skills';
import Contact from '@/components/Contact';
import Fun from '@/components/Fun';

const apps = [
  { id: 'about', name: 'About.txt', subtitle: 'Who I am', icon: User, Content: About, position: { x: 72, y: 48 }, size: 'md:w-[750px] md:h-[560px]' },
  { id: 'projects', name: 'Projects.exe', subtitle: "Things I've built", icon: CodeXml, Content: Projects, position: { x: 520, y: 96 }, size: 'md:w-[820px] md:h-[640px]' },
  { id: 'skills', name: 'Skills.cfg', subtitle: 'Tech stack', icon: Wrench, Content: Skills, position: { x: 300, y: 120 }, size: 'md:w-[720px] md:h-[520px]' },
  { id: 'contact', name: 'Contact.mail', subtitle: 'Say hi', icon: Mail, Content: Contact, position: { x: 900, y: 72 }, size: 'md:w-[460px] md:h-[600px]' },
  { id: 'fun', name: 'Fun.gif', subtitle: 'Off the clock', icon: Smile, Content: Fun, position: { x: 330, y: 56 }, size: 'md:w-[780px] md:h-[720px]' },
];

const focusApp = (id: string) => document.querySelector<HTMLElement>(`[data-app="${id}"]`)?.focus({ preventScroll: true });

export default function Home() {
  // Open windows from back to front
  const [stack, setStack] = useState<string[]>([]);
  const [minimized, setMinimized] = useState<string[]>([]);
  const [hasMetal, setHasMetal] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const metalRef = useRef<LiquidMetal | null>(null);

  const activeWindow = stack.filter((id) => !minimized.includes(id)).pop() ?? null;

  const handleMetal = useCallback((metal: LiquidMetal | null) => {
    metalRef.current = metal;
    setHasMetal(metal !== null);
  }, []);

  const showWindow = (id: string) => {
    setStack((prev) => (prev[prev.length - 1] === id ? prev : [...prev.filter((win) => win !== id), id]));
    setMinimized((prev) => prev.filter((win) => win !== id));
  };

  const closeWindow = (id: string) => {
    setStack((prev) => prev.filter((win) => win !== id));
    setMinimized((prev) => prev.filter((win) => win !== id));
    focusApp(id);
  };

  const minimizeWindow = (id: string) => {
    setMinimized((prev) => (prev.includes(id) ? prev : [...prev, id]));
    focusApp(id);
  };

  const handleTaskbarClick = (id: string) => {
    if (activeWindow === id) minimizeWindow(id);
    else showWindow(id);
  };

  return (
    <main ref={rootRef} className="relative w-full h-dvh overflow-clip bg-ink select-none">
      <ClickSound />
      <MetalCanvas rootRef={rootRef} onChange={handleMetal} />

      {/* Desktop: headline and app drops. The metal behind them follows these elements */}
      <div
        data-metal-hero
        className="absolute inset-x-0 top-0 bottom-16 flex flex-col justify-center-safe gap-9 md:gap-[clamp(32px,9vh,84px)] overflow-y-auto px-5 pt-9 pb-6 md:px-16 md:pt-10 md:pb-8"
      >
        <div className="flex flex-col gap-[18px]">
          <h1
            data-metal-text
            className={`font-display font-bold leading-[1.12] tracking-[-0.02em] text-[14.6vw] md:text-[calc((100vw-128px)*0.0935)] md:whitespace-nowrap ${hasMetal ? 'text-transparent' : 'text-silver'}`}
          >
            {profile.name}
          </h1>
          <p className="text-xl leading-snug text-[#c6cbd0]">{profile.tagline}</p>
        </div>

        <div className="flex flex-wrap justify-center gap-x-[18px] gap-y-[26px] md:flex-nowrap md:justify-between md:gap-4">
          {apps.map((app) => (
            <DesktopIcon
              key={app.id}
              id={app.id}
              name={app.name}
              subtitle={app.subtitle}
              icon={app.icon}
              hasMetal={hasMetal}
              onClick={showWindow}
            />
          ))}
        </div>
      </div>

      {apps.map(({ id, name, Content, position, size }) => (
        <Window
          key={id}
          id={id}
          title={name}
          isOpen={stack.includes(id)}
          isActive={activeWindow === id}
          isMinimized={minimized.includes(id)}
          zIndex={10 + stack.indexOf(id)}
          onClose={closeWindow}
          onMinimize={minimizeWindow}
          onBringToFront={showWindow}
          defaultPosition={position}
          className={size}
        >
          <Content />
        </Window>
      ))}

      <Taskbar
        apps={apps.filter((app) => stack.includes(app.id))}
        activeWindow={activeWindow}
        onWindowClick={handleTaskbarClick}
        onStartClick={() => metalRef.current?.pour()}
      />
    </main>
  );
}
