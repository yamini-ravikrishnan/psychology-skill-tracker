import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Camera,
  CheckSquare,
  Feather,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Menu,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  UserCog,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getDisplayUsername } from '../../lib/authIdentity';
import { BloomingBrainSVG } from '../illustrations/AcademicMotifs';

interface NavGroup {
  title: string;
  items: { to: string; label: string; icon: LucideIcon }[];
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { profile, role, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const navGroups: NavGroup[] = [
    {
      title: role === 'professor' ? 'Review & Curriculum' : 'Study & Review',
      items: [
        { to: '/', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/syllabus', label: 'Syllabus', icon: BookOpen },
        {
          to: '/practicals',
          label: role === 'professor' ? 'Verification Queue' : 'Practicals',
          icon: CheckSquare,
        },
        { to: '/feedback', label: 'Feedback', icon: MessageSquareText },
      ],
    },
    {
      title: 'Journal & Milestones',
      items: [
        { to: '/logs', label: 'Daily Log', icon: Feather },
        { to: '/tasks', label: 'Custom Tasks', icon: ListTodo },
        { to: '/memories', label: 'Weekly Memories', icon: Camera },
        ...(role === 'student'
          ? [{ to: '/conservatory', label: 'Conservatory', icon: Sparkles }]
          : []),
      ],
    },
    {
      title: 'Insights & Account',
      items: [
        { to: '/analytics', label: 'Analytics & Audit', icon: BarChart3 },
        { to: '/profile', label: 'Profile Settings', icon: UserCog },
      ],
    },
  ];

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `group flex items-center gap-3 px-3 py-2 min-h-[38px] rounded-xl text-sm font-medium transition border ${
      isActive
        ? 'bg-forest text-white border-forest shadow-xs'
        : 'text-ink border-transparent hover:bg-white/80 hover:border-line'
    }`;

  const renderNavGroups = (onNavigate?: () => void) => (
    <nav className="space-y-4">
      {navGroups.map((group) => (
        <div key={group.title} className="space-y-1">
          <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
            {group.title}
          </p>
          <div className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={linkClass}
                  onClick={onNavigate}
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-sand' : 'text-moss group-hover:text-forest'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-ivory text-ink">
      {/* Mobile & Tablet Header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-[var(--bg-sidebar)]/95 backdrop-blur-xs border-b border-line">
        <div className="flex items-center gap-2.5 min-w-0">
          <BloomingBrainSVG className="w-9 h-9 shrink-0" />
          <div className="min-w-0">
            <p className="font-serif-academic text-lg font-bold text-forest truncate leading-tight">
              Psychology Skill Tracker
            </p>
            <p className="text-[11px] text-muted truncate">
              {profile?.full_name} • {getDisplayUsername(profile)}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="p-2.5 min-w-[42px] min-h-[42px] flex items-center justify-center rounded-xl border border-line bg-card text-forest shadow-2xs"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-[#1F3D2E]/35 backdrop-blur-xs"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] h-full bg-[var(--bg-sidebar)] border-r border-line p-4 flex flex-col justify-between overflow-y-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-sage-mist/60">
                <span className="font-serif-academic text-xl font-bold text-forest">
                  Library Index
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="p-2 rounded-lg hover:bg-white/70 text-ink"
                  aria-label="Close navigation menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {renderNavGroups(() => setMobileOpen(false))}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-6 min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-xl border border-[var(--status-danger-border)] text-[var(--status-danger-text)] bg-card text-sm font-medium hover:bg-[var(--status-danger-bg)]"
            >
              <LogOut className="w-4 h-4" />
              Sign Out Securely
            </button>
          </aside>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between bg-[var(--bg-sidebar)] border-r border-line px-4 py-5 sticky top-0 h-screen overflow-y-auto">
        <div>
          <div className="flex items-center gap-3 pb-4 mb-4 border-b border-sage-mist/60">
            <BloomingBrainSVG className="w-10 h-10 shrink-0" />
            <div className="min-w-0">
              <h1 className="font-serif-academic text-lg font-bold text-forest leading-tight">
                Psychology Skill Tracker
              </h1>
              <p className="text-[10px] uppercase tracking-[0.16em] text-moss font-semibold mt-0.5">
                Academic Journal
              </p>
            </div>
          </div>

          <div className="mb-4 px-3 py-2.5 rounded-xl bg-card border border-line shadow-2xs">
            <div className="flex items-center gap-1.5 mb-0.5">
              <ShieldCheck className="w-3.5 h-3.5 text-moss shrink-0" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-forest">
                {role === 'professor' ? 'Professor Reviewer' : 'Student Account'}
              </span>
            </div>
            <p className="font-medium text-sm text-ink truncate">{profile?.full_name}</p>
            <p className="text-xs text-muted truncate">{getDisplayUsername(profile)}</p>
          </div>

          {renderNavGroups()}
        </div>

        <div className="pt-4 mt-4 border-t border-sage-mist/60 space-y-2.5">
          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[40px] flex items-center justify-center gap-2 w-full py-2 px-3 rounded-xl border border-[var(--status-danger-border)] text-[var(--status-danger-text)] bg-card text-sm font-medium hover:bg-[var(--status-danger-bg)] transition"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-6">
          {children}
        </div>
      </main>
    </div>
  );
}
