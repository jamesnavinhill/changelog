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
import { Switch } from "@/components/ui/switch";
import {
    Globe,
    Code,
    FlaskConical,
    Building2,
    Heart,
    Landmark,
    CheckCircle2,
    XCircle,
    Clock,
    Loader2,
} from "lucide-react";

interface SourceDefinition {
    name: string;
    displayName: string;
    domain: string;
    enabled: boolean;
    baseUrl: string;
    rateLimit: number;
}

interface SourcesResponse {
    sources: SourceDefinition[];
    count: number;
}

interface PipelineStats {
    activeSources: string[]; // Lowercase source names
    generatedAt: string;
}

const domainIcons: Record<string, React.ElementType> = {
    tech: Code,
    science: FlaskConical,
    business: Building2,
    health: Heart,
    politics: Landmark,
};

const domainColors: Record<string, string> = {
    tech: "bg-blue-500/10 text-blue-500",
    science: "bg-purple-500/10 text-purple-500",
    business: "bg-green-500/10 text-green-500",
    health: "bg-red-500/10 text-red-500",
    politics: "bg-amber-500/10 text-amber-500",
};

function formatTimeAgo(date: string): string {
    const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
}

export default function SourcesPage() {
    const [sources, setSources] = useState<SourceDefinition[]>([]);
    const [stats, setStats] = useState<PipelineStats | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            try {
                // Fetch config and stats in parallel
                const [sourcesRes, statsRes] = await Promise.all([
                    fetch('/api/config/sources'),
                    fetch('/api/pipeline/latest')
                ]);

                if (sourcesRes.ok) {
                    const data: SourcesResponse = await sourcesRes.json();
                    setSources(data.sources);
                }

                if (statsRes.ok) {
                    const data: PipelineStats = await statsRes.json();
                    setStats(data);
                }
            } catch (error) {
                console.error("Failed to load sources data:", error);
            } finally {
                setLoading(false);
            }
        }
        fetchData();
    }, []);

    const getSourceStatus = (source: SourceDefinition) => {
        if (!stats) return { status: 'unknown', label: 'Unknown', icon: Clock, color: 'text-muted-foreground' };

        // Check if source name (or display name) is in activeSources (which are lowercase)
        const isActive = stats.activeSources.some(s =>
            s.includes(source.name.toLowerCase()) ||
            s.includes(source.displayName.toLowerCase())
        );

        if (isActive) {
            return { status: 'success', label: 'Healthy', icon: CheckCircle2, color: 'text-green-500' };
        }

        // If not found in latest run but enabled, it might be idle or failed silently
        return { status: 'idle', label: 'Idle / No Data', icon: Clock, color: 'text-muted-foreground' };
    };

    if (loading) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    const healthyCount = sources.filter(s => getSourceStatus(s).status === 'success').length;
    // We don't have explicit errors yet, so we count anything not success as potential 'issues' if we wanted, 
    // but for now let's just show healthy vs total.

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Sources</h1>
                    <p className="text-muted-foreground">
                        Manage and monitor your data source adapters
                    </p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                        <span>{healthyCount} active in last run</span>
                    </div>
                </div>
            </div>

            {/* Sources Grid */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {sources.map((source) => {
                    const DomainIcon = domainIcons[source.domain] || Globe;
                    const colorClass = domainColors[source.domain] || "bg-muted text-muted-foreground";
                    const status = getSourceStatus(source);
                    const StatusIcon = status.icon;

                    return (
                        <Card key={source.name} className="relative">
                            <CardHeader className="pb-3">
                                <div className="flex items-start justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${colorClass}`}>
                                            <DomainIcon className="h-5 w-5" />
                                        </div>
                                        <div>
                                            <CardTitle className="text-base">{source.displayName}</CardTitle>
                                            <CardDescription className="text-xs">
                                                {source.name}
                                            </CardDescription>
                                        </div>
                                    </div>
                                    <Switch checked={source.enabled} disabled title="Configuration is read-only" />
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-muted-foreground">Status</span>
                                    <div className="flex items-center gap-1.5">
                                        <StatusIcon className={`h-3.5 w-3.5 ${status.color}`} />
                                        <span className={status.color}>{status.label}</span>
                                    </div>
                                </div>
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-muted-foreground">Last fetch</span>
                                    <div className="flex items-center gap-1.5">
                                        <Clock className="h-3.5 w-3.5" />
                                        <span>
                                            {stats?.generatedAt ? formatTimeAgo(stats.generatedAt) : '--'}
                                        </span>
                                    </div>
                                </div>
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-muted-foreground">Rate limit</span>
                                    <span>{source.rateLimit}/min</span>
                                </div>
                                <div className="pt-2">
                                    <Badge variant="outline" className="capitalize">
                                        {source.domain}
                                    </Badge>
                                </div>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>
        </div>
    );
}
