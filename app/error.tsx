'use client';

import { useEffect } from 'react';
import { TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="grid min-h-[60dvh] place-items-center p-4">
      <div className="panel w-full max-w-sm space-y-5 p-7 text-center">
        <span className="mx-auto grid size-10 place-items-center rounded-xl bg-white/[0.06] text-amber-300"><TriangleAlert className="size-5" /></span>
        <h1 className="text-lg font-semibold tracking-tight">หน้านี้โหลดไม่สำเร็จ</h1>
        <Button onClick={() => retry()}>ลองใหม่</Button>
      </div>
    </div>
  );
}
