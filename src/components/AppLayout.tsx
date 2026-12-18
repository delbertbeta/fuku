"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import {
  CalendarDays,
  ChevronRight,
  Layers,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Shirt,
} from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "@/components/ui/brand-mark";
import { AnimatedThemeToggler } from "@/components/magicui/animated-theme-toggler";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: typeof Shirt;
}

const NAV_ITEMS: NavItem[] = [
  { id: "clothing", label: "衣物", path: "/clothing", icon: Shirt },
  { id: "outfits", label: "穿搭", path: "/outfits", icon: Layers },
  { id: "calendar", label: "日历", path: "/calendar", icon: CalendarDays },
  { id: "settings", label: "设置", path: "/settings", icon: Settings },
];

const PUBLIC_ROUTES = ["/login"];

interface BreadcrumbSegment {
  label: string;
  href?: string;
}

function getBreadcrumbs(pathname: string): BreadcrumbSegment[] {
  if (pathname.startsWith("/clothing")) {
    if (pathname === "/clothing/new") {
      return [{ label: "衣物", href: "/clothing" }, { label: "添加服装" }];
    }
    if (pathname !== "/clothing") {
      return [{ label: "衣物", href: "/clothing" }, { label: "编辑服装" }];
    }
    return [{ label: "衣物" }];
  }
  if (pathname.startsWith("/outfits")) {
    if (pathname === "/outfits/new") {
      return [{ label: "穿搭", href: "/outfits" }, { label: "创建穿搭" }];
    }
    if (pathname !== "/outfits") {
      return [{ label: "穿搭", href: "/outfits" }, { label: "编辑穿搭" }];
    }
    return [{ label: "穿搭" }];
  }
  if (pathname.startsWith("/calendar")) {
    return [{ label: "日历" }];
  }
  if (pathname.startsWith("/settings")) {
    return [{ label: "设置" }];
  }
  return [{ label: "衣物" }];
}

