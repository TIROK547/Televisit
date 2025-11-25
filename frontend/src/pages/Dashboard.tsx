import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  Heart, LogOut, UserCircle, Calendar, MessageCircle, Settings, Bell,
  Clock, Video, AlertTriangle, CheckCircle, XCircle, Users, UserSearch
} from 'lucide-react';
import api from '../services/api';

interface Appointment {
  id: string;
  doctor_name?: string;
  patient_name?: string;
  start_datetime: string;
  local_start_datetime: string;
  appointment_type: string;
  status: string;
  urgency: string;
  chief_complaint: string;
  can_cancel: boolean;
  doctor?: {
    avatar?: string;
  };
}

interface Stats {
  total_appointments: number;
  upcoming: number;
  completed: number;
  cancelled?: number;
  pending_confirmation?: number;
}

interface DoctorProfile {
  id: string;
  license_verified: boolean;
  is_accepting_patients: boolean;
  categories: any[];
  qualifications: string;
  bio: string;
}

const Dashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [doctorProfile, setDoctorProfile] = useState<DoctorProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAppointments();
    fetchStats();
    if (user?.is_doctor) {
      checkDoctorProfile();
    }
  }, [user]);

  const checkDoctorProfile = async () => {
    try {
      const response = await api.get('/doctors/me/');
      setDoctorProfile(response.data);
    } catch (error) {
      console.error('Error fetching doctor profile:', error);
    }
  };

  const fetchAppointments = async () => {
    try {
      const response = await api.get('/appointments/my/?time=upcoming');
      setAppointments(response.data.slice(0, 5)); // Show first 5
    } catch (error) {
      console.error('Error fetching appointments:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/appointments/stats/');
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const formatDateTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return {
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      time: date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    };
  };

  const getStatusColor = (status: string) => {
    const colors = {
      pending: 'text-yellow-600 bg-yellow-50',
      confirmed: 'text-green-600 bg-green-50',
      completed: 'text-gray-600 bg-gray-50',
      cancelled_by_patient: 'text-red-600 bg-red-50',
      cancelled_by_doctor: 'text-red-600 bg-red-50',
    };
    return colors[status as keyof typeof colors] || 'text-gray-600 bg-gray-50';
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <CheckCircle className="h-4 w-4" />;
      case 'completed':
        return <CheckCircle className="h-4 w-4" />;
      case 'cancelled_by_patient':
      case 'cancelled_by_doctor':
        return <XCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const getUrgencyBadge = (urgency: string) => {
    if (urgency === 'emergency') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
          <AlertTriangle className="h-3 w-3 mr-1" />
          Emergency
        </span>
      );
    }
    if (urgency === 'urgent') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-orange-100 text-orange-800">
          Urgent
        </span>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center cursor-pointer" onClick={() => navigate('/')}>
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
                  <UserCircle className="h-6 w-6 text-primary-600" />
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
            {user?.is_patient 
              ? "Manage your appointments and health records."
              : "View your schedule and patient appointments."}
          </p>
        </div>

        {/* Doctor Profile Incomplete Warning */}
        {user?.is_doctor && doctorProfile && !doctorProfile.is_accepting_patients && (
          <div className="mb-6 bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-r-lg">
            <div className="flex items-start">
              <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5 mr-3" />
              <div className="flex-1">
                <h3 className="text-sm font-medium text-yellow-800">
                  Complete Your Doctor Profile
                </h3>
                <p className="text-sm text-yellow-700 mt-1">
                  Your profile is incomplete. Complete it now to start accepting patients and appear in searches.
                </p>
                <button
                  onClick={() => navigate('/doctor/profile-setup')}
                  className="mt-3 btn-primary text-sm"
                >
                  Complete Profile Now
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Quick Stats */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="card hover:shadow-md transition cursor-pointer">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Upcoming Appointments</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">{stats.upcoming}</p>
                </div>
                <div className="bg-primary-100 p-4 rounded-xl">
                  <Calendar className="h-8 w-8 text-primary-600" />
                </div>
              </div>
            </div>

            {user?.is_patient ? (
              <>
                <div className="card hover:shadow-md transition cursor-pointer">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Completed Visits</p>
                      <p className="text-3xl font-bold text-gray-900 mt-1">{stats.completed}</p>
                    </div>
                    <div className="bg-green-100 p-4 rounded-xl">
                      <CheckCircle className="h-8 w-8 text-green-600" />
                    </div>
                  </div>
                </div>

                <div className="card hover:shadow-md transition cursor-pointer">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Total Appointments</p>
                      <p className="text-3xl font-bold text-gray-900 mt-1">{stats.total_appointments}</p>
                    </div>
                    <div className="bg-blue-100 p-4 rounded-xl">
                      <Heart className="h-8 w-8 text-blue-600" />
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="card hover:shadow-md transition cursor-pointer">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Pending Confirmation</p>
                      <p className="text-3xl font-bold text-gray-900 mt-1">{stats.pending_confirmation}</p>
                    </div>
                    <div className="bg-yellow-100 p-4 rounded-xl">
                      <Clock className="h-8 w-8 text-yellow-600" />
                    </div>
                  </div>
                </div>

                <div className="card hover:shadow-md transition cursor-pointer">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Total Patients</p>
                      <p className="text-3xl font-bold text-gray-900 mt-1">{stats.completed}</p>
                    </div>
                    <div className="bg-purple-100 p-4 rounded-xl">
                      <Users className="h-8 w-8 text-purple-600" />
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Upcoming Appointments */}
          <div className="lg:col-span-2">
            <div className="card">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">Upcoming Appointments</h2>
                <button 
                  onClick={() => navigate('/appointments')}
                  className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                >
                  View All
                </button>
              </div>

              <div className="space-y-4">
                {loading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
                  </div>
                ) : appointments.length === 0 ? (
                  <div className="text-center py-12 bg-gray-50 rounded-lg">
                    <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-600 mb-4">No upcoming appointments</p>
                    {user?.is_patient && (
                      <>
                        <button 
                          onClick={() => navigate('/doctors')}
                          className="btn-primary text-sm mr-2"
                        >
                          Book Appointment
                        </button>
                        <button 
                          onClick={() => navigate('/emergency')}
                          className="btn-secondary text-sm"
                        >
                          <AlertTriangle className="h-4 w-4 inline mr-1" />
                          Emergency Booking
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  appointments.map((appointment) => {
                    const { date, time } = formatDateTime(appointment.local_start_datetime);
                    return (
                      <div
                        key={appointment.id}
                        className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition cursor-pointer"
                        onClick={() => navigate(`/appointments/${appointment.id}`)}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-start space-x-4 flex-1">
                            <img
                              src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
                                user?.is_patient ? appointment.doctor_name || 'Doctor' : appointment.patient_name || 'Patient'
                              )}&size=48`}
                              alt="Avatar"
                              className="h-12 w-12 rounded-full object-cover"
                            />
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className="font-semibold text-gray-900">
                                  {user?.is_patient ? appointment.doctor_name : appointment.patient_name}
                                </h3>
                                {getUrgencyBadge(appointment.urgency)}
                              </div>
                              <p className="text-sm text-gray-600 mb-2">
                                {appointment.chief_complaint || 'General Consultation'}
                              </p>
                              <div className="flex items-center gap-4 text-sm text-gray-500">
                                <div className="flex items-center">
                                  <Calendar className="h-4 w-4 mr-1" />
                                  {date}
                                </div>
                                <div className="flex items-center">
                                  <Clock className="h-4 w-4 mr-1" />
                                  {time}
                                </div>
                                {appointment.appointment_type === 'online' && (
                                  <div className="flex items-center text-green-600">
                                    <Video className="h-4 w-4 mr-1" />
                                    Online
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(appointment.status)}`}>
                            {getStatusIcon(appointment.status)}
                            <span className="ml-1 capitalize">
                              {appointment.status.replace(/_/g, ' ')}
                            </span>
                          </span>
                        </div>
                        
                        <div className="mt-4 flex space-x-2">
                          {appointment.appointment_type === 'online' && appointment.status === 'confirmed' && (
                            <button className="btn-primary text-sm flex-1">
                              Join Video Call
                            </button>
                          )}
                          {appointment.can_cancel && user?.is_patient && (
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                // Handle cancel
                              }}
                              className="btn-secondary text-sm flex-1"
                            >
                              Cancel
                            </button>
                          )}
                          {user?.is_doctor && appointment.status === 'pending' && (
                            <button className="btn-primary text-sm flex-1">
                              Confirm Appointment
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Right Column - Quick Actions & Profile */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <div className="card">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
              <div className="space-y-3">
                {user?.is_patient ? (
                  <>
                    <button 
                      onClick={() => navigate('/doctors')}
                      className="w-full btn-primary text-left flex items-center"
                    >
                      <Calendar className="h-5 w-5 mr-3" />
                      Book Appointment
                    </button>
                    <button 
                      onClick={() => navigate('/emergency')}
                      className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center"
                    >
                      <AlertTriangle className="h-5 w-5 mr-3" />
                      Emergency Booking
                    </button>
                    <button className="w-full btn-secondary text-left flex items-center">
                      <MessageCircle className="h-5 w-5 mr-3" />
                      Message Doctor
                    </button>
                    <button
                      onClick={() => navigate('/doctors')}
                      className="w-full btn-secondary text-left flex items-center"
                    >
                      <UserSearch className="h-5 w-5 mr-3" />
                      Find Doctors
                    </button>
                    <button 
                      onClick={() => navigate('/profile')}
                      className="w-full btn-secondary text-left flex items-center"
                    >
                      <Settings className="h-5 w-5 mr-3" />
                      Edit Profile
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => navigate('/doctor/profile-setup')}
                      className="w-full btn-primary text-left flex items-center"
                    >
                      <UserCircle className="h-5 w-5 mr-3" />
                      {doctorProfile?.is_accepting_patients ? 'Edit Profile' : 'Complete Profile'}
                    </button>
                    <button 
                      onClick={() => navigate('/schedule')}
                      className="w-full btn-secondary text-left flex items-center"
                    >
                      <Calendar className="h-5 w-5 mr-3" />
                      Manage Schedule
                    </button>
                    <button className="w-full btn-secondary text-left flex items-center">
                      <Users className="h-5 w-5 mr-3" />
                      My Patients
                    </button>
                    <button className="w-full btn-secondary text-left flex items-center">
                      <MessageCircle className="h-5 w-5 mr-3" />
                      Messages
                    </button>
                    <button 
                      onClick={() => navigate('/profile')}
                      className="w-full btn-secondary text-left flex items-center"
                    >
                      <Settings className="h-5 w-5 mr-3" />
                      Personal Info
                    </button>
                  </>
                )}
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
                {stats && (
                  <div>
                    <span className="text-gray-600">Total Appointments:</span>
                    <p className="font-medium text-gray-900">{stats.total_appointments}</p>
                  </div>
                )}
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
                <button 
                  onClick={() => navigate('/profile')}
                  className="w-full btn-secondary mt-4"
                >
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