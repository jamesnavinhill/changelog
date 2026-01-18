'use client';

import { useEffect, useState } from 'react';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Zap,
    Key,
    Sliders,
    Code,
    Copy,
    Check,
    Play,
    RefreshCw,
    Loader2
} from "lucide-react";

interface SystemConfig {
    env: {
        nodeEnv: string;
        geminiConfigured: boolean;
        cronConfigured: boolean;
        logLevel?: string;
    };
    defaults: {
        defaultTier: string;
        maxEntriesPerDomain: number;
        minQuality: number;
    };
}

const tierInfo: Record<string, { tokens: number | string; description: string }> = {
    tier1: { tokens: 4000, description: "Compact - Essential updates only" },
    tier2: { tokens: 16000, description: "Standard - Balanced coverage" },
    full: { tokens: "∞", description: "Complete - All entries included" },
};

const apiExamples = {
    basic: `curl https://changelog-api.vercel.app/api/changelog`,
    withParams: `curl "https://changelog-api.vercel.app/api/changelog?tier=tier2&domain=tech&minQuality=80"`,
    withAuth: `curl -H "Authorization: Bearer YOUR_API_KEY" \\
  https://changelog-api.vercel.app/api/changelog`,
};

export default function SettingsPage() {
    const [config, setConfig] = useState<SystemConfig | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchConfig() {
            try {
                const res = await fetch('/api/config/system');
                if (res.ok) {
                    const data = await res.json();
                    setConfig(data);
                }
            } catch (error) {
                console.error("Failed to load settings:", error);
            } finally {
                setLoading(false);
            }
        }
        fetchConfig();
    }, []);

    if (loading) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    // Fallback if config failed/empty
    const defaults = config?.defaults || { defaultTier: 'tier1', minQuality: 60, maxEntriesPerDomain: 50 };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
                    <p className="text-muted-foreground">
                        Configure pipeline parameters and view API info
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    {/* Actions disabled for now as settings are read-only/system config */}
                </div>
            </div>

            <Tabs defaultValue="pipeline" className="space-y-6">
                <TabsList>
                    <TabsTrigger value="pipeline">
                        <Sliders className="mr-2 h-4 w-4" />
                        Pipeline Defaults
                    </TabsTrigger>
                    <TabsTrigger value="api">
                        <Code className="mr-2 h-4 w-4" />
                        API
                    </TabsTrigger>
                    <TabsTrigger value="environment">
                        <Key className="mr-2 h-4 w-4" />
                        Environment
                    </TabsTrigger>
                </TabsList>

                {/* Pipeline Settings */}
                <TabsContent value="pipeline" className="space-y-6">
                    {/* Tier Selection */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Zap className="h-5 w-5" />
                                Default Output Tier
                            </CardTitle>
                            <CardDescription>
                                System default token budget for generated changelogs
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Select defaultValue={defaults.defaultTier} disabled>
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Select tier" />
                                </SelectTrigger>
                                <SelectContent>
                                    {Object.entries(tierInfo).map(([tier, info]) => (
                                        <SelectItem key={tier} value={tier}>
                                            <div className="flex items-center gap-3">
                                                <Badge variant="outline">{tier}</Badge>
                                                <span className="text-muted-foreground">
                                                    {info.tokens} tokens - {info.description}
                                                </span>
                                            </div>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <div className="rounded-lg bg-muted p-4">
                                <div className="flex items-center justify-between text-sm">
                                    <span>Current budget:</span>
                                    <span className="font-mono font-medium">
                                        {tierInfo[defaults.defaultTier]?.tokens.toLocaleString()} tokens
                                    </span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Pipeline Parameters */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Pipeline Parameters</CardTitle>
                            <CardDescription>
                                System default synthesis parameters (Read-only)
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {/* Max Entries */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium">Max Entries per Domain</p>
                                        <p className="text-xs text-muted-foreground">
                                            Limit entries per domain before compression
                                        </p>
                                    </div>
                                    <Input
                                        type="number"
                                        defaultValue={defaults.maxEntriesPerDomain}
                                        className="w-20 text-center"
                                        disabled
                                    />
                                </div>
                            </div>

                            <Separator />

                            {/* Min Quality */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium">Minimum Quality Score</p>
                                        <p className="text-xs text-muted-foreground">
                                            Filter out low-quality entries
                                        </p>
                                    </div>
                                    <Badge variant="outline">{defaults.minQuality}</Badge>
                                </div>
                                <Slider
                                    defaultValue={[defaults.minQuality]}
                                    max={100}
                                    min={0}
                                    step={10}
                                    className="w-full opacity-50"
                                    disabled
                                />
                                <div className="flex justify-between text-xs text-muted-foreground">
                                    <span>0 (include all)</span>
                                    <span>100 (highest only)</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* API Settings */}
                <TabsContent value="api" className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>API Endpoints</CardTitle>
                            <CardDescription>
                                Access your changelog data via REST API
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-2">
                                <p className="text-sm font-medium">Base URL</p>
                                <div className="flex items-center gap-2">
                                    <code className="flex-1 rounded-md bg-muted px-3 py-2 text-sm font-mono">
                                        https://changelog-api.vercel.app/api/changelog
                                    </code>
                                    <Button variant="outline" size="icon">
                                        <Copy className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>

                            <Separator />

                            <div className="space-y-4">
                                <p className="text-sm font-medium">Query Parameters</p>
                                <div className="rounded-lg border">
                                    <div className="grid grid-cols-3 gap-4 border-b bg-muted/50 p-3 text-sm font-medium">
                                        <span>Parameter</span>
                                        <span>Type</span>
                                        <span>Description</span>
                                    </div>
                                    {[
                                        ["tier", "tier1 | tier2 | full", "Token budget tier"],
                                        ["domain", "string", "Filter by domain"],
                                        ["since", "ISO date", "Entries after date"],
                                        ["limit", "1-100", "Max entries to return"],
                                        ["minQuality", "0-100", "Minimum quality score"],
                                    ].map(([param, type, desc]) => (
                                        <div key={param} className="grid grid-cols-3 gap-4 border-b p-3 text-sm last:border-0">
                                            <code className="text-accent">{param}</code>
                                            <span className="text-muted-foreground">{type}</span>
                                            <span>{desc}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <Separator />

                            <div className="space-y-4">
                                <p className="text-sm font-medium">Example Requests</p>
                                {Object.entries(apiExamples).map(([name, code]) => (
                                    <div key={name} className="space-y-2">
                                        <p className="text-xs text-muted-foreground capitalize">{name}</p>
                                        <div className="relative">
                                            <pre className="overflow-x-auto rounded-lg bg-muted p-4 text-sm font-mono">
                                                {code}
                                            </pre>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="absolute right-2 top-2"
                                            >
                                                <Copy className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Environment Settings */}
                <TabsContent value="environment" className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Environment Variables</CardTitle>
                            <CardDescription>
                                Current environment configuration (read-only)
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {config?.env && Object.entries(config.env).map(([key, value]) => (
                                    <div key={key} className="flex items-center justify-between rounded-lg border p-4">
                                        <div>
                                            <code className="text-sm font-medium uppercase">{key.replace(/([A-Z])/g, '_$1')}</code>
                                            <p className="text-xs text-muted-foreground mt-1">
                                                {key === "geminiConfigured" && "Google Gemini API key status"}
                                                {key === "nodeEnv" && "Runtime environment"}
                                                {key === "cronConfigured" && "CRON Automation token status"}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {typeof value === 'boolean' ? (
                                                <Badge variant={value ? 'outline' : 'secondary'} className={value ? "text-green-500 border-green-500/20" : ""}>
                                                    {value ? 'Configured' : 'Missing'}
                                                </Badge>
                                            ) : (
                                                <code className="rounded bg-muted px-2 py-1 text-sm font-mono">
                                                    {String(value)}
                                                </code>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}
