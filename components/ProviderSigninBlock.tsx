"use client"
import { FaGoogle, FaGithub } from "react-icons/fa";
import { signInWithGithub, signInWithGoogle } from '@/app/auth/actions'
import { Button } from "@/components/ui/button"

export default function ProviderSigninBlock() {
    // Note: Supabase OAuth providers are configured in Supabase dashboard
    // We show both buttons by default. If a provider is not enabled in Supabase,
    // the error will be handled and displayed on the login page.
    return (
        <>
            <div className="flex flex-row gap-2">
                <form action={signInWithGoogle} className="basis-full">
                    <Button variant="outline" aria-label="Sign in with Google" type="submit" className="w-full">
                        <FaGoogle />
                    </Button>
                </form>
                <form action={signInWithGithub} className="basis-full">
                    <Button variant="outline" aria-label="Sign in with Github" type="submit" className="w-full">
                        <FaGithub />
                    </Button>
                </form>
            </div>
        </>
    )
}