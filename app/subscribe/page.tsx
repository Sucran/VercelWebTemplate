import Image from "next/image"
import { redirect } from "next/navigation"
import { createClient } from '@/utils/supabase/server'
import { getFilteredStripeProducts } from "@/utils/stripe/api";
import { SubscribeClient } from "./subscribe-client";

export default async function Subscribe() {
    const supabase = await createClient()
    const {
        data: { user },
    } = await supabase.auth.getUser()
    
    // Redirect to login if user is not authenticated
    if (!user?.email) {
        redirect('/login')
    }
    
    // Get filtered products based on environment
    const products = await getFilteredStripeProducts()

    return (
        <div className="flex flex-col min-h-screen bg-secondary">
            <header className="px-4 lg:px-6 h-16 flex items-center  bg-white border-b fixed border-b-slate-200 w-full">
                <Image src="/logo.png" alt="logo" width={50} height={50} />
                <span className="sr-only">Acme Inc</span>
            </header>
            <div className="w-full py-20 lg:py-32 xl:py-40">
                <div className="text-center py-6 md:py-10 lg:py-12 ">
                    <h1 className="font-bold text-xl md:text-3xl lg:text-4xl ">Pricing</h1>
                    <h1 className="pt-4 text-muted-foreground text-sm md:text-md lg:text-lg">Choose the right plan for your team! Cancel anytime!</h1>
                </div>
                <SubscribeClient products={products} userEmail={user.email} />
            </div>
        </div>
    )
}