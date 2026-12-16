import type { MetadataRoute } from 'next'

const base = 'https://www.vanspark.co.uk'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: `${base}/sitemap.xml`,
  }
}
