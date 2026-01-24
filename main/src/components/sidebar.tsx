"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    LayoutDashboard,
    Rss,
    GitBranch,
    FileText,
    Settings,
    Zap,
    ChevronLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";
import { useSidebar } from "@/context/sidebar-context";
import { Button } from "./ui/button";

const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/sources", label: "Sources", icon: Rss },
    { href: "/pipeline", label: "Pipeline", icon: GitBranch },
    { href: "/entries", label: "Entries", icon: FileText },
    { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
    const pathname = usePathname();
    const { isOpen, closeSidebar } = useSidebar();

    return (
        <aside
            className={cn(
                "fixed left-0 top-0 z-40 flex h-screen w-64 flex-col border-r border-border bg-sidebar transition-transform duration-300 ease-in-out",
                isOpen ? "translate-x-0" : "-translate-x-full",
                "md:translate-x-0"
            )}
        >
            {/* Logo */}
            <div className="flex h-16 items-center gap-2 border-b border-sidebar-border px-6">
                <Zap className="h-5 w-5 text-accent" />
                <span className="text-lg font-semibold tracking-tight">Changelog</span>
                <span className="ml-auto text-xs text-muted-foreground">DX</span>
                <Button
                    variant="ghost"
                    size="icon"
                    className="md:hidden ml-2"
                    onClick={closeSidebar}
                >
                    <ChevronLeft className="h-6 w-6" />
                    <span className="sr-only">Close sidebar</span>
                </Button>
            </div>

            {/* Navigation */}
            <nav className="flex-1 space-y-1 px-3 py-4">
                {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                                isActive
                                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                            )}
                        >
                            <Icon className="h-4 w-4" />
                            {item.label}
                        </Link>
                    );
                })}
            </nav>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-sidebar-border px-4 py-3">
                <span className="text-xs text-muted-foreground">v1.0.0</span>
                <ThemeToggle />
            </div>
        </aside>
    );
}
