import type { MetadataRoute } from 'next';

/** เว็บส่วนตัว: ไม่ให้ search engine เก็บ */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', disallow: '/' } };
}
