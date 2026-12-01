import React, { useState, useEffect, useRef, useCallback } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  UtensilsCrossed,
  FolderTree,
  QrCode,
  Sparkles,
  Settings,
  LogOut,
  Menu as MenuIcon,
  X,
  ExternalLink,
  Star,
  Bot,
  History,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/menu', label: 'Menu Items', icon: UtensilsCrossed },
  { to: '/categories', label: 'Categories', icon: FolderTree },
  { to: '/tables', label: 'Tables & QR Codes', icon: QrCode },
  { to: '/specials', label: "Today's Specials", icon: Sparkles },
  { to: '/ratings', label: 'Customer Ratings', icon: Star },
  { to: '/ai-assistant', label: 'AI Assistant', icon: Bot },
  { to: '/activity', label: 'Activity History', icon: History },
  { to: '/settings', label: 'Restaurant Settings', icon: Settings },
];

export const AdminLayout = () => {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const drawerRef = useRef(null);
  const hamburgerRef = useRef(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const previousPathRef = useRef(location.pathname);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const closeDrawer = useCallback(() => {
    setMobileMenuOpen(false);
  }, []);

  // Close drawer on route change
  useEffect(() => {
    if (previousPathRef.current !== location.pathname && mobileMenuOpen) {
      setMobileMenuOpen(false);
    }
    previousPathRef.current = location.pathname;
  }, [location.pathname, mobileMenuOpen]);

  // Focus management: trap focus in drawer, return focus to hamburger on close
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const previousFocus = document.activeElement;
    const firstFocusable = drawerRef.current?.querySelector(
      'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
    );
    const lastFocusable = drawerRef.current?.querySelectorAll(
      'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
    );
    const last = lastFocusable ? lastFocusable[lastFocusable.length - 1] : null;

    if (firstFocusable) firstFocusable.focus();

    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMobileMenuOpen(false);
        return;
      }
      if (e.key !== 'Tab') return;
      const focusables = drawerRef.current?.querySelectorAll(
        'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
      );
      if (!focusables || focusables.length === 0) return;
      const first = focusables[0];
      const lastEl = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
      hamburgerRef.current?.focus();
    };
  }, [mobileMenuOpen]);

  // Get current page title
  const getPageTitle = () => {
    const path = location.pathname;
    const titleMap = {
      '/': 'Dashboard',
      '/menu': 'Menu Items',
      '/categories': 'Categories',
      '/tables': 'Tables & QR Codes',
      '/specials': "Today's Specials",
      '/ratings': 'Customer Ratings',
      '/ai-assistant': 'AI Assistant',
      '/activity': 'Activity History',
      '/settings': 'Restaurant Settings',
    };
    return titleMap[path] || 'Admin';
  };

  return (
    <div className="min-h-screen flex bg-[#F8F5F1] relative">
      {/* ==================== DESKTOP SIDEBAR (lg+ only) ==================== */}
      <aside
        className="hidden lg:flex flex-col w-64 bg-[#49352F] border-r border-[#62483F] shrink-0 flex-shrink-0"
      >
        <div className="p-6 border-b border-[#62483F]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#F47732] text-white flex items-center justify-center font-bold text-lg shadow-md shadow-[#F47732]/20">
              Q
            </div>
            <div>
              <h1 className="font-serif font-bold text-lg text-[#FFFFFF] leading-tight">
                Qissa Admin
              </h1>
              <span className="text-[11px] text-[#FFFFFF] font-medium">Management Portal</span>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-[#F47732] text-white shadow-md shadow-[#F47732]/20'
                      : 'text-[#FFFFFF] hover:bg-[#62483F] hover:text-[#FFFFFF]'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#62483F] space-y-3">
          <a
            href={import.meta.env.VITE_PUBLIC_MENU_URL || 'https://qissa-arabic-restaurant.vercel.app'}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between p-3 rounded-2xl bg-[#62483F] hover:bg-[#5C4238] text-[#F47732] text-xs font-semibold border border-[#62483F] transition-colors"
          >
            <span>Live Customer Menu</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-full bg-[#252321] text-white flex items-center justify-center text-xs font-bold uppercase shrink-0">
                {admin?.username?.[0] || 'A'}
              </div>
              <div className="truncate">
                <p className="text-xs font-bold text-[#FFFFFF] truncate">{admin?.username}</p>
                <span className="text-[10px] text-[#FFFFFF] capitalize">{admin?.role}</span>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-[#FFFFFF] hover:text-[#FFFFFF] rounded-xl hover:bg-[#62483F] transition-colors"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ==================== MOBILE TOP BAR (under lg) ==================== */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-[50] bg-[#49352F] text-white shrink-0" style={{ height: '56px', paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="flex items-center justify-between h-full px-4">
          <button
            ref={hamburgerRef}
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-drawer"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#F47732] bg-[#F47732]/20 text-white transition-colors hover:bg-[#F47732]/30"
          >
            <MenuIcon className="w-6 h-6" />
          </button>
          <h1 className="font-serif font-bold text-sm text-[#FFFFFF] flex-1 truncate text-center lg:hidden">
            {getPageTitle()}
          </h1>
          <button
            onClick={handleLogout}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#F47732] bg-[#F47732]/20 text-white transition-colors hover:bg-[#F47732]/30"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* ==================== MOBILE OVERLAY ==================== */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-[49] bg-black/50 backdrop-blur-sm"
          onClick={closeDrawer}
          aria-hidden="true"
        />
      )}

      {/* ==================== MOBILE DRAWER ==================== */}
      {mobileMenuOpen && (
        <aside
          ref={drawerRef}
          id="mobile-drawer"
          className="lg:hidden fixed inset-y-0 left-0 z-[51] flex h-[100dvh] w-[min(82vw,300px)] max-w-full flex-col border-r border-[#62483F] bg-[#49352F] text-white shadow-[0_0_40px_rgba(0,0,0,.6)] transform transition-transform duration-250 ease-in-out translate-x-0"
          style={{ transform: 'translateX(0)', paddingTop: `env(safe-area-inset-top)`, paddingBottom: `env(safe-area-inset-bottom)` }}
        >
          {/* Drawer header with brand + close */}
          <div className="flex items-center justify-between border-b border-[#62483F] p-4 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-[#F47732] text-white flex items-center justify-center font-bold text-lg shadow-md shadow-[#F47732]/20 shrink-0">
                Q
              </div>
              <div className="min-w-0 flex-col">
                <h2 className="font-serif font-bold text-sm text-[#FFFFFF] leading-tight truncate">
                  Qissa Admin
                </h2>
                <span className="text-[10px] text-[#FFFFFF] font-medium truncate">Management Portal</span>
              </div>
            </div>
            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Close menu"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#F47732] bg-[#F47732]/20 text-white transition-colors hover:bg-[#F47732]/30 focus-visible:ring-2 focus-visible:ring-[#F47732]"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Drawer navigation */}
          <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={closeDrawer}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3.5 rounded-2xl text-xs font-semibold transition-all min-h-[48px] ${
                      isActive
                        ? 'bg-[#F47732] text-white shadow-sm shadow-[#F47732]/20'
                        : 'text-[#FFFFFF] hover:bg-[#62483F] hover:text-[#FFFFFF] focus-visible:ring-2 focus-visible:ring-[#F47732] focus-visible:ring-offset-2 focus-visible:ring-offset-[#49352F]'
                    }`
                  }
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span className="min-w-0 truncate">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Drawer footer */}
          <div className="p-4 border-t border-[#62483F] space-y-3 shrink-0">
            <a
              href={import.meta.env.VITE_PUBLIC_MENU_URL || 'https://qissa-arabic-restaurant.vercel.app'}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between p-3.5 rounded-2xl bg-[#62483F] hover:bg-[#5C4238] text-[#F47732] text-xs font-semibold border border-[#62483F] transition-colors min-h-[48px]"
            >
              <span>Live Customer Menu</span>
              <ExternalLink className="w-4 h-4" />
            </a>

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-2.5 overflow-hidden">
                <div className="w-8 h-8 rounded-full bg-[#252321] text-white flex items-center justify-center text-xs font-bold uppercase shrink-0">
                  {admin?.username?.[0] || 'A'}
                </div>
                <div className="truncate min-w-0">
                  <p className="text-xs font-bold text-[#FFFFFF] truncate">{admin?.username}</p>
                  <span className="text-[10px] text-[#FFFFFF] capitalize">{admin?.role}</span>
                </div>
              </div>
              <button
                onClick={closeDrawer}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#F47732] bg-[#F47732]/20 text-white transition-colors hover:bg-[#F47732]/30 focus-visible:ring-2 focus-visible:ring-[#F47732]"
                title="Logout"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* ==================== MAIN CONTENT AREA ==================== */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden lg:ml-0">
        {/* Desktop top header (only on lg+) */}
        <header className="lg:flex h-16 bg-white border-b border-[#E9E3DC] flex items-center justify-between px-4 sm:px-8 shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Real-time Active
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-[#77716C] hidden sm:inline">Signed in as:</span>
            <span className="text-xs font-bold text-[#252321]">{admin?.email}</span>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
