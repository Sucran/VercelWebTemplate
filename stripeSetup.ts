if (process.env.NODE_ENV === 'production') {
    require('dotenv').config(); // Load from .env in production
} else {
    require('dotenv').config({ path: '.env.local' }); // Load from .env.local in development
}

const Stripe = require('stripe');
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// Types
interface Plan {
    name: string;
    // Price in major currency units (e.g. USD dollars). We'll convert to the smallest unit for Stripe.
    price: number;
    // Set to 'month' | 'year' etc. for subscriptions; leave undefined for one-time.
    recurringInterval?: 'day' | 'week' | 'month' | 'year';
    description: string;
    features: string[];
}

interface StripeProduct {
    id: string;
    name: string;
    metadata?: {
        features?: string;
    };
}

interface WebhookEndpoint {
    url: string;
}

// Configuration
const PUBLIC_URL = process.env.NEXT_PUBLIC_WEBSITE_URL || "http://localhost:3000";
const CURRENCY = 'usd';
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Stripe expects integer amounts in the smallest currency unit (e.g. cents for USD).
// For zero-decimal currencies, the smallest unit is the major unit.
const ZERO_DECIMAL_CURRENCIES = new Set([
    'bif', 'clp', 'djf', 'gnf', 'jpy', 'kmf', 'krw', 'mga', 'pyg', 'rwf', 'ugx', 'vnd', 'vuv', 'xaf', 'xof', 'xpf'
]);

function toStripeUnitAmount(amountMajor: number, currency: string): number {
    const cur = currency.toLowerCase();
    const multiplier = ZERO_DECIMAL_CURRENCIES.has(cur) ? 1 : 100;
    return Math.round(amountMajor * multiplier);
}

// Product Plans
const plans: Plan[] = [
    {
        name: IS_PRODUCTION ? 'Hobby' : 'Hobby-Test',
        price: 6.9, // USD one-time
        // One-time purchase (no recurring) by leaving recurringInterval undefined.
        description: 'Perfect for single or few times use',
        features: [
            '1000 more credits for podcast RAG or transcription',
            'Up to 100 podcasts articles, 10 credits per article',
            'Buy our human-reviewed articles collection using credits'
        ]
    },
    {
        name: IS_PRODUCTION ? 'Free' : 'Free-Test',
        price: 0.0, // USD/month
        recurringInterval: 'month',
        description: 'Perfect for podcast enthusiasts',
        features: [
            'Using your own Modal credits to transcribe podcasts in real time',
            'Modal $30 free credits ≈ 30 hours podcast transcriptions',
            'Using our own LLM to generate podcast articles, 10 credits per article',
            '300 trial credits per new user for podcast RAG or transcription',
            'Join our Slack community to get free articles collection'
        ]
    },
    {
        name: IS_PRODUCTION ? 'Pro' : 'Pro-Test',
        price: 9.9,
        recurringInterval: 'month',
        description: 'Great for content creators',
        features: [
            'Using our gpu resources to transcribe your podcasts in real time',
            '2000 credits per month for podcast RAG or transcription',
            'Up to 200 podcast articles, 10 credits per article',
            'Buy our human-reviewed articles collection using credits at 50% off'
        ]
    },
    {
        name: IS_PRODUCTION ? 'Enterprise' : 'Enterprise-Test',
        price: 59.9,
        recurringInterval: 'month',
        description: 'For content creators with high traffic',
        features: [
            'Using our gpu resources to transcribe your podcasts in real time',
            '20000 credits per month for podcast RAG or transcription',
            'Up to 2000 podcast articles, 10 credits per article',
            'Buy our human-reviewed articles collection using credits at 30% off'
        ]
    }
];

// Helper Functions
async function createProduct(plan: Plan): Promise<StripeProduct> {
    // Check if product exists
    const existingProducts = await stripe.products.list({ active: true });
    let product = existingProducts.data.find((p: StripeProduct) => p.name === plan.name);

    if (!product) {
        // Create new product if it doesn't exist
        product = await stripe.products.create({
            name: plan.name,
            description: plan.description,
            metadata: {
                features: JSON.stringify(plan.features)
            }
        });
        console.log(`Created product: ${plan.name}`);
    } else {
        // Update existing product's features
        product = await stripe.products.update(product.id, {
            description: plan.description,
            metadata: {
                features: JSON.stringify(plan.features)
            }
        });
        console.log(`Updated product: ${plan.name}`);
    }

    return product;
}

async function createPrice(product: StripeProduct, plan: Plan): Promise<void> {
    // Check if price exists
    const existingPrices = await stripe.prices.list({
        product: product.id,
        active: true
    });

    const desiredAmount = toStripeUnitAmount(plan.price, CURRENCY);
    const matchingPrice = existingPrices.data.find((p: any) => {
        const isRecurring = Boolean(p.recurring);
        const wantsRecurring = Boolean(plan.recurringInterval);
        if (isRecurring !== wantsRecurring) return false;
        if (wantsRecurring && p.recurring?.interval !== plan.recurringInterval) return false;
        return p.unit_amount === desiredAmount;
    });

    if (!matchingPrice) {
        // Create new price if none matches the desired recurring config and amount
        const pricePayload: any = {
            product: product.id,
            unit_amount: desiredAmount,
            currency: CURRENCY
        };

        // Add recurring config only when the plan is a subscription.
        if (plan.recurringInterval) {
            pricePayload.recurring = { interval: plan.recurringInterval };
        }

        const price = await stripe.prices.create(pricePayload);

        // Set as default price
        await stripe.products.update(product.id, {
            default_price: price.id
        });
        console.log(`Created price for ${plan.name}: ${price.id}`);
    } else {
        // Ensure default price points to the matching price
        await stripe.products.update(product.id, { default_price: matchingPrice.id });
        console.log(`Reused existing price for ${plan.name}: ${matchingPrice.id}`);
    }
}

async function setupWebhook(): Promise<void> {
    // Skip webhook setup in development
    if (!IS_PRODUCTION) {
        console.log('Skipping webhook setup in development');
        console.log('Use Stripe CLI for local testing: https://stripe.com/docs/stripe-cli');
        return;
    }

    const webhooks = await stripe.webhookEndpoints.list();
    const webhookUrl = `${PUBLIC_URL}/webhook/stripe`;
    
    if (!webhooks.data.some((webhook: WebhookEndpoint) => webhook.url === webhookUrl)) {
        await stripe.webhookEndpoints.create({
            enabled_events: [
                'customer.subscription.created',
                'customer.subscription.deleted',
                'customer.subscription.updated'
            ],
            url: webhookUrl,
        });
        console.log('Created webhook endpoint');
    }
}

// Main Setup Function
async function setupStripe(): Promise<void> {
    try {
        console.log(`Setting up Stripe in ${IS_PRODUCTION ? 'production' : 'development'} mode...`);

        // Setup products and prices
        for (const plan of plans) {
            const product = await createProduct(plan);
            await createPrice(product, plan);
        }

        // Setup webhook
        await setupWebhook();

        console.log('Stripe setup completed successfully');
    } catch (error) {
        console.error('Error setting up Stripe:', error);
        throw error;
    }
}

// Run Setup
setupStripe().catch(console.error);