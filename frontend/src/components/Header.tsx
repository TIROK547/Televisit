'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import {
  Heart, User, LogIn, UserPlus, Settings, Bell,
  AlertCircle, LogOut, ChevronDown, Home, Stethoscope,
  Calendar, MessageSquare
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from 'react-i18next';

const Header: React.FC = () => {
  const { t } = useTranslation();
  const { isAuthenticated, user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isActive = (path: string) => pathname === path;

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    setDropdownOpen(false);
    router.push('/login');
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-lg border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Left Section - Logo and Name */}
          <Link
            href={isAuthenticated ? "/dashboard" : "/"}
            className="flex items-center gap-2 group"
          >
            <div className="p-2 bg-gradient-to-br from-primary-600 to-blue-600 rounded-xl group-hover:shadow-lg transition-all group-hover:scale-105">
              <Heart className="h-6 w-6 text-white" fill="currentColor" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
              TeleVisit24
            </span>
          </Link>

          {/* Right Section - Navigation and User Menu */}
          <div className="flex items-center gap-3">
            {/* Navigation Links (Desktop) */}
            {isAuthenticated ? (
              <nav className="hidden md:flex items-center gap-2">
                <Link
                  href="/"
                  className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-xl font-semibold transition-all"
                >
                  <Home className="h-4 w-4" />
                  <span>{t('common.home')}</span>
                </Link>
                <Link
                  href="/doctors"
                  className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-xl font-semibold transition-all"
                >
                  <Stethoscope className="h-4 w-4" />
                  <span>{t('navigation.doctors')}</span>
                </Link>
                <Link
                  href="/dashboard"
                  className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-xl font-semibold transition-all"
                >
                  <Calendar className="h-4 w-4" />
                  <span>{t('common.dashboard')}</span>
                </Link>
                <Link
                  href="/chat"
                  className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-xl font-semibold transition-all"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>{t('common.messages') || 'Messages'}</span>
                </Link>
              </nav>
            ) : (
              <nav className="hidden md:flex items-center gap-1">
                <Link
                  href="/"
                  className={`px-4 py-2 rounded-xl font-semibold transition-all ${
                    isActive('/')
                      ? 'bg-gradient-to-r from-primary-50 to-blue-50 text-primary-600 border-2 border-primary-200'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {t('navigation.home')}
                </Link>
                <Link
                  href="/doctors"
                  className={`px-4 py-2 rounded-xl font-semibold transition-all ${
                    isActive('/doctors')
                      ? 'bg-gradient-to-r from-primary-50 to-blue-50 text-primary-600 border-2 border-primary-200'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {t('navigation.doctors')}
                </Link>
              </nav>
            )}

            {/* Auth or User Menu */}
            {isAuthenticated ? (
              <div className="relative" ref={dropdownRef}>
                {/* User Profile Button */}
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center gap-2 px-3 py-2 hover:bg-gray-100 rounded-xl transition-all"
                >
                  <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-primary-600 to-blue-600 flex items-center justify-center shadow-md">
                    <User className="h-5 w-5 text-white" />
                  </div>
                  <div className="hidden md:block text-left">
                    <div className="text-sm font-bold text-gray-900">
                      {user?.profile?.first_name && user?.profile?.last_name
                        ? `${user.profile.first_name} ${user.profile.last_name}`
                        : user?.email}
                    </div>
                    <div className="text-xs font-semibold text-primary-600 capitalize">{user?.role}</div>
                  </div>
                  <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown Menu */}
                {dropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-2xl border border-gray-200 py-2 animate-slideDown">
                    <Link
                      href="/profile"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-50 transition-all"
                    >
                      <User className="h-5 w-5 text-gray-500" />
                      <span>{t('navigation.myProfile')}</span>
                    </Link>

                    <Link
                      href="/chat"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-50 transition-all"
                    >
                      <MessageSquare className="h-5 w-5 text-gray-500" />
                      <span>{t('common.messages') || 'Messages'}</span>
                    </Link>

                    <Link
                      href="/settings"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-50 transition-all"
                    >
                      <Settings className="h-5 w-5 text-gray-500" />
                      <span>{t('common.settings')}</span>
                    </Link>

                    <Link
                      href="/notifications"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-50 transition-all"
                    >
                      <Bell className="h-5 w-5 text-gray-500" />
                      <div className="flex-1 flex items-center justify-between">
                        <span>{t('navigation.notifications')}</span>
                        <span className="h-2 w-2 bg-red-500 rounded-full"></span>
                      </div>
                    </Link>

                    <Link
                      href="/emergency"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-50 transition-all"
                    >
                      <AlertCircle className="h-5 w-5 text-red-500" />
                      <span>{t('navigation.emergency')}</span>
                    </Link>

                    <div className="border-t border-gray-200 my-2"></div>

                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 transition-all"
                    >
                      <LogOut className="h-5 w-5" />
                      <span>{t('common.logout')}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <button
                  onClick={() => router.push('/login')}
                  className="hidden md:flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-xl font-semibold transition-all"
                >
                  <LogIn className="h-5 w-5" />
                  <span>{t('common.login')}</span>
                </button>
                <button
                  onClick={() => router.push('/register')}
                  className="flex items-center gap-2 px-4 md:px-6 py-2 md:py-2.5 bg-gradient-to-r from-primary-600 to-blue-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all hover:scale-105"
                >
                  <UserPlus className="h-5 w-5" />
                  <span className="hidden md:inline">{t('common.register')}</span>
                  <span className="md:hidden">{t('auth.signUp')}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-slideDown {
          animation: slideDown 0.2s ease-out;
        }
      `}</style>
    </header>
  );
};

export default Header;
