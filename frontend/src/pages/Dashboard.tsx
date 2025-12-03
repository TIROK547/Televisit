'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import {
  Heart, Calendar, MessageCircle, Settings,
  Clock, Video, AlertTriangle, CheckCircle, XCircle, Users,
  Activity, TrendingUp, FileText, Bell, Plus, Search,
  ChevronRight, Star, Award, Phone, Mail
} from 'lucide-react';
import api from '../services/api';
import Header from '../components/Header';
import Footer from '../components/Footer';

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
  price_display?: number;
  duration_minutes?: number;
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
  rating_average: number | string;
  rating_count: number;
  total_appointments: number;
}

const Dashboard: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const router = useRouter();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [doctorProfile, setDoctorProfile] = useState<DoctorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    fetchData();
  }, [user]);

  const fetchData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchAppointments(),
        fetchStats(),
        user?.is_doctor ? checkDoctorProfile() : Promise.resolve()
      ]);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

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
      // Get upcoming appointments
      const upcomingResponse = await api.get('/appointments/my/?time=upcoming');
      const upcomingData = upcomingResponse.data.results || upcomingResponse.data;
      setAppointments(Array.isArray(upcomingData) ? upcomingData.slice(0, 5) : []);

      setError('');
    } catch (error: any) {
      console.error('Error fetching appointments:', error);
      setError('Failed to load appointments');
      setAppointments([]);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/appointments/stats/');
      setStats(response.data);
      setError('');
    } catch (error: any) {
      console.error('Error fetching stats:', error);
      setError('Failed to load statistics');
    }
  };

  const handleCancelAppointment = async (appointmentId: string, e: React.MouseEvent) => {
    e.stopPropagation();

    if (!confirm(t('dashboard.confirmCancelAppointment'))) {
      return;
    }

    try {
      await api.post(`/appointments/${appointmentId}/cancel/`, {
        reason: 'Cancelled by patient'
      });

      await fetchAppointments();
      await fetchStats();

      alert(t('dashboard.appointmentCancelledSuccess'));
    } catch (error: any) {
      console.error('Error cancelling appointment:', error);
      alert(error.response?.data?.detail || t('dashboard.appointmentCancelledError'));
    }
  };

  const handleConfirmAppointment = async (appointmentId: string, e: React.MouseEvent) => {
    e.stopPropagation();

    try {
      await api.post(`/appointments/${appointmentId}/confirm/`);

      await fetchAppointments();
      await fetchStats();

      alert(t('dashboard.appointmentConfirmedSuccess'));
    } catch (error: any) {
      console.error('Error confirming appointment:', error);
      alert(error.response?.data?.detail || t('dashboard.appointmentConfirmedError'));
    }
  };

  const handleJoinVideoCall = (appointmentId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    router.push(`/appointments/${appointmentId}/video`);
  };

  const formatDateTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return {
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      time: date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      dayOfWeek: date.toLocaleDateString('en-US', { weekday: 'short' })
    };
  };

  const getStatusColor = (status: string) => {
    const colors = {
      pending: 'text-yellow-600 bg-yellow-50 border-yellow-200',
      confirmed: 'text-green-600 bg-green-50 border-green-200',
      completed: 'text-gray-600 bg-gray-50 border-gray-200',
      cancelled_by_patient: 'text-red-600 bg-red-50 border-red-200',
      cancelled_by_doctor: 'text-red-600 bg-red-50 border-red-200',
      in_progress: 'text-blue-600 bg-blue-50 border-blue-200',
    };
    return colors[status as keyof typeof colors] || 'text-gray-600 bg-gray-50 border-gray-200';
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
      case 'in_progress':
        return <Activity className="h-4 w-4" />;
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading your dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      <Header />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-50 border-l-4 border-red-400 p-4 rounded-r-lg shadow-sm">
            <div className="flex items-center">
              <AlertTriangle className="h-5 w-5 text-red-600 mr-3" />
              <p className="text-sm text-red-700">{error}</p>
              <button
                onClick={() => setError('')}
                className="ml-auto text-red-600 hover:text-red-800 font-bold"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Welcome Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 mb-2">
                Welcome back, {user?.profile?.first_name || 'User'}! 👋
              </h1>
              <p className="text-lg text-gray-600">
                {user?.is_patient
                  ? "Here's an overview of your health appointments"
                  : "Manage your schedule and patient care"}
              </p>
            </div>
            <div className="hidden md:flex items-center space-x-4">
              <button className="btn-secondary flex items-center">
                <Bell className="h-5 w-5 mr-2" />
                Notifications
              </button>
              {user?.is_patient && (
                <button
                  onClick={() => router.push('/doctors')}
                  className="btn-primary flex items-center"
                >
                  <Plus className="h-5 w-5 mr-2" />
                  Book Appointment
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Doctor Profile Warning */}
        {user?.is_doctor && doctorProfile && !doctorProfile.is_accepting_patients && (
          <div className="mb-6 bg-gradient-to-r from-yellow-50 to-orange-50 border-l-4 border-yellow-400 p-6 rounded-r-lg shadow-md">
            <div className="flex items-start">
              <AlertTriangle className="h-6 w-6 text-yellow-600 mt-1 mr-4" />
              <div className="flex-1">
                <h3 className="text-lg font-bold text-yellow-900 mb-2">
                  Complete Your Doctor Profile
                </h3>
                <p className="text-sm text-yellow-800 mb-4">
                  Your profile is incomplete. Complete it now to start accepting patients and appear in searches.
                </p>
                <button
                  onClick={() => router.push('/doctor/profile-setup')}
                  className="btn-primary text-sm"
                >
                  Complete Profile Now →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-primary-500 hover:shadow-xl transition-shadow cursor-pointer">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-primary-100 p-3 rounded-xl">
                  <Calendar className="h-7 w-7 text-primary-600" />
                </div>
                <span className="text-xs font-medium text-primary-600 bg-primary-50 px-3 py-1 rounded-full">
                  Active
                </span>
              </div>
              <h3 className="text-gray-600 text-sm font-medium mb-1">Upcoming</h3>
              <p className="text-4xl font-bold text-gray-900">{stats.upcoming}</p>
              <p className="text-xs text-gray-500 mt-2">
                <TrendingUp className="h-3 w-3 inline mr-1" />
                Next 30 days
              </p>
            </div>

            {user?.is_patient ? (
              <>
                <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-green-500 hover:shadow-xl transition-shadow cursor-pointer">
                  <div className="flex items-center justify-between mb-4">
                    <div className="bg-green-100 p-3 rounded-xl">
                      <CheckCircle className="h-7 w-7 text-green-600" />
                    </div>
                  </div>
                  <h3 className="text-gray-600 text-sm font-medium mb-1">Completed</h3>
                  <p className="text-4xl font-bold text-gray-900">{stats.completed}</p>
                  <p className="text-xs text-gray-500 mt-2">Total visits</p>
                </div>

                <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-blue-500 hover:shadow-xl transition-shadow cursor-pointer">
                  <div className="flex items-center justify-between mb-4">
                    <div className="bg-blue-100 p-3 rounded-xl">
                      <Heart className="h-7 w-7 text-blue-600" />
                    </div>
                  </div>
                  <h3 className="text-gray-600 text-sm font-medium mb-1">Total Appointments</h3>
                  <p className="text-4xl font-bold text-gray-900">{stats.total_appointments}</p>
                  <p className="text-xs text-gray-500 mt-2">All time</p>
                </div>

                <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-purple-500 hover:shadow-xl transition-shadow cursor-pointer">
                  <div className="flex items-center justify-between mb-4">
                    <div className="bg-purple-100 p-3 rounded-xl">
                      <Activity className="h-7 w-7 text-purple-600" />
                    </div>
                  </div>
                  <h3 className="text-gray-600 text-sm font-medium mb-1">Health Score</h3>
                  <p className="text-4xl font-bold text-gray-900">A+</p>
                  <p className="text-xs text-gray-500 mt-2">Excellent</p>
                </div>
              </>
            ) : (
              <>
                <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-yellow-500 hover:shadow-xl transition-shadow cursor-pointer">
                  <div className="flex items-center justify-between mb-4">
                    <div className="bg-yellow-100 p-3 rounded-xl">
                      <Clock className="h-7 w-7 text-yellow-600" />
                    </div>
                    <span className="text-xs font-medium text-yellow-600 bg-yellow-50 px-3 py-1 rounded-full">
                      Pending
                    </span>
                  </div>
                  <h3 className="text-gray-600 text-sm font-medium mb-1">Need Confirmation</h3>
                  <p className="text-4xl font-bold text-gray-900">{stats.pending_confirmation || 0}</p>
                  <p className="text-xs text-gray-500 mt-2">Awaiting response</p>
                </div>

                <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-purple-500 hover:shadow-xl transition-shadow cursor-pointer">
                  <div className="flex items-center justify-between mb-4">
                    <div className="bg-purple-100 p-3 rounded-xl">
                      <Users className="h-7 w-7 text-purple-600" />
                    </div>
                  </div>
                  <h3 className="text-gray-600 text-sm font-medium mb-1">Total Patients</h3>
                  <p className="text-4xl font-bold text-gray-900">{doctorProfile?.total_appointments || 0}</p>
                  <p className="text-xs text-gray-500 mt-2">All time</p>
                </div>

                <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-amber-500 hover:shadow-xl transition-shadow cursor-pointer">
                  <div className="flex items-center justify-between mb-4">
                    <div className="bg-amber-100 p-3 rounded-xl">
                      <Star className="h-7 w-7 text-amber-600" />
                    </div>
                  </div>
                  <h3 className="text-gray-600 text-sm font-medium mb-1">Rating</h3>
                  <p className="text-4xl font-bold text-gray-900">
                    {doctorProfile?.rating_average ? Number(doctorProfile.rating_average).toFixed(1) : '0.0'}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    {doctorProfile?.rating_count || 0} reviews
                  </p>
                </div>
              </>
            )}
          </div>
        )}

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Appointments */}
          <div className="lg:col-span-2 space-y-6">
            {/* Upcoming Appointments Card */}
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="bg-gradient-to-r from-primary-600 to-blue-600 px-6 py-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="bg-white/20 p-2 rounded-lg">
                      <Calendar className="h-6 w-6 text-white" />
                    </div>
                    <h2 className="text-xl font-bold text-white">Upcoming Appointments</h2>
                  </div>
                  <button
                    onClick={() => router.push('/appointments')}
                    className="text-white hover:text-gray-100 text-sm font-medium flex items-center bg-white/20 px-4 py-2 rounded-lg hover:bg-white/30 transition"
                  >
                    View All
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </button>
                </div>
              </div>

              <div className="p-6">
                {appointments.length === 0 ? (
                  <div className="text-center py-16 bg-gradient-to-br from-gray-50 to-blue-50 rounded-xl">
                    <div className="bg-primary-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Calendar className="h-10 w-10 text-primary-600" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No upcoming appointments</h3>
                    <p className="text-gray-600 mb-6 max-w-sm mx-auto">
                      {user?.is_patient
                        ? "Schedule your first appointment with our experienced doctors"
                        : "You have no upcoming appointments scheduled"}
                    </p>
                    {user?.is_patient && (
                      <div className="space-x-3">
                        <button
                          onClick={() => router.push('/doctors')}
                          className="btn-primary inline-flex items-center"
                        >
                          <Search className="h-4 w-4 mr-2" />
                          Find Doctors
                        </button>
                        <button
                          onClick={() => router.push('/emergency')}
                          className="bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-6 rounded-lg transition-colors inline-flex items-center"
                        >
                          <AlertTriangle className="h-4 w-4 mr-2" />
                          Emergency
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {appointments.map((appointment) => {
                      const { date, time, dayOfWeek } = formatDateTime(appointment.local_start_datetime);
                      return (
                        <div
                          key={appointment.id}
                          className="group border-2 border-gray-100 rounded-xl p-5 hover:border-primary-300 hover:shadow-lg transition-all cursor-pointer bg-white"
                          onClick={() => router.push(`/appointments/${appointment.id}`)}
                        >
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-start space-x-4 flex-1">
                              <div className="bg-gradient-to-br from-primary-100 to-blue-100 p-3 rounded-xl">
                                <div className="text-center">
                                  <div className="text-xs font-medium text-primary-600">{dayOfWeek}</div>
                                  <div className="text-lg font-bold text-primary-900">{date.split(' ')[1]}</div>
                                  <div className="text-xs text-primary-600">{date.split(' ')[0]}</div>
                                </div>
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  <h3 className="font-bold text-gray-900 text-lg">
                                    {user?.is_patient ? appointment.doctor_name : appointment.patient_name}
                                  </h3>
                                  {getUrgencyBadge(appointment.urgency)}
                                </div>
                                <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                                  {appointment.chief_complaint || 'General Consultation'}
                                </p>
                                <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                                  <div className="flex items-center">
                                    <Clock className="h-4 w-4 mr-1.5 text-primary-600" />
                                    <span className="font-medium">{time}</span>
                                  </div>
                                  {appointment.appointment_type === 'online' && (
                                    <div className="flex items-center text-green-600">
                                      <Video className="h-4 w-4 mr-1.5" />
                                      <span className="font-medium">Online</span>
                                    </div>
                                  )}
                                  {appointment.duration_minutes && (
                                    <div className="flex items-center">
                                      <Activity className="h-4 w-4 mr-1.5 text-purple-600" />
                                      <span>{appointment.duration_minutes} min</span>
                                    </div>
                                  )}
                                  {appointment.price_display && (
                                    <div className="flex items-center font-semibold text-primary-600">
                                      ${appointment.price_display}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                            <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold border ${getStatusColor(appointment.status)}`}>
                              {getStatusIcon(appointment.status)}
                              <span className="ml-1.5 capitalize">
                                {appointment.status.replace(/_/g, ' ')}
                              </span>
                            </span>
                          </div>

                          <div className="flex gap-3 pt-4 border-t border-gray-100">
                            {appointment.appointment_type === 'online' && appointment.status === 'confirmed' && (
                              <button
                                onClick={(e) => handleJoinVideoCall(appointment.id, e)}
                                className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-medium py-2.5 px-4 rounded-lg transition-all flex items-center justify-center group"
                              >
                                <Video className="h-4 w-4 mr-2 group-hover:scale-110 transition" />
                                Join Call
                              </button>
                            )}
                            {appointment.can_cancel && user?.is_patient && (
                              <button
                                onClick={(e) => handleCancelAppointment(appointment.id, e)}
                                className="flex-1 bg-red-50 hover:bg-red-100 text-red-600 font-medium py-2.5 px-4 rounded-lg transition-all flex items-center justify-center border border-red-200"
                              >
                                <XCircle className="h-4 w-4 mr-2" />
                                Cancel
                              </button>
                            )}
                            {user?.is_doctor && appointment.status === 'pending' && (
                              <button
                                onClick={(e) => handleConfirmAppointment(appointment.id, e)}
                                className="flex-1 bg-gradient-to-r from-primary-600 to-blue-600 hover:from-primary-700 hover:to-blue-700 text-white font-medium py-2.5 px-4 rounded-lg transition-all flex items-center justify-center"
                              >
                                <CheckCircle className="h-4 w-4 mr-2" />
                                Confirm
                              </button>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                router.push(`/appointments/${appointment.id}`);
                              }}
                              className="px-4 py-2.5 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-lg transition-all flex items-center justify-center border border-gray-200"
                            >
                              View Details
                              <ChevronRight className="h-4 w-4 ml-1" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Recent Activity / Quick Stats */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                <Activity className="h-5 w-5 mr-2 text-primary-600" />
                Recent Activity
              </h3>
              <div className="space-y-3">
                {stats && stats.completed > 0 && (
                  <div className="flex items-center p-3 bg-green-50 rounded-lg">
                    <CheckCircle className="h-5 w-5 text-green-600 mr-3" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">Completed Appointments</p>
                      <p className="text-xs text-gray-600">You have {stats.completed} completed visits</p>
                    </div>
                  </div>
                )}
                {user?.is_verified ? (
                  <div className="flex items-center p-3 bg-blue-50 rounded-lg">
                    <CheckCircle className="h-5 w-5 text-blue-600 mr-3" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">Account Verified</p>
                      <p className="text-xs text-gray-600">Your email is verified</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center p-3 bg-yellow-50 rounded-lg">
                    <AlertTriangle className="h-5 w-5 text-yellow-600 mr-3" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">Verify Your Email</p>
                      <p className="text-xs text-gray-600">Please verify your email address</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column - Quick Actions & Profile */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                <Award className="h-5 w-5 mr-2 text-primary-600" />
                Quick Actions
              </h3>
              <div className="space-y-3">
                {user?.is_patient ? (
                  <>
                    <button
                      onClick={() => router.push('/doctors')}
                      className="w-full bg-gradient-to-r from-primary-600 to-blue-600 hover:from-primary-700 hover:to-blue-700 text-white font-medium py-3 px-4 rounded-xl transition-all flex items-center justify-between group shadow-md hover:shadow-lg"
                    >
                      <span className="flex items-center">
                        <Search className="h-5 w-5 mr-3" />
                        Find Doctors
                      </span>
                      <ChevronRight className="h-5 w-5 group-hover:translate-x-1 transition" />
                    </button>
                    <button
                      onClick={() => router.push('/emergency')}
                      className="w-full bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-medium py-3 px-4 rounded-xl transition-all flex items-center justify-between group shadow-md hover:shadow-lg"
                    >
                      <span className="flex items-center">
                        <AlertTriangle className="h-5 w-5 mr-3" />
                        Emergency Booking
                      </span>
                      <ChevronRight className="h-5 w-5 group-hover:translate-x-1 transition" />
                    </button>
                    <button
                      onClick={() => router.push('/appointments')}
                      className="w-full bg-gray-50 hover:bg-gray-100 text-gray-900 font-medium py-3 px-4 rounded-xl transition-all flex items-center justify-between border border-gray-200"
                    >
                      <span className="flex items-center">
                        <Calendar className="h-5 w-5 mr-3 text-primary-600" />
                        My Appointments
                      </span>
                      <ChevronRight className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => router.push('/medical-records')}
                      className="w-full bg-gray-50 hover:bg-gray-100 text-gray-900 font-medium py-3 px-4 rounded-xl transition-all flex items-center justify-between border border-gray-200"
                    >
                      <span className="flex items-center">
                        <FileText className="h-5 w-5 mr-3 text-purple-600" />
                        Medical Records
                      </span>
                      <ChevronRight className="h-5 w-5" />
                    </button>
                    <button className="w-full bg-gray-50 hover:bg-gray-100 text-gray-900 font-medium py-3 px-4 rounded-xl transition-all flex items-center justify-between border border-gray-200">
                      <span className="flex items-center">
                        <MessageCircle className="h-5 w-5 mr-3 text-green-600" />
                        Messages
                      </span>
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => router.push('/doctor/profile-setup')}
                      className="w-full bg-gradient-to-r from-primary-600 to-blue-600 hover:from-primary-700 hover:to-blue-700 text-white font-medium py-3 px-4 rounded-xl transition-all flex items-center justify-between group shadow-md hover:shadow-lg"
                    >
                      <span className="flex items-center">
                        <Settings className="h-5 w-5 mr-3" />
                        {doctorProfile?.is_accepting_patients ? 'Edit Profile' : 'Complete Profile'}
                      </span>
                      <ChevronRight className="h-5 w-5 group-hover:translate-x-1 transition" />
                    </button>
                    <button
                      onClick={() => router.push('/schedule')}
                      className="w-full bg-gray-50 hover:bg-gray-100 text-gray-900 font-medium py-3 px-4 rounded-xl transition-all flex items-center justify-between border border-gray-200"
                    >
                      <span className="flex items-center">
                        <Calendar className="h-5 w-5 mr-3 text-primary-600" />
                        Manage Schedule
                      </span>
                      <ChevronRight className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => router.push('/appointments')}
                      className="w-full bg-gray-50 hover:bg-gray-100 text-gray-900 font-medium py-3 px-4 rounded-xl transition-all flex items-center justify-between border border-gray-200"
                    >
                      <span className="flex items-center">
                        <Users className="h-5 w-5 mr-3 text-purple-600" />
                        My Patients
                      </span>
                      <ChevronRight className="h-5 w-5" />
                    </button>
                    <button className="w-full bg-gray-50 hover:bg-gray-100 text-gray-900 font-medium py-3 px-4 rounded-xl transition-all flex items-center justify-between border border-gray-200">
                      <span className="flex items-center">
                        <MessageCircle className="h-5 w-5 mr-3 text-green-600" />
                        Messages
                      </span>
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Profile Card */}
            <div className="bg-gradient-to-br from-primary-600 to-blue-600 rounded-2xl shadow-lg p-6 text-white">
              <div className="flex items-center mb-4">
                <div className="bg-white/20 p-3 rounded-full">
                  <img
                    src={user?.profile?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.profile?.first_name + ' ' + user?.profile?.last_name || user?.email || 'User')}&size=100&background=fff&color=3b82f6`}
                    alt="Profile"
                    className="h-12 w-12 rounded-full"
                  />
                </div>
                <div className="ml-4 flex-1">
                  <h3 className="font-bold text-lg">
                    {user?.profile?.first_name && user?.profile?.last_name
                      ? `${user.profile.first_name} ${user.profile.last_name}`
                      : user?.email}
                  </h3>
                  <p className="text-sm text-white/80 capitalize">{user?.role}</p>
                </div>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex items-center">
                  <Mail className="h-4 w-4 mr-3 text-white/70" />
                  <span className="text-white/90">{user?.email}</span>
                </div>
                {user?.profile?.phone && (
                  <div className="flex items-center">
                    <Phone className="h-4 w-4 mr-3 text-white/70" />
                    <span className="text-white/90">{user.profile.phone}</span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-3 border-t border-white/20">
                  <span className="text-white/80">Status:</span>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    user?.is_verified
                      ? 'bg-green-500/20 text-green-100 border border-green-400/30'
                      : 'bg-yellow-500/20 text-yellow-100 border border-yellow-400/30'
                  }`}>
                    {user?.is_verified ? '✓ Verified' : '⚠ Pending'}
                  </span>
                </div>
              </div>

              <button
                onClick={() => router.push('/profile')}
                className="w-full mt-6 bg-white/20 hover:bg-white/30 text-white font-medium py-3 rounded-xl transition-all flex items-center justify-center border border-white/30"
              >
                <Settings className="h-4 w-4 mr-2" />
                Edit Profile
              </button>
            </div>

            {/* Doctor Rating Card */}
            {user?.is_doctor && doctorProfile && (
              <div className="bg-white rounded-2xl shadow-lg p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                  <Star className="h-5 w-5 mr-2 text-yellow-500" />
                  Your Performance
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Average Rating</span>
                    <div className="flex items-center">
                      <Star className="h-5 w-5 text-yellow-500 fill-yellow-500 mr-1" />
                      <span className="font-bold text-xl">{Number(doctorProfile.rating_average || 0).toFixed(1)}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Total Reviews</span>
                    <span className="font-semibold">{doctorProfile.rating_count}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Total Patients</span>
                    <span className="font-semibold">{doctorProfile.total_appointments}</span>
                  </div>
                  <div className="pt-3 border-t border-gray-100">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-600">Status</span>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        doctorProfile.is_accepting_patients
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {doctorProfile.is_accepting_patients ? 'Accepting Patients' : 'Not Accepting'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Dashboard;
