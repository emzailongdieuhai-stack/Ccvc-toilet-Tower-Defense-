import React, { useEffect, useState } from 'react';
import { Maximize2, RotateCw } from 'lucide-react';

export const LandscapeGuard: React.FC = () => {
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const check = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setIsPortraitMobile(w < 768 && h > w);
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  if (!isPortraitMobile || dismissed) return null;

  const handleLockLandscape = async () => {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      const ori = screen.orientation as unknown as { lock?: (o: string) => Promise<void> };
      if (ori && typeof ori.lock === 'function') {
        await ori.lock('landscape');
      }
    } catch {
      // Browser may block orientation lock; user can rotate manually
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-6 text-center">
      <div className="w-full max-w-xs rounded-2xl border border-sky-400/50 bg-slate-900 p-5 shadow-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-500/20 text-sky-300">
          <RotateCw className="h-8 w-8" />
        </div>
        <h2 className="mt-3 text-base font-black text-white">Xoay Ngang Màn Hình</h2>
        <p className="mt-1.5 text-xs text-slate-300">
          Hãy xoay ngang điện thoại (Landscape) để nhìn rõ bản đồ 3D và điều khiển nhân vật mượt mà nhất!
        </p>

        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={handleLockLandscape}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-sky-500 py-2.5 text-xs font-black text-slate-950"
          >
            <Maximize2 className="h-4 w-4" />
            Toàn Màn Hình & Xoay Ngang
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="rounded-xl border border-slate-700 bg-slate-800 py-2 text-xs font-bold text-slate-300"
          >
            Tiếp tục chơi
          </button>
        </div>
      </div>
    </div>
  );
};
