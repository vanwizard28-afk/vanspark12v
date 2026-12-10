import { NextRequest, NextResponse } from 'next/server'

// POST /api/checkout — creates a Stripe Checkout Session for the £12.99
// blueprint. The amount is defined here as price_data so the code is the
// single source of truth — a stale STRIPE_PRICE_ID can't drift out of sync
// with the price shown in the UI. Until STRIPE_SECRET_KEY is configured the
// route returns 503 and the client shows an error instead of the PDF.
export async function POST(req: NextRequest) {
  // Trim — a trailing space/newline pasted into the Vercel env var silently
  // breaks Stripe auth.
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim()

  if (!secretKey) {
    return NextResponse.json({ error: 'checkout_not_configured' }, { status: 503 })
  }

  // Stripe rejects non-HTTPS return URLs except localhost. A phone browsing
  // the dev server over the LAN IP (http://192.168.x.x:3000) fails session
  // creation, so non-local http origins fall back to the canonical site URL.
  const origin = req.headers.get('origin') ?? ''
  const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
  const base = isLocal || origin.startsWith('https://') ? origin : (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000')

  try {
    const { default: Stripe } = await import('stripe')
    const stripe = new Stripe(secretKey)
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'gbp',
            unit_amount: 1299,
            product_data: { name: 'VanSpark 12V Pro Build Blueprint' },
          },
        },
      ],
      // The client restores the build from localStorage on return, so the
      // URLs stay short — Stripe caps metadata at 500 chars and oversized
      // success/cancel URLs get rejected. The session id lets /api/verify
      // confirm the payment server-side before the PDF is generated.
      success_url: `${base}/?purchase=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/?purchase=cancelled`,
    })
    return NextResponse.json({ url: session.url })
  } catch (err) {
    console.error('Stripe checkout failed:', err)
    // Surface Stripe's error type/code so misconfiguration is diagnosable
    // from the response without digging through function logs.
    const e = err as { type?: string; code?: string }
    return NextResponse.json({ error: 'checkout_failed', reason: e.code ?? e.type ?? 'unknown' }, { status: 500 })
  }
}
