"use client";

import { useSession } from "@/lib/auth-client";
import { ChatInterface } from "@/components/chat-interface";
import { ThemeToggle } from "@/components/theme-toggle";
import { AuthButtons, HeroAuthButtons } from "@/components/auth-buttons";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MessageSquare, BarChart3, Shield, Zap } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

export default function Home() {
    const { data: session, isPending } = useSession();

    // Show loading state
    if (isPending) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-pulse text-muted-foreground">Loading...</div>
            </div>
        );
    }

    // If authenticated, show chat interface
    if (session?.user) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-cyan-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
                <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-10">
                    <div className="flex items-center gap-2 sm:gap-3">
                        <Button asChild variant="outline" size="sm">
                            <Link href="/dashboard">
                                <BarChart3 className="mr-2 h-4 w-4" />
                                Dashboard
                            </Link>
                        </Button>
                        <AuthButtons />
                        <ThemeToggle />
                    </div>
                </div>
                <div className="container mx-auto px-4 sm:px-6 py-8 max-w-4xl">
                    <div className="mb-6 text-center">
                        <div className="flex items-center justify-center gap-3 mb-2">
                            <Image
                                src="/codeguide-logo.png"
                                alt="AI Accountant Logo"
                                width={40}
                                height={40}
                                className="rounded-xl"
                            />
                            <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-blue-600 via-blue-500 to-blue-400 bg-clip-text text-transparent">
                                AI Personal Accountant
                            </h1>
                        </div>
                        <p className="text-muted-foreground">
                            Track your finances with natural language conversations
                        </p>
                    </div>
                    <ChatInterface />
                </div>
            </div>
        );
    }

    // If not authenticated, show landing page
    return (
        <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-cyan-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
            {/* Hero Section */}
            <div className="text-center py-12 sm:py-16 relative px-4">
                <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
                    <div className="flex items-center gap-2 sm:gap-3">
                        <AuthButtons />
                        <ThemeToggle />
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 mb-4">
                    <Image
                        src="/codeguide-logo.png"
                        alt="AI Accountant Logo"
                        width={50}
                        height={50}
                        className="rounded-xl sm:w-[60px] sm:h-[60px]"
                    />
                    <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold bg-gradient-to-r from-blue-600 via-blue-500 to-blue-400 bg-clip-text text-transparent">
                        AI Personal Accountant
                    </h1>
                </div>
                <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto px-4 mb-8">
                    Track expenses, income, and assets with AI-powered natural language conversations
                </p>
                
                <HeroAuthButtons />
            </div>

            <main className="container mx-auto px-4 sm:px-6 pb-12 sm:pb-8 max-w-5xl">
                {/* Features */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                    <Card className="p-6">
                        <MessageSquare className="w-8 h-8 text-blue-600 dark:text-blue-400 mb-3" />
                        <h3 className="font-semibold text-lg mb-2">Natural Language</h3>
                        <p className="text-sm text-muted-foreground">
                            Just chat naturally - say &quot;I spent $25 on lunch&quot; and we&apos;ll track it automatically.
                        </p>
                    </Card>

                    <Card className="p-6">
                        <BarChart3 className="w-8 h-8 text-green-600 dark:text-green-400 mb-3" />
                        <h3 className="font-semibold text-lg mb-2">Smart Insights</h3>
                        <p className="text-sm text-muted-foreground">
                            Get instant financial summaries and visualize your spending patterns.
                        </p>
                    </Card>

                    <Card className="p-6">
                        <Shield className="w-8 h-8 text-purple-600 dark:text-purple-400 mb-3" />
                        <h3 className="font-semibold text-lg mb-2">Secure & Private</h3>
                        <p className="text-sm text-muted-foreground">
                            Your financial data is encrypted and stored securely with Better Auth.
                        </p>
                    </Card>
                </div>

                {/* Getting Started */}
                <Card className="p-6 bg-gradient-to-r from-slate-50 to-gray-50 dark:from-slate-900/50 dark:to-gray-900/50">
                    <h3 className="font-bold text-xl mb-4 flex items-center gap-2">
                        <Zap className="w-5 h-5 text-yellow-500" />
                        How It Works
                    </h3>
                    <div className="space-y-3 text-sm text-muted-foreground">
                        <p>1. Sign up for a free account</p>
                        <p>2. Start chatting with your AI accountant</p>
                        <p>3. Track expenses, income, and assets automatically</p>
                        <p>4. View your financial dashboard with charts and insights</p>
                    </div>
                </Card>
            </main>
        </div>
    );
}
