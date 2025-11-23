import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Filter, Star, MapPin, Video, Users, Clock, ChevronRight } from 'lucide-react';
import api from '../services/api';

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

  useEffect(() => {
    fetchCategories();
    fetchDoctors();
  }, []);

  useEffect(() => {
    fetchDoctors();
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

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Find a Doctor</h1>
          
          {/* Search Bar */}
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name, specialty, or condition..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input-field pl-10"
              />
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="btn-secondary flex items-center gap-2"
            >
              <Filter className="h-5 w-5" />
              Filters
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-4 gap-8">
          {/* Sidebar - Filters */}
          <div className={`lg:col-span-1 ${showFilters ? 'block' : 'hidden lg:block'}`}>
            <div className="card sticky top-24">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">Filters</h2>
                <button
                  onClick={clearFilters}
                  className="text-sm text-primary-600 hover:text-primary-700"
                >
                  Clear All
                </button>
              </div>

              {/* Categories */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Specialty
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.key)}
                  className="input-field"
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
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Price Range
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    placeholder="Min"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="input-field"
                  />
                  <input
                    type="number"
                    placeholder="Max"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>

              {/* Minimum Rating */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Minimum Rating
                </label>
                <select
                  value={minRating}
                  onChange={(e) => setMinRating(e.target.value)}
                  className="input-field"
                >
                  <option value="">Any Rating</option>
                  <option value="4">4+ Stars</option>
                  <option value="4.5">4.5+ Stars</option>
                </select>
              </div>

              {/* Online Only */}
              <div className="mb-6">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={onlineOnly}
                    onChange={(e) => setOnlineOnly(e.target.checked)}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                  <span className="ml-2 text-sm text-gray-700">
                    Online consultations only
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* Main Content - Doctors List */}
          <div className="lg:col-span-3">
            {/* Results Count */}
            <div className="mb-6">
              <p className="text-gray-600">
                {loading ? 'Loading...' : `${doctors.length} doctors found`}
              </p>
            </div>

            {/* Doctors Grid */}
            {loading ? (
              <div className="grid md:grid-cols-2 gap-6">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="card animate-pulse">
                    <div className="h-48 bg-gray-200 rounded-lg"></div>
                  </div>
                ))}
              </div>
            ) : doctors.length === 0 ? (
              <div className="card text-center py-12">
                <Users className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No doctors found
                </h3>
                <p className="text-gray-600 mb-4">
                  Try adjusting your filters or search terms
                </p>
                <button onClick={clearFilters} className="btn-primary">
                  Clear Filters
                </button>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-6">
                {doctors.map((doctor) => (
                  <Link
                    key={doctor.user_id}
                    to={`/doctors/${doctor.user_id}`}
                    className="card hover:shadow-lg transition-shadow cursor-pointer"
                  >
                    {doctor.is_featured && (
                      <div className="mb-2">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                          ⭐ Featured
                        </span>
                      </div>
                    )}

                    <div className="flex items-start gap-4">
                      {/* Avatar */}
                      <img
                        src={doctor.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.full_name)}&size=80`}
                        alt={doctor.full_name}
                        className="h-20 w-20 rounded-full object-cover"
                      />

                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 mb-1">
                          {doctor.full_name}
                        </h3>

                        {/* Categories */}
                        <div className="flex flex-wrap gap-1 mb-2">
                          {doctor.categories.slice(0, 2).map((cat) => (
                            <span
                              key={cat.id}
                              className="text-xs px-2 py-1 bg-primary-50 text-primary-700 rounded"
                            >
                              {cat.name}
                            </span>
                          ))}
                        </div>

                        {/* Rating */}
                        <div className="flex items-center gap-2 mb-2">
                          <div className="flex items-center">
                            <Star className="h-4 w-4 text-yellow-400 fill-current" />
                            <span className="ml-1 text-sm font-medium text-gray-900">
                              {Number(doctor.rating_average || 0).toFixed(1)}
                            </span>
                          </div>
                          <span className="text-sm text-gray-500">
                            ({doctor.rating_count} reviews)
                          </span>
                        </div>

                        {/* Bio Preview */}
                        <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                          {doctor.bio}
                        </p>

                        {/* Details */}
                        <div className="flex flex-wrap gap-3 text-sm text-gray-600 mb-3">
                          {doctor.experience_years && (
                            <div className="flex items-center gap-1">
                              <Clock className="h-4 w-4" />
                              {doctor.experience_years}
                            </div>
                          )}
                          {doctor.clinic_city && (
                            <div className="flex items-center gap-1">
                              <MapPin className="h-4 w-4" />
                              {doctor.clinic_city}
                            </div>
                          )}
                          {doctor.is_available_online && (
                            <div className="flex items-center gap-1 text-green-600">
                              <Video className="h-4 w-4" />
                              Online
                            </div>
                          )}
                        </div>

                        {/* Price & CTA */}
                        <div className="flex items-center justify-between pt-3 border-t border-gray-200">
                          <div>
                            <span className="text-sm text-gray-600">From </span>
                            <span className="text-lg font-bold text-primary-600">
                              ${doctor.price_online}
                            </span>
                            <span className="text-sm text-gray-600"> / visit</span>
                          </div>
                          <div className="flex items-center text-primary-600 font-medium">
                            View Profile
                            <ChevronRight className="h-5 w-5 ml-1" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorsList;