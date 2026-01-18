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
import {
  Activity,
  Rss,
  FileText,
  Zap,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";

interface PipelineStats {
  status: string;
  generatedAt: string;
  duration: number;
  entryCount: number;
  tokenCount: number;
  domains: Record<string, number>;
  importance: Record<string, number>;
  activeSources: string[];
  avgQuality: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<PipelineStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch('/api/pipeline/latest');
        if (!res.ok) {
          throw new Error('Failed to fetch pipeline stats');
        }
        const data = await res.json();
        setStats(data);
      } catch (err) {
        console.error(err);
        setError('Could not load dashboard data. Please try again later.');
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

  if (error || !stats) {
    return (
      <div className="flex flex-col items-center justify-center space-y-4 pt-12">
        <AlertCircle className="h-10 w-10 text-destructive" />
        <p className="text-muted-foreground">{error || 'No data available'}</p>
      </div>
    );
  }

  // Calculate some derived metrics
  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    return `${hours}h ago`;
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Monitor your changelog pipeline health and metrics
        </p>
      </div>

      {/* Top Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Pipeline Status */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pipeline Status</CardTitle>
            {stats.status === "success" ? (
              <CheckCircle2 className="h-4 w-4 text-green-500" />
            ) : (
              <AlertCircle className="h-4 w-4 text-destructive" />
            )}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold capitalize">{stats.status}</div>
            <p className="text-xs text-muted-foreground">
              Last run {timeAgo(stats.generatedAt)}
            </p>
          </CardContent>
        </Card>

        {/* Sources */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Sources</CardTitle>
            <Rss className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.activeSources.length}
            </div>
            <p className="text-xs text-muted-foreground">
              Sources contributing to latest run
            </p>
          </CardContent>
        </Card>

        {/* Entries */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Entries</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.entryCount}</div>
            <p className="text-xs text-muted-foreground">
              {stats.importance?.major || 0} major, {stats.importance?.notable || 0} notable
            </p>
          </CardContent>
        </Card>

        {/* Token Budget */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Token Usage</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {(stats.tokenCount / 1000).toFixed(1)}k
            </div>
            <p className="text-xs text-muted-foreground">
              Total tokens in latest generation
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Section */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Domain Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Entries by Domain</CardTitle>
            <CardDescription>Distribution across content domains</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(stats.domains || {}).map(([domain, count]) => (
                <div key={domain} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="capitalize">
                      {domain}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-2 rounded-full bg-muted">
                      <div
                        className="h-2 rounded-full bg-accent"
                        style={{
                          width: `${(count / stats.entryCount) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="w-8 text-sm text-muted-foreground text-right">
                      {count}
                    </span>
                  </div>
                </div>
              ))}
              {Object.keys(stats.domains || {}).length === 0 && (
                <p className="text-sm text-muted-foreground italic">No entries found.</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest pipeline executions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-500/10">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">Pipeline completed</p>
                  <p className="text-xs text-muted-foreground">
                    {stats.entryCount} entries generated
                  </p>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  <span>{timeAgo(stats.generatedAt)}</span>
                </div>
              </div>
              {/* Placeholder for now as we don't have historical run data */}
              <div className="flex items-center gap-3 opacity-50">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                  <Activity className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">Previous run</p>
                  <p className="text-xs text-muted-foreground">
                    --
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
