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
import { useAuth } from '../../contexts/AuthContext';
import { getDisplayUsername } from '../../lib/authIdentity';
import { BloomingBrainSVG } from '../illustrations/AcademicMotifs';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { profile, role, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/syllabus', label: 'Syllabus (6 Foundations)', icon: BookOpen },
    {
      to: '/practicals',
      label: role === 'professor' ? 'Verification Queue' : 'Practicals & Double Check',
      icon: CheckSquare,
    },
    { to: '/logs', label: 'Daily Learning Log', icon: Feather },
    { to: '/tasks', label: 'Custom Tasks', icon: ListTodo },
    { to: '/feedback', label: 'Feedback & Clarifications', icon: MessageSquareText },
    { to: '/memories', label: 'Capture & There You Are!', icon: Camera },
    ...(role === 'student'
      ? [{ to: '/conservatory', label: 'Conservatory & Wins', icon: Sparkles }]
      : []),
    { to: '/analytics', label: 'Analytics & Audit Trail', icon: BarChart3 },
    { to: '/profile', label: 'Profile Settings', icon: UserCog },
  ];

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3.5 py-2.5 min-h-[42px] rounded-xl text-sm font-medium transition border ${
      isActive
        ? 'bg-[#1C3329] text-[#F5EFE4] border-[#C9A45C]/65 shadow-sm'
        : 'text-[#D5C9B4] border-transparent hover:bg-[#241C17] hover:text-[#F5EFE4] hover:border-[#42342B]'
    }`;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#14100D] text-[#F5EFE4]">
      {/* Mobile & Tablet Header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-[#1A1411]/95 backdrop-blur-xs border-b border-[#42342B]">
        <div className="flex items-center gap-2.5 min-w-0">
          <BloomingBrainSVG className="w-9 h-9 shrink-0" />
          <div className="min-w-0">
            <p className="font-serif-academic text-lg font-bold text-[#F5EFE4] truncate leading-tight">
              Psychology Skill Tracker
            </p>
            <p className="text-[11px] text-[#C9A45C] truncate">
              {profile?.full_name} • {getDisplayUsername(profile)}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="p-2.5 min-w-[42px] min-h-[42px] flex items-center justify-center rounded-xl border border-[#42342B] bg-[#241C17] text-[#F5EFE4]"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/70 backdrop-blur-xs"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] h-full bg-[#1A1411] border-r border-[#42342B] p-4 flex flex-col justify-between overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#42342B]">
                <span className="font-serif-academic text-xl font-bold text-[#F5EFE4]">
                  Library Index
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="p-2 rounded-lg hover:bg-[#241C17] text-[#D5C9B4]"
                  aria-label="Close navigation menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="space-y-1.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/'}
                      className={linkClass}
                      onClick={() => setMobileOpen(false)}
                    >
                      <Icon className="w-4 h-4 shrink-0 text-[#C9A45C]" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-6 min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-xl border border-[#D49A9A]/60 text-[#F6C8CA] bg-[#3F1F22] text-sm font-medium hover:bg-[#4E262A]"
            >
              <LogOut className="w-4 h-4" />
              Sign Out Securely
            </button>
          </aside>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:shrink-0 lg:flex-col lg:justify-between bg-[#1A1411] border-r border-[#42342B] p-5 sticky top-0 h-screen overflow-y-auto">
        <div>
          <div className="flex items-center gap-3 pb-5 mb-5 border-b border-[#42342B]">
            <BloomingBrainSVG className="w-12 h-12 shrink-0" />
            <div className="min-w-0">
              <h1 className="font-serif-academic text-xl font-bold text-[#F5EFE4] leading-tight">
                Psychology Skill Tracker
              </h1>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#C9A45C] font-semibold mt-0.5">
                Academic Journal
              </p>
            </div>
          </div>

          <div className="mb-5 p-3.5 rounded-2xl bg-[#14241D] border border-[#2D4B3D]">
            <div className="flex items-center gap-2 mb-1">
              <ShieldCheck className="w-4 h-4 text-[#87A88D] shrink-0" />
              <span className="text-xs font-semibold uppercase tracking-wider text-[#87A88D]">
                {role === 'professor' ? 'Professor Reviewer' : 'Student Account'}
              </span>
            </div>
            <p className="font-medium text-sm text-[#F5EFE4] truncate">{profile?.full_name}</p>
            <p className="text-xs text-[#C9A45C] truncate">{getDisplayUsername(profile)}</p>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink key={item.to} to={item.to} end={item.to === '/'} className={linkClass}>
                  <Icon className="w-4 h-4 shrink-0 text-[#C9A45C]" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="pt-5 mt-5 border-t border-[#42342B] space-y-3">
          <p className="text-[11px] text-[#C9A45C]/85 italic font-serif-academic text-center">
            &ldquo;Knowledge is power.&rdquo;
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[42px] flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-xl border border-[#D49A9A]/50 text-[#F6C8CA] bg-[#331B1D] text-sm font-medium hover:bg-[#442326] transition"
          >
            <LogOut className="w-4 h-4" />
            Sign Out Securely
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-6 lg:py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
