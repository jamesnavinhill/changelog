'use client';

import { useEffect, useState, useMemo } from 'react';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Search, ExternalLink, Loader2 } from "lucide-react";

interface ChangelogEntry {
    id: string;
    title: string;
    summary: string;
    domain: string;
    importance: string;
    category: string;
    qualityScore: number;
    sourceName: string;
    sourceUrl: string;
    publishedAt: string;
}

const importanceColors: Record<string, string> = {
    major: "bg-red-500/10 text-red-500 border-red-500/20",
    notable: "bg-amber-500/10 text-amber-500 border-amber-500/20",
    brief: "bg-muted text-muted-foreground",
};

const domainColors: Record<string, string> = {
    tech: "bg-blue-500/10 text-blue-500 border-blue-500/20",
    science: "bg-purple-500/10 text-purple-500 border-purple-500/20",
    business: "bg-green-500/10 text-green-500 border-green-500/20",
    health: "bg-red-500/10 text-red-500 border-red-500/20",
    politics: "bg-amber-500/10 text-amber-500 border-amber-500/20",
};

function formatTimeAgo(date: string): string {
    const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
}

export default function EntriesPage() {
    const [entries, setEntries] = useState<ChangelogEntry[]>([]);
    const [loading, setLoading] = useState(true);

    // Filter states
    const [searchQuery, setSearchQuery] = useState("");
    const [domainFilter, setDomainFilter] = useState("all");
    const [importanceFilter, setImportanceFilter] = useState("all");
    const [qualityFilter, setQualityFilter] = useState("all");

    useEffect(() => {
        async function fetchEntries() {
            try {
                // Fetch all entries for client-side filtering
                const res = await fetch('/api/changelog?limit=1000');
                if (!res.ok) throw new Error('Failed to fetch entries');
                const data = await res.json();
                setEntries(data.entries || []);
            } catch (error) {
                console.error("Failed to load entries:", error);
            } finally {
                setLoading(false);
            }
        }
        fetchEntries();
    }, []);

    const filteredEntries = useMemo(() => {
        return entries.filter(entry => {
            // Search text
            if (searchQuery) {
                const query = searchQuery.toLowerCase();
                const matchTitle = entry.title.toLowerCase().includes(query);
                const matchSummary = entry.summary.toLowerCase().includes(query);
                if (!matchTitle && !matchSummary) return false;
            }

            // Domain
            if (domainFilter !== "all" && entry.domain !== domainFilter) return false;

            // Importance
            if (importanceFilter !== "all" && entry.importance !== importanceFilter) return false;

            // Quality
            if (qualityFilter !== "all") {
                const minScore = parseInt(qualityFilter);
                if (entry.qualityScore < minScore) return false;
            }

            return true;
        });
    }, [entries, searchQuery, domainFilter, importanceFilter, qualityFilter]);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Entries</h1>
                <p className="text-muted-foreground">
                    Browse and search changelog entries
                </p>
            </div>

            {/* Filters */}
            <Card>
                <CardContent className="pt-6">
                    <div className="flex flex-wrap items-center gap-4">
                        <div className="relative flex-1 min-w-[200px]">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Search entries..."
                                className="pl-9"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <Select value={domainFilter} onValueChange={setDomainFilter}>
                            <SelectTrigger className="w-[140px]">
                                <SelectValue placeholder="Domain" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Domains</SelectItem>
                                <SelectItem value="tech">Tech</SelectItem>
                                <SelectItem value="science">Science</SelectItem>
                                <SelectItem value="business">Business</SelectItem>
                                <SelectItem value="health">Health</SelectItem>
                                <SelectItem value="politics">Politics</SelectItem>
                            </SelectContent>
                        </Select>
                        <Select value={importanceFilter} onValueChange={setImportanceFilter}>
                            <SelectTrigger className="w-[140px]">
                                <SelectValue placeholder="Importance" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All</SelectItem>
                                <SelectItem value="major">Major</SelectItem>
                                <SelectItem value="notable">Notable</SelectItem>
                                <SelectItem value="brief">Brief</SelectItem>
                            </SelectContent>
                        </Select>
                        <Select value={qualityFilter} onValueChange={setQualityFilter}>
                            <SelectTrigger className="w-[140px]">
                                <SelectValue placeholder="Quality" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Scores</SelectItem>
                                <SelectItem value="90">90+</SelectItem>
                                <SelectItem value="80">80+</SelectItem>
                                <SelectItem value="70">70+</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </CardContent>
            </Card>

            {/* Entries Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Recent Entries</CardTitle>
                    <CardDescription>
                        {loading ? "Loading..." : `${filteredEntries.length} entries found`}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="flex justify-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[400px]">Title</TableHead>
                                    <TableHead>Domain</TableHead>
                                    <TableHead>Importance</TableHead>
                                    <TableHead>Quality</TableHead>
                                    <TableHead>Source</TableHead>
                                    <TableHead className="text-right">Time</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredEntries.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-24 text-center">
                                            No entries found.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredEntries.map((entry) => (
                                        <TableRow key={entry.id}>
                                            <TableCell>
                                                <div>
                                                    <p className="font-medium line-clamp-1">{entry.title}</p>
                                                    <p className="text-xs text-muted-foreground line-clamp-1">
                                                        {entry.summary}
                                                    </p>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className={`capitalize ${domainColors[entry.domain] || 'bg-muted'}`}>
                                                    {entry.domain}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className={`capitalize ${importanceColors[entry.importance] || 'bg-muted'}`}>
                                                    {entry.importance}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <div className="h-2 w-12 rounded-full bg-muted">
                                                        <div
                                                            className="h-2 rounded-full bg-accent"
                                                            style={{ width: `${entry.qualityScore}%` }}
                                                        />
                                                    </div>
                                                    <span className="text-xs text-muted-foreground">
                                                        {entry.qualityScore}
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <a
                                                    href={entry.sourceUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="flex items-center gap-1 text-sm hover:underline"
                                                >
                                                    {entry.sourceName}
                                                    <ExternalLink className="h-3 w-3" />
                                                </a>
                                            </TableCell>
                                            <TableCell className="text-right text-sm text-muted-foreground">
                                                {formatTimeAgo(entry.publishedAt)}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
