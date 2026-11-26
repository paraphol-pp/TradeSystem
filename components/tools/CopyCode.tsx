'use client';

import { Copy } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

export default function CopyCode({ code }: { code: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success('คัดลอกโค้ดแล้ว');
    } catch {
      toast.error('คัดลอกไม่สำเร็จ ลากคลุมโค้ดแล้วคัดลอกเอง');
    }
  };
  return (
    <div className="min-w-0 space-y-2">
      <pre className="overflow-x-auto rounded-xl border border-(--hair) bg-black/50 p-3 font-mono text-xs leading-relaxed">
        <code>{code}</code>
      </pre>
      <Button variant="outline" className="pointer-coarse:h-11" onClick={copy}>
        <Copy /> คัดลอกโค้ด
      </Button>
    </div>
  );
}
