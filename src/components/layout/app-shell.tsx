'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Briefcase,
  CheckSquare,
  ClipboardList,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Capability } from '@/lib/rbac/presets';
import { NetworkStatusBadge } from '@/components/layout/network-status';
import { OrgSwitcher } from '@/components/layout/org-switcher';
import { signOutAction } from '@/features/auth/actions';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  requiredCapability?: Capability;
}

interface AppShellProps {
  orgName: string;
  orgSlug: string;
  roleLabel: string;
  userName: string;
  organizations: Array<{ id: string; name: string; slug: string }>;
  capabilities: Capability[];
  children: React.ReactNode;
}

export function AppShell({
  orgName,
  orgSlug,
  roleLabel,
  userName,
  organizations,
  capabilities,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const capSet = new Set<Capability>(capabilities);

  const allNavItems: NavItem[] = [
    {
      label: 'Dashboard',
      href: `/org/${orgSlug}/dashboard`,
      icon: LayoutDashboard,
    },
    {
      label: 'People',
      href: `/org/${orgSlug}/people`,
      icon: Users,
      requiredCapability: 'people:read',
    },
    {
      label: 'Households',
      href: `/org/${orgSlug}/households`,
      icon: Home,
      requiredCapability: 'people:read',
    },
    {
      label: 'Cases',
      href: `/org/${orgSlug}/cases`,
      icon: Briefcase,
      requiredCapability: 'cases:read',
    },
    {
      label: 'Tasks',
      href: `/org/${orgSlug}/tasks`,
      icon: CheckSquare,
      requiredCapability: 'cases:read',
    },
    {
      label: 'Audit Log',
      href: `/org/${orgSlug}/audit`,
      icon: ClipboardList,
      requiredCapability: 'audit:read',
    },
    {
      label: 'Settings',
      href: `/org/${orgSlug}/settings`,
      icon: Settings,
      requiredCapability: 'org:manage_members',
    },
  ];

  const navItems = allNavItems.filter(
    (item) => !item.requiredCapability || capSet.has(item.requiredCapability),
  );

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--bg)] lg:flex-row">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 lg:hidden">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border)] text-[var(--fg)]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[var(--fg)]">{orgName}</p>
            <p className="truncate text-xs text-[var(--fg-muted)]">{roleLabel}</p>
          </div>
        </div>
        <NetworkStatusBadge />
      </header>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen ? (
        <nav
          id="mobile-navigation"
          aria-label="Mobile workspace navigation"
          className="border-b border-[var(--border)] bg-[var(--surface)] p-4 lg:hidden"
        >
          <div className="mb-4">
            <OrgSwitcher currentSlug={orgSlug} organizations={organizations} />
          </div>
          <ul className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      'flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium',
                      active
                        ? 'bg-teal-50 text-[var(--primary)]'
                        : 'text-[var(--fg)] hover:bg-[var(--surface-muted)]',
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 border-t border-slate-200 pt-4">
            <p className="mb-2 truncate text-xs text-[var(--fg-muted)]">{userName}</p>
            <form action={signOutAction}>
              <button
                type="submit"
                className="flex min-h-[44px] w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[var(--danger)] hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </form>
          </div>
        </nav>
      ) : null}

      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-e border-[var(--border)] bg-[var(--surface)] lg:flex">
        <div className="border-b border-slate-200 p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-base font-bold tracking-tight text-[var(--primary)]">
              AidBridge
            </span>
            <NetworkStatusBadge />
          </div>
          <OrgSwitcher currentSlug={orgSlug} organizations={organizations} />
          <p className="mt-2 truncate text-xs text-[var(--fg-muted)]">Role: {roleLabel}</p>
        </div>

        <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto p-3">
          <ul className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      'flex min-h-[42px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                      active
                        ? 'bg-teal-50 text-[var(--primary)]'
                        : 'text-[var(--fg)] hover:bg-[var(--surface-muted)]',
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-slate-200 p-4">
          <p className="mb-2 truncate text-xs font-medium text-[var(--fg)]">{userName}</p>
          <form action={signOutAction}>
            <button
              type="submit"
              className="flex min-h-[40px] w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[var(--fg-muted)] hover:bg-slate-100 hover:text-[var(--danger)]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content */}
      <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