function getInitial(email?: string): string {
  if (!email) return "F";
  return email.trim().charAt(0).toUpperCase() || "F";
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const reduceMotion = useReducedMotion();

  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState<{ id: number; email: string } | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const isPublicRoute = PUBLIC_ROUTES.some((route) =>
    pathname.startsWith(route)
  );

  useEffect(() => {
    if (isPublicRoute) return;
    let active = true;
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.user) {
          setUser(data.user);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isPublicRoute]);

  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  const breadcrumbs = useMemo(() => getBreadcrumbs(pathname), [pathname]);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      toast.error("退出登录失败，请重试");
      return;
    }
    window.location.href = "/login?logged_out=1";
  };

  if (isPublicRoute) {
    return <div className="min-h-dvh">{children}</div>;
  }

  const displayName = user?.email ? user.email.split("@")[0] : "账户";
  const initial = getInitial(user?.email);

  return (
    <div className="flex min-h-dvh bg-sidebar text-foreground lg:h-dvh lg:overflow-hidden">
      {/* Desktop collapsible sidebar */}
      <aside
        className={cn(
          "hidden h-full shrink-0 flex-col bg-sidebar transition-[width] duration-200 ease-[var(--ease-out)] lg:flex",
          collapsed ? "w-16" : "w-60"
        )}
      >
        <div
          className={cn(
            "flex h-14 shrink-0 items-center pt-1",
            collapsed ? "justify-center px-2" : "justify-between px-4"
          )}
        >
          <Link
            href="/clothing"
            className="flex min-w-0 items-center rounded-md focus-visible:outline-none"
            aria-label="Fuku 首页"
          >
            <BrandMark showText={!collapsed} size="sm" />
          </Link>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="收起侧边栏"
              title="收起侧边栏"
              className="pressable inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-background/80 hover:text-foreground dark:hover:bg-zinc-800/70"
            >
              <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} />
            </button>
          )}
        </div>

        <nav aria-label="主导航" className="flex-1 overflow-y-auto px-2.5 py-2">
          <div className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = pathname.startsWith(item.path);
              const Icon = item.icon;
              const linkEl = (
                <Link
                  key={item.id}
                  href={item.path}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "pressable relative flex h-9 items-center rounded-lg text-sm font-medium",
                    collapsed ? "justify-center px-0" : "gap-2.5 px-3",
                    active
                      ? "text-foreground"
                      : "text-muted-foreground hover:bg-background/60 hover:text-foreground dark:hover:bg-zinc-800/40"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebar-active"
                      aria-hidden="true"
                      transition={{
                        type: "spring",
                        duration: reduceMotion ? 0.01 : 0.32,
                        bounce: 0.14,
                      }}
                      className="absolute inset-0 rounded-lg border border-border/60 bg-background shadow-xs dark:bg-zinc-800/80"
                    />
                  )}
                  <Icon
                    className={cn(
                      "relative z-10 h-4 w-4 shrink-0",
                      active ? "text-foreground" : "text-muted-foreground"
                    )}
                    strokeWidth={1.85}
                  />
                  {!collapsed && (
                    <span className="relative z-10 truncate">{item.label}</span>
                  )}
                </Link>
              );

              if (collapsed) {
                return (
                  <Tooltip key={item.id}>
                    <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
                    <TooltipContent side="right">{item.label}</TooltipContent>
                  </Tooltip>
                );
              }
              return linkEl;
            })}
          </div>
        </nav>

        {collapsed ? (
          <div className="flex shrink-0 flex-col items-center gap-2 p-2.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => setCollapsed(false)}
                  aria-label="展开侧边栏"
                  className="pressable inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground hover:bg-background/80 hover:text-foreground dark:hover:bg-zinc-800/70"
                >
                  <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">展开侧边栏</TooltipContent>
            </Tooltip>
          </div>
        ) : (
          <div className="shrink-0 p-2.5">
            <Link
              href="/settings"
              className="group flex items-center gap-2.5 rounded-xl border border-border/60 bg-background/80 p-2.5 shadow-xs transition-colors hover:bg-background dark:bg-zinc-900/60 dark:hover:bg-zinc-900"
            >
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-foreground ring-1 ring-border">
                {initial}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-foreground">
                  {displayName}
                </p>
                {user?.email && (
                  <p className="truncate text-[11px] text-muted-foreground">
                    {user.email}
                  </p>
                )}
              </div>
            </Link>
          </div>
        )}
      </aside>

      {/* Elevated inset main panel */}
      <div className="flex min-w-0 flex-1 flex-col bg-background lg:my-2 lg:mr-2 lg:h-[calc(100dvh-1rem)] lg:overflow-hidden lg:rounded-2xl lg:border lg:border-border lg:shadow-xs">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6 lg:static lg:bg-background lg:px-8 lg:backdrop-blur-none">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/clothing"
              className="flex shrink-0 items-center lg:hidden"
              aria-label="Fuku 首页"
            >
              <BrandMark showText size="sm" />
            </Link>

            <nav
              aria-label="面包屑"
              className="hidden min-w-0 items-center gap-1.5 text-sm lg:flex"
            >
              <Link
                href="/clothing"
                className="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
              >
                Fuku
              </Link>
              <span
                aria-hidden="true"
                className="shrink-0 text-muted-foreground/40 select-none"
              >
                /
              </span>
              {breadcrumbs.map((seg, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <div
                    key={`${seg.label}-${idx}`}
                    className="flex min-w-0 items-center gap-1.5"
                  >
                    {idx > 0 && (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50" />
                    )}
                    {isLast || !seg.href ? (
                      <span className="truncate font-medium text-foreground">
                        {seg.label}
                      </span>
                    ) : (
                      <Link
                        href={seg.href}
                        className="truncate text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {seg.label}
                      </Link>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <AnimatedThemeToggler />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="账户菜单"
                  className="pressable inline-flex cursor-pointer items-center gap-2 rounded-full border border-transparent py-0.5 pl-0.5 pr-1.5 text-left hover:border-border hover:bg-secondary/60"
                >
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-foreground ring-1 ring-border">
                    {initial}
                  </span>
                  <span className="hidden max-w-32 truncate text-sm font-medium text-foreground sm:inline">
                    {displayName}
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-0.5">
                    <p className="truncate text-sm font-medium text-foreground">
                      {displayName}
                    </p>
                    {user?.email && (
                      <p className="truncate font-mono text-xs text-muted-foreground">
                        {user.email}
                      </p>
                    )}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => router.push("/settings")}>
                  <Settings className="h-4 w-4" />
                  <span>分类设置</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  destructive
                  onSelect={() => {
                    void handleLogout();
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  <span>退出登录</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <div
          ref={scrollContainerRef}
          className="flex flex-1 flex-col lg:min-h-0 lg:overflow-y-auto"
        >
          <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 pb-24 sm:px-6 sm:py-8 lg:px-8 lg:pb-8">
            {children}
          </main>
        </div>
      </div>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="底部导航"
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-border bg-background/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div className="grid h-14 grid-cols-4">
          {NAV_ITEMS.map((item) => {
            const active = pathname.startsWith(item.path);
            const Icon = item.icon;
            return (
              <Link
                key={item.id}
                href={item.path}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "pressable flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors",
                  active
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon
                  className="h-5 w-5"
                  strokeWidth={active ? 2.1 : 1.75}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
