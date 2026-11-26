'use client';

import { updateSettings, useSettings } from '@/lib/settings';
import { STYLE_ORDER, STYLES } from '@/lib/styles';
import { cn } from '@/lib/utils';

/** สลับสไตล์การเทรด: ชื่อ TF ในบทเรียนและท่าจะเปลี่ยนตาม */
export default function StyleSwitcher() {
  const { style } = useSettings();
  return (
    <div role="group" aria-label="สไตล์การเทรด" className="flex shrink-0 rounded-xl border border-(--hair) bg-white/[0.02] p-0.5">
      {STYLE_ORDER.map((id) => (
        <button
          key={id}
          type="button"
          aria-pressed={style === id}
          title={`${STYLES[id].bias} → ${STYLES[id].zone} → ${STYLES[id].entry}`}
          onClick={() => updateSettings({ style: id })}
          className={cn(
            'h-7 rounded-[10px] px-2.5 text-xs transition-colors pointer-coarse:h-11 pointer-coarse:min-w-14',
            style === id ? 'bg-white font-semibold text-black' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {STYLES[id].label}
        </button>
      ))}
    </div>
  );
}
