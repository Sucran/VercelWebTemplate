import { Stripe } from 'stripe';
import { db } from '../db/db';
import { usersTable } from '../db/schema';
import { eq } from "drizzle-orm";


export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)
const PUBLIC_URL = process.env.NEXT_PUBLIC_WEBSITE_URL || "http://localhost:3000"

export async function getStripePlan(email: string) {
    const user = await db.select().from(usersTable).where(eq(usersTable.email, email))
    const subscription = await stripe.subscriptions.retrieve(user[0].plan);
    const productId = subscription.items.data[0].plan.product as string
    const product = await stripe.products.retrieve(productId)
    return product.name
}

export async function createStripeCustomer(id: string, email: string, name?: string) {
    const customer = await stripe.customers.create({
        name: name ? name : "",
        email: email,
        metadata: {
            supabase_id: id
        }
    });
    // Create a new customer in Stripe
    return customer.id
}

export async function createStripeCheckoutSession(email: string) {
    const user = await db.select().from(usersTable).where(eq(usersTable.email, email))
    const customerSession = await stripe.customerSessions.create({
        customer: user[0].stripe_id,
        components: {
            pricing_table: {
                enabled: true,
            },
        },
    });
    return customerSession.client_secret
}

export async function generateStripeBillingPortalLink(email: string) {
    const user = await db.select().from(usersTable).where(eq(usersTable.email, email))
    const portalSession = await stripe.billingPortal.sessions.create({
        customer: user[0].stripe_id,
        return_url: `${PUBLIC_URL}/dashboard`,
    });
    return portalSession.url
}

// Types for filtered products
export interface FilteredStripeProduct {
    id: string;
    name: string;
    description: string | null;
    features: string[];
    price: Stripe.Price;
}

/**
 * Get Stripe products filtered by environment
 * Only returns products matching the current environment (production or test)
 */
export async function getFilteredStripeProducts(): Promise<FilteredStripeProduct[]> {
    // Check if we're in production environment
    // NODE_ENV is 'production' in production, 'development' in local dev
    const isProduction = process.env.NODE_ENV === 'production';
    
    const products = await stripe.products.list({
        active: true,
        expand: ['data.default_price']
    });

    // Filter products based on environment
    // Production (NODE_ENV=production): only show products without "-Test" suffix
    // Development (NODE_ENV=development): only show products with "-Test" suffix
    const filteredProducts = products.data.filter(product => {
        const isTestProduct = product.name.includes('-Test');
        return isProduction ? !isTestProduct : isTestProduct;
    });

    return filteredProducts
        .filter(product => product.default_price) // Only include products with a default price
        .map(product => ({
            id: product.id,
            name: product.name,
            description: product.description,
            features: product.metadata?.features ? JSON.parse(product.metadata.features) : [],
            price: product.default_price as Stripe.Price
        }));
}

/**
 * Create a Stripe checkout session for a specific price
 */
export async function createCheckoutSessionForPrice(
    email: string,
    priceId: string
): Promise<string> {
    const user = await db.select().from(usersTable).where(eq(usersTable.email, email));
    
    // Get price details to determine if it's a subscription or one-time payment
    const price = await stripe.prices.retrieve(priceId);
    const mode = price.recurring ? 'subscription' : 'payment';
    
    const session = await stripe.checkout.sessions.create({
        customer: user[0].stripe_id,
        mode: mode,
        line_items: [
            {
                price: priceId,
                quantity: 1,
            },
        ],
        success_url: `${PUBLIC_URL}/subscribe/success`,
        cancel_url: `${PUBLIC_URL}/subscribe`,
    });

    return session.url || '';
}