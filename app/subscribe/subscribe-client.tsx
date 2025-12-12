"use client"
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import CustomPricingTable from "@/components/CustomPricingTable";
import { FilteredStripeProduct } from '@/utils/stripe/api';

interface SubscribeClientProps {
    products: FilteredStripeProduct[];
    userEmail: string;
}

export function SubscribeClient({ products, userEmail }: SubscribeClientProps) {
    const router = useRouter();
    const [loading, setLoading] = useState<string | null>(null);

    const handleSelectPlan = async (priceId: string) => {
        setLoading(priceId);
        try {
            const response = await fetch('/api/checkout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ priceId, email: userEmail }),
            });

            if (!response.ok) {
                throw new Error('Failed to create checkout session');
            }

            const { url } = await response.json();
            if (url) {
                window.location.href = url;
            }
        } catch (error) {
            console.error('Error creating checkout session:', error);
            alert('Failed to create checkout session. Please try again.');
        } finally {
            setLoading(null);
        }
    };

    return <CustomPricingTable products={products} onSelectPlan={handleSelectPlan} />;
}
