'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search, Filter, Star, MapPin, Video, Users, Clock, ChevronRight,
  Award, X, DollarSign, Stethoscope, Brain, Sparkles
} from 'lucide-react';
import api from '../services/api';
import Header from '../components/Header';
import Footer from '../components/Footer';

interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string;
  doctor_count: number;
}

interface Doctor {
  id: string;
  user_id: string;
  full_name: string;
  avatar: string;
  categories: Category[];
  experience_years: string;
  bio: string;
  is_available_online: boolean;
  is_available_in_person: boolean;
  price_online: number;
  price_in_person: number;
  currency: string;
  clinic_city: string;
  clinic_country: string;
  rating_average: number;
  rating_count: number;
  is_accepting_patients: boolean;
  is_featured: boolean;
}

const DoctorsList: React.FC = () => {
  const router = useRouter();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState('');
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showAISuggestionModal, setShowAISuggestionModal] = useState(false);

  useEffect(() => {
    fetchCategories();
    fetchDoctors();

    // Check if user has dismissed the AI suggestion modal before
    const hasSeenAISuggestion = localStorage.getItem('hasSeenAISuggestion');
    if (!hasSeenAISuggestion) {
      // Show modal after a short delay to let the page load
      setTimeout(() => setShowAISuggestionModal(true), 1000);
    }
  }, []);

  useEffect(() => {
    fetchDoctors();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory, minPrice, maxPrice, minRating, onlineOnly, searchTerm]);

  const fetchCategories = async () => {
    try {
      const response = await api.get('/categories/');
      setCategories(response.data);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const fetchDoctors = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (searchTerm) params.search = searchTerm;
      if (selectedCategory) params.category = selectedCategory;
      if (minPrice) params.min_price = minPrice;
      if (maxPrice) params.max_price = maxPrice;
      if (minRating) params.min_rating = minRating;
      if (onlineOnly) params.online = 'true';

      const response = await api.get('/doctors/', { params });
      setDoctors(response.data.results || response.data);
    } catch (error) {
      console.error('Error fetching doctors:', error);
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = () => {
    setSelectedCategory('');
    setMinPrice('');
    setMaxPrice('');
    setMinRating('');
    setOnlineOnly(false);
    setSearchTerm('');
  };

  const handleDismissModal = (dontAskAgain: boolean) => {
    if (dontAskAgain) {
      localStorage.setItem('hasSeenAISuggestion', 'true');
    }
    setShowAISuggestionModal(false);
  };

  const handleTryAI = () => {
    localStorage.setItem('hasSeenAISuggestion', 'true');
    router.push('/ai-booking');
  };

  const hasActiveFilters = selectedCategory || minPrice || maxPrice || minRating || onlineOnly || searchTerm;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex flex-col">
      <Header />

      {/* AI Suggestion Modal */}
      {showAISuggestionModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                <Brain className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Try Our AI Health Assistant</h3>
                <p className="text-sm text-gray-600">Get personalized recommendations</p>
              </div>
            </div>

            <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-4 mb-4">
              <div className="flex items-start gap-2 mb-2">
                <Sparkles className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-gray-700">
                  Instead of browsing manually, describe your symptoms and let our AI recommend
                  the right specialist for you!
                </p>
              </div>
            </div>

            <div className="space-y-2 mb-6">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <div className="w-1.5 h-1.5 bg-blue-600 rounded-full"></div>
                <span>Instant medical field recommendations</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <div className="w-1.5 h-1.5 bg-blue-600 rounded-full"></div>
                <span>Emergency detection for urgent cases</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <div className="w-1.5 h-1.5 bg-blue-600 rounded-full"></div>
                <span>Save time finding the right doctor</span>
              </div>
            </div>

            <div className="flex gap-3 mb-4">
              <button
                onClick={handleTryAI}
                className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-4 rounded-xl font-semibold hover:from-blue-700 hover:to-purple-700 transition-all flex items-center justify-center gap-2"
              >
                <Brain className="h-4 w-4" />
                Try AI Assistant
              </button>
              <button
                onClick={() => handleDismissModal(false)}
                className="flex-1 bg-gray-200 text-gray-700 py-3 px-4 rounded-xl font-semibold hover:bg-gray-300 transition-all"
              >
                Browse Manually
              </button>
            </div>

            <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
              <input
                type="checkbox"
                onChange={(e) => {
                  if (e.target.checked) {
                    handleDismissModal(true);
                  }
                }}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Don't show this again</span>
            </label>
          </div>
        </div>
      )}

      <div className="flex-1 relative overflow-hidden">
      {/* Decorative Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000"></div>
      </div>

      {/* Header */}
      <div className="relative bg-white/80 backdrop-blur-lg border-b border-gray-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-4xl font-extrabold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                Find Your Doctor
              </h1>
              <p className="mt-2 text-lg text-gray-600">
                Connect with expert healthcare professionals
              </p>
            </div>
            <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-primary-50 to-blue-50 border border-primary-200 rounded-2xl">
              <Stethoscope className="h-5 w-5 text-primary-600" />
              <span className="text-sm font-semibold text-gray-700">
                {doctors.length} Doctors Available
              </span>
            </div>
          </div>

          {/* Search Bar */}
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name, specialty, or condition..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-12 pr-4 py-3.5 border-2 border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all bg-white"
              />
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-6 py-3.5 border-2 rounded-xl font-semibold transition-all ${
                showFilters || hasActiveFilters
                  ? 'bg-gradient-to-r from-primary-600 to-blue-600 text-white border-transparent shadow-lg'
                  : 'bg-white text-gray-700 border-gray-200 hover:border-primary-300 hover:shadow-md'
              }`}
            >
              <Filter className="h-5 w-5" />
              <span className="hidden sm:inline">Filters</span>
              {hasActiveFilters && (
                <span className="bg-white text-primary-600 rounded-full h-6 w-6 flex items-center justify-center text-xs font-bold">
                  !
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-4 gap-8">
          {/* Sidebar - Filters */}
          <div className={`lg:col-span-1 ${showFilters ? 'block' : 'hidden lg:block'}`}>
            <div className="bg-white rounded-3xl shadow-xl p-6 border border-gray-100 sticky top-28">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-gradient-to-br from-primary-600 to-blue-600 rounded-xl">
                    <Filter className="h-5 w-5 text-white" />
                  </div>
                  <h2 className="text-xl font-bold text-gray-900">Filters</h2>
                </div>
                {hasActiveFilters && (
                  <button
                    onClick={clearFilters}
                    className="flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700 font-semibold transition"
                  >
                    <X className="h-4 w-4" />
                    Clear
                  </button>
                )}
              </div>

              {/* Categories */}
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Specialty
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="block w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all bg-white"
                >
                  <option value="">All Specialties</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.slug}>
                      {cat.icon} {cat.name} ({cat.doctor_count})
                    </option>
                  ))}
                </select>
              </div>

              {/* Price Range */}
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  <DollarSign className="h-4 w-4 inline mr-1" />
                  Price Range
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    placeholder="Min"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="block w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all text-sm"
                  />
                  <input
                    type="number"
                    placeholder="Max"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="block w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all text-sm"
                  />
                </div>
              </div>

              {/* Minimum Rating */}
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  <Star className="h-4 w-4 inline mr-1 text-yellow-400 fill-current" />
                  Minimum Rating
                </label>
                <select
                  value={minRating}
                  onChange={(e) => setMinRating(e.target.value)}
                  className="block w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all bg-white"
                >
                  <option value="">Any Rating</option>
                  <option value="3">3+ Stars</option>
                  <option value="4">4+ Stars</option>
                  <option value="4.5">4.5+ Stars</option>
                </select>
              </div>

              {/* Online Only */}
              <div className="mb-6 p-4 bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200 rounded-xl">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlineOnly}
                    onChange={(e) => setOnlineOnly(e.target.checked)}
                    className="h-5 w-5 text-green-600 focus:ring-green-500 border-gray-300 rounded cursor-pointer"
                  />
                  <div className="ml-3 flex-1">
                    <span className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                      <Video className="h-4 w-4 text-green-600" />
                      Online consultations only
                    </span>
                    <p className="text-xs text-gray-600 mt-1">
                      Connect from anywhere
                    </p>
                  </div>
                </label>
              </div>

              {/* Quick Stats */}
              <div className="pt-6 border-t border-gray-200">
                <div className="grid grid-cols-2 gap-3">
                  <div className="text-center p-3 bg-gradient-to-br from-blue-50 to-primary-50 rounded-xl">
                    <div className="text-2xl font-bold text-primary-600">{doctors.length}</div>
                    <div className="text-xs text-gray-600 mt-1">Doctors</div>
                  </div>
                  <div className="text-center p-3 bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl">
                    <div className="text-2xl font-bold text-purple-600">{categories.length}</div>
                    <div className="text-xs text-gray-600 mt-1">Specialties</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content - Doctors List */}
          <div className="lg:col-span-3">
            {/* Results Count */}
            <div className="mb-6 flex items-center justify-between">
              <div className="text-gray-700">
                {loading ? (
                  <span className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-600"></div>
                    Searching for doctors...
                  </span>
                ) : (
                  <span className="text-lg">
                    <span className="font-bold text-gray-900">{doctors.length}</span> doctors found
                    {hasActiveFilters && (
                      <span className="ml-2 text-sm text-gray-500">
                        (filtered)
                      </span>
                    )}
                  </span>
                )}
              </div>
            </div>

            {/* Doctors Grid */}
            {loading ? (
              <div className="grid md:grid-cols-2 gap-6">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="bg-white rounded-3xl shadow-lg border border-gray-100 p-6 animate-pulse">
                    <div className="flex items-start gap-4">
                      <div className="h-20 w-20 bg-gray-200 rounded-full"></div>
                      <div className="flex-1 space-y-3">
                        <div className="h-6 bg-gray-200 rounded-lg w-3/4"></div>
                        <div className="h-4 bg-gray-200 rounded-lg w-1/2"></div>
                        <div className="h-4 bg-gray-200 rounded-lg w-full"></div>
                        <div className="h-4 bg-gray-200 rounded-lg w-2/3"></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : doctors.length === 0 ? (
              <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 p-12 text-center">
                <div className="inline-flex p-6 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full mb-6">
                  <Users className="h-16 w-16 text-gray-400" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">
                  No doctors found
                </h3>
                <p className="text-gray-600 mb-6 max-w-md mx-auto">
                  We couldn't find any doctors matching your criteria. Try adjusting your filters or search terms to see more results.
                </p>
                {hasActiveFilters && (
                  <button
                    onClick={clearFilters}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-primary-600 to-blue-600 text-white font-semibold rounded-xl hover:shadow-xl transition-all"
                  >
                    <X className="h-5 w-5" />
                    Clear All Filters
                  </button>
                )}
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-6">
                {doctors.map((doctor) => (
                  <Link
                    key={doctor.user_id}
                    href={`/doctors/${doctor.user_id}`}
                    className="group bg-white rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-300 cursor-pointer border border-gray-100 overflow-hidden transform hover:scale-[1.02]"
                  >
                    <div className="p-6">
                      {doctor.is_featured && (
                        <div className="mb-4">
                          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold bg-gradient-to-r from-yellow-400 to-amber-500 text-white shadow-md">
                            <Award className="h-3.5 w-3.5" />
                            Featured Doctor
                          </span>
                        </div>
                      )}

                      <div className="flex items-start gap-4 mb-4">
                        {/* Avatar */}
                        <div className="relative">
                          <img
                            src={doctor.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.full_name)}&size=80&background=3b82f6&color=fff&bold=true`}
                            alt={doctor.full_name}
                            className="h-20 w-20 rounded-2xl object-cover ring-4 ring-primary-100 group-hover:ring-primary-200 transition-all"
                          />
                          {doctor.is_accepting_patients && (
                            <div className="absolute -bottom-1 -right-1 h-6 w-6 bg-green-500 rounded-full border-4 border-white flex items-center justify-center">
                              <div className="h-2 w-2 bg-white rounded-full"></div>
                            </div>
                          )}
                        </div>

                        <div className="flex-1">
                          <h3 className="text-xl font-bold text-gray-900 mb-1 group-hover:text-primary-600 transition-colors">
                            {doctor.full_name}
                          </h3>

                          {/* Categories */}
                          <div className="flex flex-wrap gap-2 mb-2">
                            {doctor.categories.slice(0, 2).map((cat) => (
                              <span
                                key={cat.id}
                                className="inline-flex items-center gap-1 text-xs px-2.5 py-1 bg-gradient-to-r from-primary-50 to-blue-50 text-primary-700 rounded-lg font-medium border border-primary-200"
                              >
                                {cat.name}
                              </span>
                            ))}
                            {doctor.categories.length > 2 && (
                              <span className="text-xs px-2.5 py-1 bg-gray-100 text-gray-600 rounded-lg font-medium">
                                +{doctor.categories.length - 2}
                              </span>
                            )}
                          </div>

                          {/* Rating */}
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1 px-2.5 py-1 bg-gradient-to-r from-yellow-50 to-amber-50 rounded-lg border border-yellow-200">
                              <Star className="h-4 w-4 text-yellow-500 fill-current" />
                              <span className="text-sm font-bold text-gray-900">
                                {Number(doctor.rating_average || 0).toFixed(1)}
                              </span>
                            </div>
                            <span className="text-sm text-gray-500">
                              ({doctor.rating_count} reviews)
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Bio Preview */}
                      <p className="text-sm text-gray-600 mb-4 line-clamp-2 leading-relaxed">
                        {doctor.bio || 'Experienced healthcare professional dedicated to providing quality care.'}
                      </p>

                      {/* Details */}
                      <div className="flex flex-wrap gap-3 mb-4">
                        {doctor.experience_years && (
                          <div className="flex items-center gap-1.5 text-sm text-gray-600 bg-gray-50 px-3 py-1.5 rounded-lg">
                            <Clock className="h-4 w-4 text-primary-600" />
                            <span className="font-medium">{doctor.experience_years}</span>
                          </div>
                        )}
                        {doctor.clinic_city && (
                          <div className="flex items-center gap-1.5 text-sm text-gray-600 bg-gray-50 px-3 py-1.5 rounded-lg">
                            <MapPin className="h-4 w-4 text-primary-600" />
                            <span className="font-medium">{doctor.clinic_city}</span>
                          </div>
                        )}
                        {doctor.is_available_online && (
                          <div className="flex items-center gap-1.5 text-sm text-white bg-gradient-to-r from-green-500 to-emerald-500 px-3 py-1.5 rounded-lg font-medium shadow-sm">
                            <Video className="h-4 w-4" />
                            Online
                          </div>
                        )}
                      </div>

                      {/* Price & CTA */}
                      <div className="flex items-center justify-between pt-4 border-t-2 border-gray-100">
                        <div>
                          <span className="text-xs text-gray-500 uppercase tracking-wide font-semibold">From </span>
                          <span className="text-2xl font-bold bg-gradient-to-r from-primary-600 to-blue-600 bg-clip-text text-transparent">
                            ${doctor.price_online}
                          </span>
                          <span className="text-sm text-gray-600"> / visit</span>
                        </div>
                        <div className="flex items-center gap-2 text-primary-600 font-semibold group-hover:gap-3 transition-all">
                          View Profile
                          <div className="p-1.5 bg-gradient-to-r from-primary-600 to-blue-600 rounded-lg group-hover:shadow-lg transition-all">
                            <ChevronRight className="h-4 w-4 text-white" />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Hover Gradient Border */}
                    <div className="h-1 bg-gradient-to-r from-primary-600 via-blue-600 to-purple-600 transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left"></div>
                  </Link>
                ))}
              </div>
            )}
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
      </div>
      <Footer />
    </div>
  );
};

export default DoctorsList;
