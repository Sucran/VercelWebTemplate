"use client"
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import { FilteredStripeProduct } from '@/utils/stripe/api';

interface CustomPricingTableProps {
    products: FilteredStripeProduct[];
    onSelectPlan: (priceId: string) => Promise<void>;
}

export default function CustomPricingTable({ products, onSelectPlan }: CustomPricingTableProps) {
    const formatPrice = (price: FilteredStripeProduct['price']) => {
        if (!price) return 'Free';
        if (price.unit_amount === null || price.unit_amount === undefined) return 'Free';
        if (price.unit_amount === 0) return 'Free';
        
        const amount = (price.unit_amount / 100).toFixed(2);
        const interval = price.recurring?.interval;
        
        if (interval) {
            return `$${amount}/${interval}`;
        }
        return `$${amount}`;
    };

    return (
        <div className="container px-4 md:px-6">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {products.map((product) => (
                    <Card key={product.id} className="flex flex-col">
                        <CardHeader>
                            <CardTitle>{product.name}</CardTitle>
                            <CardDescription>{product.description || ''}</CardDescription>
                        </CardHeader>
                        <CardContent className="flex-1">
                            <p className="text-3xl font-bold mb-4">
                                {formatPrice(product.price)}
                            </p>
                            {product.features && product.features.length > 0 && (
                                <ul className="space-y-2">
                                    {product.features.map((feature, index) => (
                                        <li key={index} className="flex items-start">
                                            <Check className="mr-2 h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                                            <span className="text-sm">{feature}</span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </CardContent>
                        <CardFooter>
                            <Button 
                                className="w-full" 
                                onClick={() => product.price?.id && onSelectPlan(product.price.id)}
                                disabled={!product.price?.id}
                            >
                                Get Started
                            </Button>
                        </CardFooter>
                    </Card>
                ))}
            </div>
        </div>
    );
}
