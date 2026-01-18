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
import { Separator } from "@/components/ui/separator";
import {
    ArrowRight,
    FileInput,
    GitMerge,
    Tags,
    FileText,
    Minimize2,
    CheckCircle2,
    Clock,
    Loader2
} from "lucide-react";

// Stages are static in definition, but we'll update metrics
const staticStages = [
    {
        id: "parse",
        name: "Parse",
        description: "Normalize raw items into structured format",
        icon: FileInput,
    },
    {
        id: "dedupe",
        name: "Deduplicate",
        description: "Remove duplicate and similar items",
        icon: GitMerge,
    },
    {
        id: "classify",
        name: "Classify",
        description: "Categorize by domain and importance",
        icon: Tags,
    },
    {
        id: "summarize",
        name: "Summarize",
        description: "Generate concise summaries via Gemini",
        icon: FileText,
    },
    {
        id: "compress",
        name: "Compress",
        description: "Fit to tier token budget",
        icon: Minimize2,
    },
];

interface PipelineStats {
    activeSources: string[];
    entryCount: number;
    tokenCount: number;
    generatedAt: string;
    isRealData?: boolean;
}

function formatTimeAgo(date: string): string {
    const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
}

export default function PipelinePage() {
    const [stats, setStats] = useState<PipelineStats | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchStats() {
            try {
                const res = await fetch('/api/pipeline/latest');
                if (res.ok) {
                    const data = await res.json();
                    setStats(data);
                }
            } catch (error) {
                console.error("Failed to fetch pipeline stats:", error);
            } finally {
                setLoading(false);
            }
        }
        fetchStats();
    }, []);

    if (loading) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Pipeline</h1>
                    <p className="text-muted-foreground">
                        Monitor the changelog synthesis pipeline stages
                    </p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                        <span>Status: Valid</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        <span>{stats ? formatTimeAgo(stats.generatedAt) : '--'}</span>
                    </div>
                </div>
            </div>

            {/* Pipeline Flow */}
            <Card>
                <CardHeader>
                    <CardTitle>Pipeline Flow</CardTitle>
                    <CardDescription>
                        Visual representation of data transformation stages
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center justify-between">
                        {staticStages.map((stage, index) => {
                            const Icon = stage.icon;
                            return (
                                <div key={stage.id} className="flex items-center">
                                    <div className="flex flex-col items-center">
                                        <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-accent/10 text-accent">
                                            <Icon className="h-6 w-6" />
                                        </div>
                                        <span className="mt-2 text-sm font-medium">{stage.name}</span>
                                        <div className="mt-1 flex items-center gap-1">
                                            {/* We only have final count, so use loose indicators */}
                                            <span className="text-xs text-muted-foreground">
                                                {index === 0 && stats ? 'Raw' : '--'}
                                            </span>
                                            <ArrowRight className="h-3 w-3 text-muted-foreground" />
                                            <span className="text-xs font-medium">
                                                {/* Show final count on last stage */}
                                                {index === staticStages.length - 1 && stats ? stats.entryCount : '--'}
                                            </span>
                                        </div>
                                        <span className="text-xs text-muted-foreground">
                                            Completed
                                        </span>
                                    </div>
                                    {index < staticStages.length - 1 && (
                                        <div className="mx-4 h-0.5 w-12 bg-border" />
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </CardContent>
            </Card>

            {/* Stage Details */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {staticStages.map((stage) => {
                    const Icon = stage.icon;
                    return (
                        <Card key={stage.id}>
                            <CardHeader className="pb-3">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10">
                                        <Icon className="h-5 w-5 text-accent" />
                                    </div>
                                    <div>
                                        <CardTitle className="text-base">{stage.name}</CardTitle>
                                        <CardDescription className="text-xs">
                                            {stage.description}
                                        </CardDescription>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-muted-foreground">Status</span>
                                    <Badge variant="outline" className="text-green-500 border-green-500/20">
                                        Completed
                                    </Badge>
                                </div>

                                <Separator />

                                {stage.id === 'compress' && stats && (
                                    <div className="space-y-2 text-xs">
                                        <div className="flex items-center justify-between">
                                            <span className="text-muted-foreground">Final Token Count</span>
                                            <span className="font-mono">{stats.tokenCount}</span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-muted-foreground">Total Entries</span>
                                            <span>{stats.entryCount}</span>
                                        </div>
                                    </div>
                                )}
                                {stage.id !== 'compress' && (
                                    <p className="text-xs text-muted-foreground italic">
                                        Detailed stage metrics not persisted.
                                    </p>
                                )}
                            </CardContent>
                        </Card>
                    );
                })}
            </div>
        </div>
    );
}
