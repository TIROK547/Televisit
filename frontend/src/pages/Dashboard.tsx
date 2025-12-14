'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Calendar, Users, CheckCircle, Clock, TrendingUp, Plus,
  Search, AlertTriangle, Video, Heart, Activity, Menu, Bell,
  Star, Award, DollarSign, Brain
} from 'lucide-react';
import api from '../services/api';
import Sidebar from '../components/Sidebar';
import StatCard from '../components/StatCard';
import AppointmentCard from '../components/AppointmentCard';
import ProfileCompletionWidget from '../components/ProfileCompletionWidget';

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
  medical_license_number?: string;
  price_per_visit_online?: number;
  price_per_visit_in_person?: number;
  clinic_name?: string;
  clinic_address?: string;
}

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [doctorProfile, setDoctorProfile] = useState<DoctorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [greeting, setGreeting] = useState('');

  useEffect(() => {
    fetchData();
  }, [user]);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) {
      setGreeting('morning');
    } else if (hour < 18) {
      setGreeting('afternoon');
    } else {
      setGreeting('evening');
    }
  }, []);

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
      const upcomingResponse = await api.get('/appointments/my/?time=upcoming');
      const upcomingData = upcomingResponse.data.results || upcomingResponse.data;
      setAppointments(Array.isArray(upcomingData) ? upcomingData.slice(0, 5) : []);
    } catch (error) {
      console.error('Error fetching appointments:', error);
      setAppointments([]);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/appointments/stats/');
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleCancelAppointment = async (appointmentId: string) => {
    if (!confirm('Are you sure you want to cancel this appointment?')) {
      return;
    }

    try {
      await api.post(`/appointments/${appointmentId}/cancel/`, {
        reason: 'Cancelled by patient'
      });
      await fetchAppointments();
      await fetchStats();
    } catch (error: any) {
      console.error('Error cancelling appointment:', error);
      alert(error.response?.data?.detail || 'Failed to cancel appointment');
    }
  };

  const handleConfirmAppointment = async (appointmentId: string) => {
    try {
      await api.post(`/appointments/${appointmentId}/confirm/`);
      await fetchAppointments();
      await fetchStats();
    } catch (error: any) {
      console.error('Error confirming appointment:', error);
      alert(error.response?.data?.detail || 'Failed to confirm appointment');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="flex-1 lg:ml-64 flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600 font-medium">Loading your dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main Content */}
      <div className="lg:ml-64 min-h-screen">
        {/* Top Bar */}
        <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
          <div className="px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setSidebarOpen(true)}
                  className="lg:hidden p-2 hover:bg-gray-100 rounded-lg transition"
                >
                  <Menu className="h-6 w-6 text-gray-600" />
                </button>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">
                    {greeting && `Good ${greeting}, `}{user?.profile?.first_name || 'there'}!
                  </h1>
                  <p className="text-sm text-gray-600 mt-1">
                    {user?.is_doctor
                      ? "Here's your practice overview for today"
                      : "Welcome to your health dashboard"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button className="relative p-2 hover:bg-gray-100 rounded-lg transition">
                  <Bell className="h-6 w-6 text-gray-600" />
                  <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
                </button>
                {user?.is_patient && (
                  <button
                    onClick={() => router.push('/doctors')}
                    className="hidden sm:flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-medium px-4 py-2 rounded-xl transition"
                  >
                    <Plus className="h-5 w-5" />
                    <span>Book Appointment</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Dashboard Content */}
        <main className="px-4 sm:px-6 lg:px-8 py-8">
          {/* Doctor Profile Completion */}
          {user?.is_doctor && doctorProfile && (
            <ProfileCompletionWidget doctorProfile={doctorProfile} />
          )}

          {/* Stats Grid */}
          {stats && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              {user?.is_patient ? (
                <>
                  <StatCard
                    title="Upcoming Appointments"
                    value={stats.upcoming}
                    subtitle="Next 30 days"
                    icon={Calendar}
                    color="blue"
                    trend={{ value: '12%', isPositive: true }}
                    onClick={() => router.push('/appointments')}
                  />
                  <StatCard
                    title="Completed Visits"
                    value={stats.completed}
                    subtitle="Total visits"
                    icon={CheckCircle}
                    color="green"
                  />
                  <StatCard
                    title="Active Doctors"
                    value={3}
                    subtitle="In your care team"
                    icon={Users}
                    color="purple"
                  />
                  <StatCard
                    title="Health Score"
                    value="A+"
                    subtitle="Excellent status"
                    icon={Heart}
                    color="red"
                  />
                </>
              ) : (
                <>
                  <StatCard
                    title="Upcoming Appointments"
                    value={stats.upcoming}
                    subtitle="Next 7 days"
                    icon={Calendar}
                    color="blue"
                    onClick={() => router.push('/appointments')}
                  />
                  <StatCard
                    title="Pending Confirmation"
                    value={stats.pending_confirmation || 0}
                    subtitle="Awaiting response"
                    icon={Clock}
                    color="amber"
                  />
                  <StatCard
                    title="Total Patients"
                    value={doctorProfile?.total_appointments || 0}
                    subtitle="All time"
                    icon={Users}
                    color="purple"
                  />
                  <StatCard
                    title="Rating"
                    value={doctorProfile?.rating_average ? Number(doctorProfile.rating_average).toFixed(1) : '0.0'}
                    subtitle={`${doctorProfile?.rating_count || 0} reviews`}
                    icon={Star}
                    color="orange"
                  />
                </>
              )}
            </div>
          )}

          {/* Main Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Appointments */}
            <div className="lg:col-span-2 space-y-6">
              {/* Upcoming Appointments */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                      <Calendar className="h-5 w-5 text-blue-600" />
                      Upcoming Appointments
                    </h2>
                    <button
                      onClick={() => router.push('/appointments')}
                      className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                    >
                      View All
                      <TrendingUp className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="p-6">
                  {appointments.length === 0 ? (
                    <div className="text-center py-12 bg-blue-50 rounded-xl border border-blue-100">
                      <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Calendar className="h-8 w-8 text-blue-600" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">No upcoming appointments</h3>
                      <p className="text-gray-600 mb-6 max-w-sm mx-auto">
                        {user?.is_patient
                          ? "Book your first appointment with our healthcare professionals"
                          : "Your schedule is clear"}
                      </p>
                      {user?.is_patient && (
                        <div className="flex gap-3 justify-center flex-wrap">
                          <button
                            onClick={() => router.push('/ai-booking')}
                            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium py-2 px-6 rounded-xl transition inline-flex items-center gap-2"
                          >
                            <Brain className="h-4 w-4" />
                            AI Assistant
                          </button>
                          <button
                            onClick={() => router.push('/doctors')}
                            className="bg-primary-600 hover:bg-primary-700 text-white font-medium py-2 px-6 rounded-xl transition inline-flex items-center gap-2"
                          >
                            <Search className="h-4 w-4" />
                            Find Doctors
                          </button>
                          <button
                            onClick={() => router.push('/emergency')}
                            className="bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-6 rounded-xl transition inline-flex items-center gap-2"
                          >
                            <AlertTriangle className="h-4 w-4" />
                            Emergency
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {appointments.map((appointment) => (
                        <AppointmentCard
                          key={appointment.id}
                          appointment={appointment}
                          isDoctor={user?.is_doctor}
                          onCancel={handleCancelAppointment}
                          onConfirm={handleConfirmAppointment}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Stats for Doctor */}
              {user?.is_doctor && doctorProfile && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <Activity className="h-5 w-5 text-blue-600" />
                    Performance Metrics
                  </h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-center p-4 bg-blue-50 rounded-xl border border-blue-100">
                      <div className="text-2xl font-bold text-blue-900 mb-1">
                        {Number(doctorProfile.rating_average || 0).toFixed(1)}
                      </div>
                      <div className="text-xs text-blue-600 font-medium">Avg Rating</div>
                    </div>
                    <div className="text-center p-4 bg-purple-50 rounded-xl border border-purple-100">
                      <div className="text-2xl font-bold text-purple-900 mb-1">
                        {stats?.completed || 0}
                      </div>
                      <div className="text-xs text-purple-600 font-medium">Completed</div>
                    </div>
                    <div className="text-center p-4 bg-green-50 rounded-xl border border-green-100">
                      <div className="text-2xl font-bold text-green-900 mb-1">
                        {doctorProfile.is_accepting_patients ? 'Active' : 'Inactive'}
                      </div>
                      <div className="text-xs text-green-600 font-medium">Status</div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column - Quick Actions & Info */}
            <div className="space-y-6">
              {/* Quick Actions */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h3>
                <div className="space-y-3">
                  {user?.is_patient ? (
                    <>
                      <button
                        onClick={() => router.push('/ai-booking')}
                        className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium py-3 px-4 rounded-xl transition flex items-center gap-3"
                      >
                        <Brain className="h-5 w-5" />
                        AI Health Assistant
                      </button>
                      <button
                        onClick={() => router.push('/doctors')}
                        className="w-full bg-primary-600 hover:bg-primary-700 text-white font-medium py-3 px-4 rounded-xl transition flex items-center gap-3"
                      >
                        <Search className="h-5 w-5" />
                        Find Doctors
                      </button>
                      <button
                        onClick={() => router.push('/emergency')}
                        className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-3 px-4 rounded-xl transition flex items-center gap-3"
                      >
                        <AlertTriangle className="h-5 w-5" />
                        Emergency Booking
                      </button>
                      <button
                        onClick={() => router.push('/medical-records')}
                        className="w-full bg-gray-50 hover:bg-gray-100 text-gray-900 font-medium py-3 px-4 rounded-xl transition flex items-center gap-3 border border-gray-200"
                      >
                        <Activity className="h-5 w-5 text-purple-600" />
                        Medical Records
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => router.push('/doctor/profile-setup')}
                        className="w-full bg-primary-600 hover:bg-primary-700 text-white font-medium py-3 px-4 rounded-xl transition flex items-center gap-3"
                      >
                        <Award className="h-5 w-5" />
                        {doctorProfile?.is_accepting_patients ? 'Edit Profile' : 'Complete Profile'}
                      </button>
                      <button
                        onClick={() => router.push('/schedule')}
                        className="w-full bg-gray-50 hover:bg-gray-100 text-gray-900 font-medium py-3 px-4 rounded-xl transition flex items-center gap-3 border border-gray-200"
                      >
                        <Clock className="h-5 w-5 text-amber-600" />
                        Manage Schedule
                      </button>
                      <button
                        onClick={() => router.push('/appointments')}
                        className="w-full bg-gray-50 hover:bg-gray-100 text-gray-900 font-medium py-3 px-4 rounded-xl transition flex items-center gap-3 border border-gray-200"
                      >
                        <Users className="h-5 w-5 text-purple-600" />
                        View Patients
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Health Tips / Doctor Info */}
              <div className="bg-primary-600 rounded-2xl shadow-sm p-6 text-white">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                    <Heart className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg">{user?.is_patient ? 'Health Tip' : 'Today\'s Insight'}</h3>
                    <p className="text-sm text-white/80">For your wellbeing</p>
                  </div>
                </div>
                <p className="text-white/90 text-sm leading-relaxed">
                  {user?.is_patient
                    ? "Regular checkups are key to maintaining good health. Schedule your next appointment today to stay on track with your health goals."
                    : "Remember to take breaks between appointments. Your wellbeing is just as important as your patients'."}
                </p>
              </div>

              {/* Verification Status */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-sm font-semibold text-gray-600 mb-3">Account Status</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-700">Email Verified</span>
                    {user?.is_verified ? (
                      <span className="flex items-center gap-1 text-green-600 text-sm font-medium">
                        <CheckCircle className="h-4 w-4" />
                        Verified
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-yellow-600 text-sm font-medium">
                        <Clock className="h-4 w-4" />
                        Pending
                      </span>
                    )}
                  </div>
                  {user?.is_doctor && doctorProfile && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-700">Profile Status</span>
                      {doctorProfile.is_accepting_patients ? (
                        <span className="flex items-center gap-1 text-green-600 text-sm font-medium">
                          <CheckCircle className="h-4 w-4" />
                          Active
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-orange-600 text-sm font-medium">
                          <AlertTriangle className="h-4 w-4" />
                          Incomplete
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;
