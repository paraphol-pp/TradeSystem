import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="grid min-h-[60dvh] place-items-center p-4">
      <div className="panel w-full max-w-sm space-y-4 p-7 text-center">
        <div className="mono-label">404</div>
        <h1 className="text-lg font-semibold tracking-tight">ไม่พบหน้านี้</h1>
        <Link href="/" className="inline-flex min-h-11 items-center rounded-xl bg-white px-4 text-sm font-semibold text-black">กลับหน้าภาพรวม</Link>
      </div>
    </div>
  );
}
