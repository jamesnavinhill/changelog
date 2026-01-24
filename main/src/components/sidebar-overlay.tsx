"use client";

import { useSidebar } from "@/context/sidebar-context";
import { cn } from "@/lib/utils";

export function SidebarOverlay() {
    const { isOpen, closeSidebar } = useSidebar();

    return (
        <div
            className={cn(
                "fixed inset-0 z-30 bg-black/50 transition-opacity duration-300 ease-in-out md:hidden",
                isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
            )}
            onClick={closeSidebar}
        />
    );
}
