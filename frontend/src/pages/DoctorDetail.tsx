import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Star, MapPin, Video, Users, Clock, Calendar,
  Award, Languages, DollarSign, CheckCircle, MessageCircle, CalendarIcon,
  CloudCog
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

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
  const { id } = useParams<{ id: string }>();
  const { user_id } = useParams<{ user_id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'about' | 'availability' | 'reviews'>('about');

  useEffect(() => {
    fetchDoctor();
  }, [id]);

  useEffect(() => {
    if (selectedTab === 'availability') {
      fetchAvailability();
    }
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

      const response = await api.get(`/doctors/${user_id}/availability/`, {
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
      navigate('/login');
      return;
    }
    // Navigate to booking page (to be created)
    navigate(`/book/${slotId}`);
  };
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Doctor not found</h2>
          <button onClick={() => navigate('/doctors')} className="btn-primary mt-4">
            Back to Doctors
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <button
            onClick={() => navigate('/doctors')}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="h-5 w-5 mr-2" />
            Back to Doctors
          </button>

          <div className="flex flex-col md:flex-row gap-6">
            {/* Doctor Avatar */}
            <img
              src={doctor.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.full_name)}&size=150`}
              alt={doctor.full_name}
              className="h-32 w-32 rounded-full object-cover"
            />

            {/* Doctor Info */}
            <div className="flex-1">
              <div className="flex items-start justify-between">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">
                    {doctor.full_name}
                  </h1>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {doctor.categories.map((cat) => (
                      <span
                        key={cat.id}
                        className="px-3 py-1 bg-primary-50 text-primary-700 rounded-full text-sm"
                      >
                        {cat.icon} {cat.name}
                      </span>
                    ))}
                  </div>
                  {doctor.license_verified && (
                    <div className="flex items-center text-green-600 text-sm mb-2">
                      <CheckCircle className="h-4 w-4 mr-1" />
                      Verified Medical Professional
                    </div>
                  )}
                </div>

                {/* Rating */}
                <div className="text-right">
                  <div className="flex items-center justify-end mb-1">
                    <Star className="h-5 w-5 text-yellow-400 fill-current" />
                    <span className="ml-1 text-xl font-bold text-gray-900">
                      {Number(doctor.rating_average || 0).toFixed(1)}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">
                    {doctor.rating_count} reviews
                  </p>
                </div>
              </div>

              {/* Quick Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                {doctor.experience_years && (
                  <div className="flex items-center text-sm text-gray-600">
                    <Clock className="h-4 w-4 mr-2" />
                    {doctor.experience_years}
                  </div>
                )}
                <div className="flex items-center text-sm text-gray-600">
                  <Users className="h-4 w-4 mr-2" />
                  {doctor.total_appointments} patients
                </div>
                {doctor.is_available_online && (
                  <div className="flex items-center text-sm text-green-600">
                    <Video className="h-4 w-4 mr-2" />
                    Online available
                  </div>
                )}
                {doctor.clinic_city && (
                  <div className="flex items-center text-sm text-gray-600">
                    <MapPin className="h-4 w-4 mr-2" />
                    {doctor.clinic_city}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Tabs */}
            <div className="card mb-6">
              <div className="flex border-b border-gray-200">
                <button
                  onClick={() => setSelectedTab('about')}
                  className={`px-4 py-2 font-medium ${
                    selectedTab === 'about'
                      ? 'text-primary-600 border-b-2 border-primary-600'
                      : 'text-gray-600'
                  }`}
                >
                  About
                </button>
                <button
                  onClick={() => setSelectedTab('availability')}
                  className={`px-4 py-2 font-medium ${
                    selectedTab === 'availability'
                      ? 'text-primary-600 border-b-2 border-primary-600'
                      : 'text-gray-600'
                  }`}
                >
                  Availability
                </button>
                <button
                  onClick={() => setSelectedTab('reviews')}
                  className={`px-4 py-2 font-medium ${
                    selectedTab === 'reviews'
                      ? 'text-primary-600 border-b-2 border-primary-600'
                      : 'text-gray-600'
                  }`}
                >
                  Reviews ({doctor.rating_count})
                </button>
              </div>

              {/* Tab Content */}
              <div className="py-6">
                {selectedTab === 'about' && (
                  <div className="space-y-6">
                    {/* Bio */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-3">
                        About
                      </h3>
                      <p className="text-gray-700 whitespace-pre-line">
                        {doctor.bio || 'No bio available.'}
                      </p>
                    </div>

                    {/* Qualifications */}
                    {doctor.qualifications && (
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                          <Award className="h-5 w-5 mr-2" />
                          Qualifications
                        </h3>
                        <p className="text-gray-700 whitespace-pre-line">
                          {doctor.qualifications}
                        </p>
                      </div>
                    )}

                    {/* Languages */}
                    {doctor.languages && doctor.languages.length > 0 && (
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                          <Languages className="h-5 w-5 mr-2" />
                          Languages
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          {doctor.languages.map((lang) => (
                            <span
                              key={lang}
                              className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm"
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
                        <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                          <MapPin className="h-5 w-5 mr-2" />
                          Clinic Location
                        </h3>
                        <div className="text-gray-700">
                          <p className="font-medium">{doctor.clinic_name}</p>
                          <p>{doctor.clinic_address}</p>
                          <p>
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
                      <div className="text-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
                      </div>
                    ) : slots.length === 0 ? (
                      <div className="text-center py-8">
                        <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                        <p className="text-gray-600">No available slots in the next 2 weeks</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {slots.map((slot) => (
                          <div
                            key={slot.id}
                            className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-primary-300 transition"
                          >
                            <div>
                              <p className="font-medium text-gray-900">
                                {new Date(slot.start_datetime).toLocaleDateString('en-US', {
                                  weekday: 'long',
                                  month: 'long',
                                  day: 'numeric'
                                })}
                              </p>
                              <p className="text-sm text-gray-600">
                                {new Date(slot.start_datetime).toLocaleTimeString('en-US', {
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                                {' - '}
                                {new Date(slot.end_datetime).toLocaleTimeString('en-US', {
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                                {' '}({slot.duration_minutes} min)
                              </p>
                              <p className="text-sm text-gray-500 mt-1">
                                {slot.is_online ? '💻 Online' : '🏥 In-Person'}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-lg font-bold text-primary-600 mb-2">
                                ${slot.price_display}
                              </p>
                              <button
                                onClick={() => handleBookSlot(slot.id)}
                                className="btn-primary text-sm"
                              >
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
                  <div className="text-center py-8">
                    <Star className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-600">Reviews coming soon</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="card sticky top-24">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Consultation Fees
              </h3>

              {/* Online Consultation */}
              {doctor.is_available_online && (
                <div className="mb-4 p-4 bg-primary-50 rounded-lg">
                  <div className="flex items-center mb-2">
                    <Video className="h-5 w-5 text-primary-600 mr-2" />
                    <span className="font-medium text-gray-900">
                      Online Consultation
                    </span>
                  </div>
                  <p className="text-2xl font-bold text-primary-600">
                    ${doctor.price_online}
                  </p>
                  <p className="text-sm text-gray-600 mt-1">per visit</p>
                </div>
              )}

              {/* In-Person Consultation */}
              {doctor.is_available_in_person && (
                <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center mb-2">
                    <MapPin className="h-5 w-5 text-gray-600 mr-2" />
                    <span className="font-medium text-gray-900">
                      In-Person Visit
                    </span>
                  </div>
                  <p className="text-2xl font-bold text-gray-900">
                    ${doctor.price_in_person}
                  </p>
                  <p className="text-sm text-gray-600 mt-1">per visit</p>
                </div>
              )}

              {/* Next Available */}
              {doctor.next_available_slot && (
                <div className="mb-6">
                  <p className="text-sm text-gray-600 mb-2">Next available:</p>
                  <p className="font-medium text-gray-900">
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
                  onClick={() => navigate(`/book/${doctor.user_id}`)}
                  className="w-full btn-primary flex items-center justify-center gap-2"
                >
                  <CalendarIcon className="h-5 w-5" />
                  Book Appointment
                </button>
                <button className="w-full btn-secondary flex items-center justify-center gap-2">
                  <MessageCircle className="h-5 w-5" />
                  Send Message
                </button>
              </div>

              {/* Status */}
              <div className="mt-6 pt-6 border-t border-gray-200">
                <div className="flex items-center text-sm">
                  {doctor.is_accepting_patients ? (
                    <>
                      <div className="h-2 w-2 bg-green-500 rounded-full mr-2"></div>
                      <span className="text-green-700">Accepting new patients</span>
                    </>
                  ) : (
                    <>
                      <div className="h-2 w-2 bg-red-500 rounded-full mr-2"></div>
                      <span className="text-red-700">Not accepting patients</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorDetail;