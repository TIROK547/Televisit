'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft, Star, MapPin, Video, Users, Clock, Calendar,
  Award, Languages, DollarSign, CheckCircle, MessageCircle, CalendarIcon,
  Stethoscope, Shield, X
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import Header from '../components/Header';
import Footer from '../components/Footer';

interface DoctorProfile {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  avatar: string;
  categories: Array<{ id: string; name: string; icon: string }>;
  medical_license_number: string;
  license_verified: boolean;
  qualifications: string;
  experience_years: string;
  bio: string;
  languages: string[];
  is_available_online: boolean;
  is_available_in_person: boolean;
  price_online: number;
  price_in_person: number;
  currency: string;
  clinic_name: string;
  clinic_address: string;
  clinic_city: string;
  clinic_country: string;
  rating_average: number;
  rating_count: number;
  total_appointments: number;
  is_accepting_patients: boolean;
  next_available_slot: {
    id: string;
    start: string;
    end: string;
    is_online: boolean;
  } | null;
}

interface Slot {
  id: string;
  start_datetime: string;
  end_datetime: string;
  is_online: boolean;
  duration_minutes: number;
  price_display: number;
}

const DoctorDetail: React.FC = () => {
  const params = useParams<{ id: string }>();
  const id = params?.id || '';
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'about' | 'availability' | 'reviews'>('about');

  useEffect(() => {
    fetchDoctor();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (selectedTab === 'availability') {
      fetchAvailability();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTab]);

  const fetchDoctor = async () => {
    try {
      const response = await api.get(`/doctors/${id}/`);
      setDoctor(response.data);
    } catch (error) {
      console.error('Error fetching doctor:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailability = async () => {
    setSlotsLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + 14); // Next 2 weeks
      const end = endDate.toISOString().split('T')[0];

      const response = await api.get(`/doctors/${id}/availability/`, {
        params: { start_date: today, end_date: end }
      });
      setSlots(response.data);
    } catch (error) {
      console.error('Error fetching availability:', error);
    } finally {
      setSlotsLoading(false);
    }
  };

  const handleBookSlot = (slotId: string) => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    router.push(`/book/${slotId}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-flex p-6 bg-gradient-to-br from-primary-100 to-blue-100 rounded-full mb-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-primary-600"></div>
          </div>
          <p className="text-lg font-semibold text-gray-700">Loading doctor profile...</p>
        </div>
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center bg-white rounded-3xl shadow-2xl p-12 border border-gray-100 max-w-md">
          <div className="inline-flex p-6 bg-gradient-to-br from-red-100 to-pink-100 rounded-full mb-6">
            <X className="h-16 w-16 text-red-600" />
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-3">Doctor not found</h2>
          <p className="text-gray-600 mb-6">
            We couldn't find the doctor you're looking for.
          </p>
          <button
            onClick={() => router.push('/doctors')}
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-primary-600 to-blue-600 text-white font-semibold rounded-xl hover:shadow-xl transition-all"
          >
            <ArrowLeft className="h-5 w-5" />
            Back to Doctors
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 relative overflow-hidden">
      <Header />
      {/* Decorative Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000"></div>
      </div>

      {/* Header */}
      <div className="relative bg-white/80 backdrop-blur-lg border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <button
            onClick={() => router.push('/doctors')}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-6 font-semibold transition-all hover:gap-3 gap-2"
          >
            <div className="p-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg transition-all">
              <ArrowLeft className="h-4 w-4" />
            </div>
            Back to Doctors
          </button>

          <div className="flex flex-col md:flex-row gap-6">
            {/* Doctor Avatar */}
            <div className="relative">
              <img
                src={doctor.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.full_name)}&size=150&background=3b82f6&color=fff&bold=true`}
                alt={doctor.full_name}
                className="h-32 w-32 rounded-3xl object-cover ring-4 ring-primary-200 shadow-xl"
              />
              {doctor.is_accepting_patients && (
                <div className="absolute -bottom-2 -right-2 h-10 w-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full border-4 border-white flex items-center justify-center shadow-lg">
                  <CheckCircle className="h-5 w-5 text-white" />
                </div>
              )}
            </div>

            {/* Doctor Info */}
            <div className="flex-1">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h1 className="text-4xl font-extrabold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent mb-3">
                    {doctor.full_name}
                  </h1>

                  <div className="flex flex-wrap gap-2 mb-3">
                    {doctor.categories.map((cat) => (
                      <span
                        key={cat.id}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-primary-50 to-blue-50 text-primary-700 rounded-xl text-sm font-semibold border border-primary-200"
                      >
                        {cat.icon} {cat.name}
                      </span>
                    ))}
                  </div>

                  {doctor.license_verified && (
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-green-50 to-emerald-50 text-green-700 rounded-xl text-sm font-semibold border border-green-200 mb-3">
                      <Shield className="h-4 w-4" />
                      Verified Medical Professional
                    </div>
                  )}
                </div>

                {/* Rating */}
                <div className="text-right ml-4">
                  <div className="inline-flex flex-col items-end p-4 bg-gradient-to-br from-yellow-50 to-amber-50 rounded-2xl border-2 border-yellow-200 shadow-md">
                    <div className="flex items-center gap-1.5 mb-1">
                      <Star className="h-6 w-6 text-yellow-500 fill-current" />
                      <span className="text-3xl font-bold text-gray-900">
                        {Number(doctor.rating_average || 0).toFixed(1)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 font-medium">
                      {doctor.rating_count} reviews
                    </p>
                  </div>
                </div>
              </div>

              {/* Quick Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
                {doctor.experience_years && (
                  <div className="flex items-center gap-2 text-sm text-gray-700 bg-white/80 backdrop-blur-sm px-4 py-2.5 rounded-xl border border-gray-200 shadow-sm">
                    <div className="p-1.5 bg-gradient-to-br from-primary-600 to-blue-600 rounded-lg">
                      <Clock className="h-4 w-4 text-white" />
                    </div>
                    <span className="font-semibold">{doctor.experience_years}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-sm text-gray-700 bg-white/80 backdrop-blur-sm px-4 py-2.5 rounded-xl border border-gray-200 shadow-sm">
                  <div className="p-1.5 bg-gradient-to-br from-purple-600 to-pink-600 rounded-lg">
                    <Users className="h-4 w-4 text-white" />
                  </div>
                  <span className="font-semibold">{doctor.total_appointments} patients</span>
                </div>
                {doctor.is_available_online && (
                  <div className="flex items-center gap-2 text-sm text-white bg-gradient-to-r from-green-500 to-emerald-500 px-4 py-2.5 rounded-xl shadow-md font-semibold">
                    <Video className="h-4 w-4" />
                    Online available
                  </div>
                )}
                {doctor.clinic_city && (
                  <div className="flex items-center gap-2 text-sm text-gray-700 bg-white/80 backdrop-blur-sm px-4 py-2.5 rounded-xl border border-gray-200 shadow-sm">
                    <div className="p-1.5 bg-gradient-to-br from-amber-600 to-orange-600 rounded-lg">
                      <MapPin className="h-4 w-4 text-white" />
                    </div>
                    <span className="font-semibold">{doctor.clinic_city}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Tabs */}
            <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden mb-6">
              <div className="flex border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white">
                <button
                  onClick={() => setSelectedTab('about')}
                  className={`relative flex-1 px-6 py-4 font-semibold transition-all ${
                    selectedTab === 'about'
                      ? 'text-primary-600'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <span className="relative z-10">About</span>
                  {selectedTab === 'about' && (
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-primary-600 to-blue-600"></div>
                  )}
                </button>
                <button
                  onClick={() => setSelectedTab('availability')}
                  className={`relative flex-1 px-6 py-4 font-semibold transition-all ${
                    selectedTab === 'availability'
                      ? 'text-primary-600'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <span className="relative z-10">Availability</span>
                  {selectedTab === 'availability' && (
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-primary-600 to-blue-600"></div>
                  )}
                </button>
                <button
                  onClick={() => setSelectedTab('reviews')}
                  className={`relative flex-1 px-6 py-4 font-semibold transition-all ${
                    selectedTab === 'reviews'
                      ? 'text-primary-600'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <span className="relative z-10">Reviews ({doctor.rating_count})</span>
                  {selectedTab === 'reviews' && (
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-primary-600 to-blue-600"></div>
                  )}
                </button>
              </div>

              {/* Tab Content */}
              <div className="p-8">
                {selectedTab === 'about' && (
                  <div className="space-y-8">
                    {/* Bio */}
                    <div>
                      <div className="flex items-center gap-2 mb-4">
                        <div className="p-2 bg-gradient-to-br from-primary-600 to-blue-600 rounded-xl">
                          <Stethoscope className="h-5 w-5 text-white" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900">
                          About
                        </h3>
                      </div>
                      <div className="p-6 bg-gradient-to-br from-gray-50 to-white rounded-2xl border border-gray-200">
                        <p className="text-gray-700 whitespace-pre-line leading-relaxed">
                          {doctor.bio || 'No bio available.'}
                        </p>
                      </div>
                    </div>

                    {/* Qualifications */}
                    {doctor.qualifications && (
                      <div>
                        <div className="flex items-center gap-2 mb-4">
                          <div className="p-2 bg-gradient-to-br from-amber-600 to-orange-600 rounded-xl">
                            <Award className="h-5 w-5 text-white" />
                          </div>
                          <h3 className="text-xl font-bold text-gray-900">
                            Qualifications
                          </h3>
                        </div>
                        <div className="p-6 bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl border border-amber-200">
                          <p className="text-gray-700 whitespace-pre-line leading-relaxed">
                            {doctor.qualifications}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Languages */}
                    {doctor.languages && doctor.languages.length > 0 && (
                      <div>
                        <div className="flex items-center gap-2 mb-4">
                          <div className="p-2 bg-gradient-to-br from-purple-600 to-pink-600 rounded-xl">
                            <Languages className="h-5 w-5 text-white" />
                          </div>
                          <h3 className="text-xl font-bold text-gray-900">
                            Languages
                          </h3>
                        </div>
                        <div className="flex flex-wrap gap-3">
                          {doctor.languages.map((lang) => (
                            <span
                              key={lang}
                              className="px-4 py-2.5 bg-gradient-to-r from-purple-50 to-pink-50 text-purple-700 rounded-xl text-sm font-semibold border border-purple-200 shadow-sm"
                            >
                              {lang}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Clinic Location */}
                    {doctor.is_available_in_person && doctor.clinic_name && (
                      <div>
                        <div className="flex items-center gap-2 mb-4">
                          <div className="p-2 bg-gradient-to-br from-green-600 to-emerald-600 rounded-xl">
                            <MapPin className="h-5 w-5 text-white" />
                          </div>
                          <h3 className="text-xl font-bold text-gray-900">
                            Clinic Location
                          </h3>
                        </div>
                        <div className="p-6 bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl border border-green-200">
                          <p className="font-bold text-gray-900 text-lg mb-2">{doctor.clinic_name}</p>
                          <p className="text-gray-700">{doctor.clinic_address}</p>
                          <p className="text-gray-700 font-medium mt-1">
                            {doctor.clinic_city}, {doctor.clinic_country}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {selectedTab === 'availability' && (
                  <div>
                    {slotsLoading ? (
                      <div className="text-center py-12">
                        <div className="inline-flex p-6 bg-gradient-to-br from-primary-100 to-blue-100 rounded-full mb-4">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-4 border-primary-600"></div>
                        </div>
                        <p className="text-gray-600 font-medium">Loading availability...</p>
                      </div>
                    ) : slots.length === 0 ? (
                      <div className="text-center py-12">
                        <div className="inline-flex p-6 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full mb-6">
                          <Calendar className="h-12 w-12 text-gray-400" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-2">No available slots</h3>
                        <p className="text-gray-600">
                          Check back later for new appointment times in the next 2 weeks
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {slots.map((slot) => (
                          <div
                            key={slot.id}
                            className="group flex items-center justify-between p-6 border-2 border-gray-200 rounded-2xl hover:border-primary-300 hover:shadow-lg transition-all bg-white"
                          >
                            <div className="flex-1">
                              <p className="font-bold text-gray-900 text-lg mb-1">
                                {new Date(slot.start_datetime).toLocaleDateString('en-US', {
                                  weekday: 'long',
                                  month: 'long',
                                  day: 'numeric'
                                })}
                              </p>
                              <div className="flex items-center gap-3 text-sm text-gray-600 mb-2">
                                <div className="flex items-center gap-1">
                                  <Clock className="h-4 w-4" />
                                  <span className="font-medium">
                                    {new Date(slot.start_datetime).toLocaleTimeString('en-US', {
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })}
                                    {' - '}
                                    {new Date(slot.end_datetime).toLocaleTimeString('en-US', {
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })}
                                  </span>
                                </div>
                                <span className="text-gray-400">•</span>
                                <span className="font-medium">{slot.duration_minutes} min</span>
                              </div>
                              <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold ${
                                slot.is_online
                                  ? 'bg-gradient-to-r from-green-50 to-emerald-50 text-green-700 border border-green-200'
                                  : 'bg-gradient-to-r from-blue-50 to-primary-50 text-blue-700 border border-blue-200'
                              }`}>
                                {slot.is_online ? (
                                  <>
                                    <Video className="h-4 w-4" />
                                    Online Consultation
                                  </>
                                ) : (
                                  <>
                                    <MapPin className="h-4 w-4" />
                                    In-Person Visit
                                  </>
                                )}
                              </div>
                            </div>
                            <div className="text-right ml-6">
                              <p className="text-2xl font-bold bg-gradient-to-r from-primary-600 to-blue-600 bg-clip-text text-transparent mb-3">
                                ${slot.price_display}
                              </p>
                              <button
                                onClick={() => handleBookSlot(slot.id)}
                                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-primary-600 to-blue-600 text-white font-semibold rounded-xl hover:shadow-xl transition-all group-hover:scale-105"
                              >
                                <CalendarIcon className="h-4 w-4" />
                                Book Now
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {selectedTab === 'reviews' && (
                  <div className="text-center py-12">
                    <div className="inline-flex p-6 bg-gradient-to-br from-yellow-100 to-amber-100 rounded-full mb-6">
                      <Star className="h-12 w-12 text-yellow-600" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Reviews Coming Soon</h3>
                    <p className="text-gray-600">
                      Patient reviews and ratings will be available here
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-6 sticky top-24">
              <div className="flex items-center gap-2 mb-6">
                <div className="p-2 bg-gradient-to-br from-primary-600 to-blue-600 rounded-xl">
                  <DollarSign className="h-5 w-5 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">
                  Consultation Fees
                </h3>
              </div>

              {/* Online Consultation */}
              {doctor.is_available_online && (
                <div className="mb-4 p-5 bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl border-2 border-green-200 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="p-1.5 bg-gradient-to-br from-green-600 to-emerald-600 rounded-lg">
                      <Video className="h-4 w-4 text-white" />
                    </div>
                    <span className="font-bold text-gray-900">
                      Online Consultation
                    </span>
                  </div>
                  <p className="text-3xl font-extrabold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                    ${doctor.price_online}
                  </p>
                  <p className="text-sm text-gray-600 mt-1 font-medium">per visit</p>
                </div>
              )}

              {/* In-Person Consultation */}
              {doctor.is_available_in_person && (
                <div className="mb-6 p-5 bg-gradient-to-br from-blue-50 to-primary-50 rounded-2xl border-2 border-blue-200 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="p-1.5 bg-gradient-to-br from-blue-600 to-primary-600 rounded-lg">
                      <MapPin className="h-4 w-4 text-white" />
                    </div>
                    <span className="font-bold text-gray-900">
                      In-Person Visit
                    </span>
                  </div>
                  <p className="text-3xl font-extrabold bg-gradient-to-r from-blue-600 to-primary-600 bg-clip-text text-transparent">
                    ${doctor.price_in_person}
                  </p>
                  <p className="text-sm text-gray-600 mt-1 font-medium">per visit</p>
                </div>
              )}

              {/* Next Available */}
              {doctor.next_available_slot && (
                <div className="mb-6 p-4 bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl border border-purple-200">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="h-4 w-4 text-purple-600" />
                    <p className="text-sm font-semibold text-purple-900">Next available:</p>
                  </div>
                  <p className="font-bold text-gray-900">
                    {new Date(doctor.next_available_slot.start).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
              )}

              {/* CTA Buttons */}
              <div className="space-y-3">
                <button
                  onClick={() => router.push(`/book/${doctor.user_id}`)}
                  className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-gradient-to-r from-primary-600 to-blue-600 text-white font-bold rounded-xl hover:shadow-2xl transition-all hover:scale-105"
                >
                  <CalendarIcon className="h-5 w-5" />
                  Book Appointment
                </button>
                <button className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-white border-2 border-gray-200 text-gray-700 font-semibold rounded-xl hover:border-primary-300 hover:shadow-lg transition-all">
                  <MessageCircle className="h-5 w-5" />
                  Send Message
                </button>
              </div>

              {/* Status */}
              <div className="mt-6 pt-6 border-t-2 border-gray-200">
                <div className={`flex items-center gap-2 px-4 py-3 rounded-xl ${
                  doctor.is_accepting_patients
                    ? 'bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200'
                    : 'bg-gradient-to-r from-red-50 to-pink-50 border border-red-200'
                }`}>
                  <div className={`h-3 w-3 rounded-full ${
                    doctor.is_accepting_patients ? 'bg-green-500' : 'bg-red-500'
                  } animate-pulse`}></div>
                  <span className={`text-sm font-bold ${
                    doctor.is_accepting_patients ? 'text-green-700' : 'text-red-700'
                  }`}>
                    {doctor.is_accepting_patients
                      ? 'Accepting new patients'
                      : 'Not accepting patients'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes blob {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>
      <Footer />
    </div>
  );
};

export default DoctorDetail;
