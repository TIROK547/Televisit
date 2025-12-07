'use client';

import React from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '../contexts/AuthContext';
import {
  LayoutDashboard, Calendar, MessageCircle, FileText, Settings,
  Users, Stethoscope, Clock, LogOut, Heart, Menu, X, Home,
  AlertCircle, Video, Award
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const patientMenuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard', color: 'text-blue-600' },
    { icon: Stethoscope, label: 'Find Doctors', path: '/doctors', color: 'text-teal-600' },
    { icon: Calendar, label: 'Appointments', path: '/appointments', color: 'text-purple-600' },
    { icon: MessageCircle, label: 'Messages', path: '/chat', color: 'text-green-600' },
    { icon: FileText, label: 'Medical Records', path: '/medical-records', color: 'text-orange-600' },
    { icon: AlertCircle, label: 'Emergency', path: '/emergency', color: 'text-red-600' },
    { icon: Settings, label: 'Settings', path: '/settings', color: 'text-gray-600' },
  ];

  const doctorMenuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard', color: 'text-blue-600' },
    { icon: Award, label: 'My Profile', path: '/doctor/profile-setup', color: 'text-teal-600' },
    { icon: Calendar, label: 'Appointments', path: '/appointments', color: 'text-purple-600' },
    { icon: Clock, label: 'Schedule', path: '/schedule', color: 'text-amber-600' },
    { icon: Users, label: 'Patients', path: '/patients', color: 'text-indigo-600' },
    { icon: MessageCircle, label: 'Messages', path: '/chat', color: 'text-green-600' },
    { icon: Video, label: 'Video Calls', path: '/video-calls', color: 'text-pink-600' },
    { icon: Settings, label: 'Settings', path: '/settings', color: 'text-gray-600' },
  ];

  const menuItems = user?.is_doctor ? doctorMenuItems : patientMenuItems;

  const handleNavigation = (path: string) => {
    router.push(path);
    onClose();
  };

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full bg-white border-r border-gray-200 transition-all duration-300 z-50 ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } w-64 flex flex-col shadow-xl`}
      >
        {/* Header */}
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <img
                src="/logos/televisit_logo.svg"
                alt="TeleVisit"
                className="h-10 w-auto"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/logos/televisit_logo.png';
                }}
              />
              <div>
                <h1 className="text-xl font-bold text-gray-900">TeleVisit</h1>
                <p className="text-xs text-gray-500">Healthcare Platform</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="lg:hidden p-2 hover:bg-gray-100 rounded-lg transition"
            >
              <X className="h-5 w-5 text-gray-600" />
            </button>
          </div>

          {/* User Profile */}
          <div className="bg-primary-50 rounded-xl p-4 border border-primary-100">
            <div className="flex items-center gap-3">
              <img
                src={user?.profile?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.profile?.first_name + ' ' + user?.profile?.last_name || user?.email || 'User')}&size=100&background=3b82f6&color=fff`}
                alt="Profile"
                className="w-12 h-12 rounded-full border-2 border-white shadow"
              />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 truncate text-sm">
                  {user?.profile?.first_name && user?.profile?.last_name
                    ? `${user.profile.first_name} ${user.profile.last_name}`
                    : user?.email}
                </p>
                <p className="text-xs text-gray-600 capitalize">{user?.role}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 overflow-y-auto py-4 px-3">
          <div className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.path;

              return (
                <button
                  key={item.path}
                  onClick={() => handleNavigation(item.path)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all group ${
                    isActive
                      ? 'bg-primary-600 text-white shadow-md'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 ${
                      isActive ? 'text-white' : item.color
                    } group-hover:scale-110 transition-transform`}
                  />
                  <span className="font-medium text-sm">{item.label}</span>
                  {isActive && (
                    <div className="ml-auto w-1.5 h-1.5 bg-white rounded-full" />
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-xl transition-all group"
          >
            <LogOut className="h-5 w-5 group-hover:scale-110 transition-transform" />
            <span className="font-medium text-sm">Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
