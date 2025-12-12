import { NextRequest, NextResponse } from 'next/server';
import { createCheckoutSessionForPrice } from '@/utils/stripe/api';

export async function POST(request: NextRequest) {
    try {
        const { priceId, email } = await request.json();

        if (!priceId || !email) {
            return NextResponse.json(
                { error: 'Missing priceId or email' },
                { status: 400 }
            );
        }

        const checkoutUrl = await createCheckoutSessionForPrice(email, priceId);

        return NextResponse.json({ url: checkoutUrl });
    } catch (error) {
        console.error('Error creating checkout session:', error);
        return NextResponse.json(
            { error: 'Failed to create checkout session' },
            { status: 500 }
        );
    }
}
