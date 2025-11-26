import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { Heart, LogOut, User, Bell, Home, Stethoscope, Calendar } from 'lucide-react';

const DashboardHeader: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-lg border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Left Section - Logo and Name */}
          <Link to="/dashboard" className="flex items-center gap-2 group">
            <div className="p-2 bg-gradient-to-br from-primary-600 to-blue-600 rounded-xl group-hover:shadow-lg transition-all group-hover:scale-105">
              <Heart className="h-6 w-6 text-white" fill="currentColor" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
              TeleVisit24
            </span>
          </Link>

          {/* Right Section - Navigation and User Menu */}
          <div className="flex items-center gap-2">
            {/* Navigation */}
            <nav className="hidden md:flex items-center gap-2">
              <Link
                to="/"
                className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-xl font-semibold transition-all"
              >
                <Home className="h-4 w-4" />
                <span>Home</span>
              </Link>
              <Link
                to="/doctors"
                className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-xl font-semibold transition-all"
              >
                <Stethoscope className="h-4 w-4" />
                <span>Find Doctors</span>
              </Link>
              <Link
                to="/dashboard"
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-primary-50 to-blue-50 text-primary-600 border-2 border-primary-200 rounded-xl font-semibold transition-all"
              >
                <Calendar className="h-4 w-4" />
                <span>My Dashboard</span>
              </Link>
            </nav>

            {/* User Menu */}
            <div className="flex items-center gap-3 ml-2">
              <button className="relative p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-all">
                <Bell className="h-6 w-6" />
                <span className="absolute top-1 right-1 h-2.5 w-2.5 bg-red-500 rounded-full animate-pulse"></span>
              </button>

              <div className="flex items-center gap-3 px-3 py-1.5 bg-gradient-to-r from-primary-50 to-blue-50 border border-primary-200 rounded-xl">
                <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-primary-600 to-blue-600 flex items-center justify-center shadow-md">
                  <User className="h-5 w-5 text-white" />
                </div>
                <div className="hidden md:block">
                  <div className="text-sm font-bold text-gray-900">
                    {user?.profile?.first_name && user?.profile?.last_name
                      ? `${user.profile.first_name} ${user.profile.last_name}`
                      : user?.email}
                  </div>
                  <div className="text-xs font-semibold text-primary-600 capitalize">{user?.role}</div>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                title="Logout"
              >
                <LogOut className="h-6 w-6" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default DashboardHeader;
