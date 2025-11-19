import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Heart, LogOut, User, Calendar, MessageCircle, Settings, Bell } from 'lucide-react';

const Dashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center">
              <Heart className="h-8 w-8 text-primary-600" fill="currentColor" />
              <span className="ml-2 text-xl font-bold text-gray-900">Televisit24</span>
            </div>

            {/* User Menu */}
            <div className="flex items-center space-x-4">
              <button className="p-2 text-gray-400 hover:text-gray-600 relative">
                <Bell className="h-6 w-6" />
                <span className="absolute top-1 right-1 h-2 w-2 bg-red-500 rounded-full"></span>
              </button>
              
              <div className="flex items-center space-x-3">
                <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                  <User className="h-6 w-6 text-primary-600" />
                </div>
                <div className="hidden md:block">
                  <div className="text-sm font-medium text-gray-900">
                    {user?.profile?.first_name && user?.profile?.last_name
                      ? `${user.profile.first_name} ${user.profile.last_name}`
                      : user?.email}
                  </div>
                  <div className="text-xs text-gray-500 capitalize">{user?.role}</div>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="p-2 text-gray-400 hover:text-red-600 transition"
                title="Logout"
              >
                <LogOut className="h-6 w-6" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome back, {user?.profile?.first_name || 'User'}!
          </h1>
          <p className="mt-2 text-gray-600">
            Here's what's happening with your health today.
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="card hover:shadow-md transition cursor-pointer">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Upcoming Appointments</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">3</p>
              </div>
              <div className="bg-primary-100 p-4 rounded-xl">
                <Calendar className="h-8 w-8 text-primary-600" />
              </div>
            </div>
          </div>

          <div className="card hover:shadow-md transition cursor-pointer">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Unread Messages</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">5</p>
              </div>
              <div className="bg-green-100 p-4 rounded-xl">
                <MessageCircle className="h-8 w-8 text-green-600" />
              </div>
            </div>
          </div>

          <div className="card hover:shadow-md transition cursor-pointer">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Health Score</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">85%</p>
              </div>
              <div className="bg-blue-100 p-4 rounded-xl">
                <Heart className="h-8 w-8 text-blue-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Upcoming Appointments */}
          <div className="lg:col-span-2">
            <div className="card">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">Upcoming Appointments</h2>
                <button className="text-primary-600 hover:text-primary-700 text-sm font-medium">
                  View All
                </button>
              </div>

              <div className="space-y-4">
                {/* Appointment Card */}
                <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-4">
                      <img
                        src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=100&h=100&fit=crop"
                        alt="Doctor"
                        className="h-12 w-12 rounded-full object-cover"
                      />
                      <div>
                        <h3 className="font-semibold text-gray-900">Dr. Sarah Johnson</h3>
                        <p className="text-sm text-gray-600">Cardiologist</p>
                        <div className="flex items-center mt-2 text-sm text-gray-500">
                          <Calendar className="h-4 w-4 mr-1" />
                          Tomorrow, 10:00 AM
                        </div>
                      </div>
                    </div>
                    <span className="bg-green-100 text-green-700 text-xs px-3 py-1 rounded-full">
                      Confirmed
                    </span>
                  </div>
                  <div className="mt-4 flex space-x-2">
                    <button className="btn-primary text-sm flex-1">Join Video Call</button>
                    <button className="btn-secondary text-sm flex-1">Reschedule</button>
                  </div>
                </div>

                {/* Empty State */}
                <div className="text-center py-12 bg-gray-50 rounded-lg">
                  <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-600">No more appointments scheduled</p>
                  <button className="mt-4 btn-primary text-sm">
                    Book New Appointment
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Quick Actions & Profile */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <div className="card">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
              <div className="space-y-3">
                <button className="w-full btn-primary text-left flex items-center">
                  <Calendar className="h-5 w-5 mr-3" />
                  Book Appointment
                </button>
                <button className="w-full btn-secondary text-left flex items-center">
                  <MessageCircle className="h-5 w-5 mr-3" />
                  Message Doctor
                </button>
                <button className="w-full btn-secondary text-left flex items-center">
                  <User className="h-5 w-5 mr-3" />
                  Find Doctors
                </button>
                <button className="w-full btn-secondary text-left flex items-center">
                  <Settings className="h-5 w-5 mr-3" />
                  Settings
                </button>
              </div>
            </div>

            {/* Profile Card */}
            <div className="card">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Your Profile</h2>
              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-gray-600">Email:</span>
                  <p className="font-medium text-gray-900">{user?.email}</p>
                </div>
                <div>
                  <span className="text-gray-600">Account Type:</span>
                  <p className="font-medium text-gray-900 capitalize">{user?.role}</p>
                </div>
                <div>
                  <span className="text-gray-600">Member Since:</span>
                  <p className="font-medium text-gray-900">
                    {user?.profile?.created_at
                      ? new Date(user.profile.created_at).toLocaleDateString()
                      : 'N/A'}
                  </p>
                </div>
                <div>
                  <span className="text-gray-600">Verification:</span>
                  <p className="font-medium">
                    {user?.is_verified ? (
                      <span className="text-green-600">✓ Verified</span>
                    ) : (
                      <span className="text-yellow-600">⚠ Pending</span>
                    )}
                  </p>
                </div>
                <button className="w-full btn-secondary mt-4">
                  Edit Profile
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;