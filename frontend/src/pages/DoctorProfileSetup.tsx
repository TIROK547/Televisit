'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../contexts/AuthContext';
import {
  Save, Stethoscope, Award, DollarSign, MapPin,
  Video, CheckCircle
} from 'lucide-react';
import api from '../services/api';
import Header from '../components/Header';
import Footer from '../components/Footer';

interface Category {
  id: string;
  name: string;
  slug: string;
}

const DoctorProfileSetup: React.FC = () => {
  const { refreshUser } = useAuth();
  const router = useRouter();
  
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [hasProfile, setHasProfile] = useState(false);
  
  const [formData, setFormData] = useState({
    category_ids: [] as string[],
    medical_license_number: '',
    qualifications: '',
    experience_years: '',
    bio: '',
    languages: ['en'],
    is_available_online: true,
    is_available_in_person: false,
    price_per_visit_online: '',
    price_per_visit_in_person: '',
    clinic_name: '',
    clinic_address: '',
    clinic_city: '',
    clinic_state: '',
    clinic_country: '',
    clinic_postal_code: '',
  });

  useEffect(() => {
    fetchCategories();
    checkDoctorProfile();
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await api.get('/categories/');
      setCategories(response.data);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const checkDoctorProfile = async () => {
    try {
      const response = await api.get('/doctors/me/');
      if (response.data) {
        setHasProfile(true);
        // Populate form with existing data
        setFormData({
          category_ids: response.data.categories?.map((c: any) => c.id) || [],
          medical_license_number: response.data.medical_license_number || '',
          qualifications: response.data.qualifications || '',
          experience_years: response.data.experience_years || '',
          bio: response.data.bio || '',
          languages: response.data.languages || ['en'],
          is_available_online: response.data.is_available_online ?? true,
          is_available_in_person: response.data.is_available_in_person ?? false,
          price_per_visit_online: response.data.price_per_visit_online ? (response.data.price_per_visit_online / 100).toString() : '',
          price_per_visit_in_person: response.data.price_per_visit_in_person ? (response.data.price_per_visit_in_person / 100).toString() : '',
          clinic_name: response.data.clinic_name || '',
          clinic_address: response.data.clinic_address || '',
          clinic_city: response.data.clinic_city || '',
          clinic_state: response.data.clinic_state || '',
          clinic_country: response.data.clinic_country || '',
          clinic_postal_code: response.data.clinic_postal_code || '',
        });
      }
    } catch (error: any) {
      if (error.response?.status !== 404) {
        console.error('Error fetching doctor profile:', error);
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData({ ...formData, [name]: checked });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleCategoryToggle = (categoryId: string) => {
    setFormData(prev => ({
      ...prev,
      category_ids: prev.category_ids.includes(categoryId)
        ? prev.category_ids.filter(id => id !== categoryId)
        : [...prev.category_ids, categoryId]
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(false);

    try {
      const submitData = {
        ...formData,
        price_per_visit_online: Math.round(parseFloat(formData.price_per_visit_online || '0') * 100),
        price_per_visit_in_person: Math.round(parseFloat(formData.price_per_visit_in_person || '0') * 100),
      };

      if (hasProfile) {
        await api.patch('/doctors/me/', submitData);
      } else {
        await api.post('/doctors/me/', submitData);
      }
      
      await refreshUser();
      setSuccess(true);
      setTimeout(() => router.push('/dashboard'), 2000);
    } catch (error: any) {
      console.error('Error updating doctor profile:', error);
      alert(error.response?.data?.detail || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            {hasProfile ? 'Update Your Professional Profile' : 'Complete Your Doctor Profile'}
          </h1>
          <p className="text-gray-600 mt-2">
            Fill in your professional information to start accepting patients
          </p>
        </div>

        {!hasProfile && (
          <div className="mb-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <p className="text-yellow-800 text-sm">
              <strong>⚠ Profile Incomplete:</strong> You need to complete your doctor profile 
              to appear in patient searches and accept appointments.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Specialties */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <Stethoscope className="h-5 w-5 mr-2" />
              Medical Specialties *
            </h3>
            <p className="text-sm text-gray-600 mb-4">Select all that apply</p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {categories.map(category => (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => handleCategoryToggle(category.id)}
                  className={`p-3 border-2 rounded-lg text-sm transition-all ${
                    formData.category_ids.includes(category.id)
                      ? 'border-primary-600 bg-primary-50 text-primary-900'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  {category.name}
                </button>
              ))}
            </div>
          </div>

          {/* Professional Information */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <Award className="h-5 w-5 mr-2" />
              Professional Information
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Medical License Number *
                </label>
                <input
                  type="text"
                  name="medical_license_number"
                  value={formData.medical_license_number}
                  onChange={handleChange}
                  className="input-field"
                  required
                  placeholder="MD123456"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Experience *
                </label>
                <select
                  name="experience_years"
                  value={formData.experience_years}
                  onChange={handleChange}
                  className="input-field"
                  required
                >
                  <option value="">Select experience</option>
                  <option value="0-2">0-2 years</option>
                  <option value="3-5">3-5 years</option>
                  <option value="6-10">6-10 years</option>
                  <option value="10+">10+ years</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Qualifications & Education *
                </label>
                <textarea
                  name="qualifications"
                  value={formData.qualifications}
                  onChange={handleChange}
                  rows={4}
                  className="input-field"
                  required
                  placeholder="MD from Harvard Medical School&#10;Board Certified in Cardiology&#10;Fellowship in Advanced Cardiac Care"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Bio *
                </label>
                <textarea
                  name="bio"
                  value={formData.bio}
                  onChange={handleChange}
                  rows={4}
                  className="input-field"
                  required
                  placeholder="Tell patients about yourself, your approach to care, and your expertise..."
                />
              </div>
            </div>
          </div>

          {/* Availability & Pricing */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <DollarSign className="h-5 w-5 mr-2" />
              Availability & Pricing
            </h3>
            
            <div className="space-y-4">
              {/* Availability Checkboxes */}
              <div>
                <label className="flex items-center space-x-2 mb-3">
                  <input
                    type="checkbox"
                    name="is_available_online"
                    checked={formData.is_available_online}
                    onChange={handleChange}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                  <Video className="h-5 w-5 text-gray-600" />
                  <span className="text-sm font-medium text-gray-700">
                    Available for Online Consultations
                  </span>
                </label>

                {formData.is_available_online && (
                  <div className="ml-11">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Online Consultation Price (USD) *
                    </label>
                    <div className="relative max-w-xs">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                        $
                      </span>
                      <input
                        type="number"
                        name="price_per_visit_online"
                        value={formData.price_per_visit_online}
                        onChange={handleChange}
                        className="input-field pl-8"
                        min="0"
                        step="0.01"
                        required={formData.is_available_online}
                        placeholder="50.00"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="flex items-center space-x-2 mb-3">
                  <input
                    type="checkbox"
                    name="is_available_in_person"
                    checked={formData.is_available_in_person}
                    onChange={handleChange}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                  <MapPin className="h-5 w-5 text-gray-600" />
                  <span className="text-sm font-medium text-gray-700">
                    Available for In-Person Visits
                  </span>
                </label>

                {formData.is_available_in_person && (
                  <div className="ml-11">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      In-Person Visit Price (USD) *
                    </label>
                    <div className="relative max-w-xs">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                        $
                      </span>
                      <input
                        type="number"
                        name="price_per_visit_in_person"
                        value={formData.price_per_visit_in_person}
                        onChange={handleChange}
                        className="input-field pl-8"
                        min="0"
                        step="0.01"
                        required={formData.is_available_in_person}
                        placeholder="80.00"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Clinic Information */}
          {formData.is_available_in_person && (
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <MapPin className="h-5 w-5 mr-2" />
                Clinic Information
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Clinic Name *
                  </label>
                  <input
                    type="text"
                    name="clinic_name"
                    value={formData.clinic_name}
                    onChange={handleChange}
                    className="input-field"
                    required={formData.is_available_in_person}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Clinic Address *
                  </label>
                  <input
                    type="text"
                    name="clinic_address"
                    value={formData.clinic_address}
                    onChange={handleChange}
                    className="input-field"
                    required={formData.is_available_in_person}
                  />
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      City *
                    </label>
                    <input
                      type="text"
                      name="clinic_city"
                      value={formData.clinic_city}
                      onChange={handleChange}
                      className="input-field"
                      required={formData.is_available_in_person}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      State
                    </label>
                    <input
                      type="text"
                      name="clinic_state"
                      value={formData.clinic_state}
                      onChange={handleChange}
                      className="input-field"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Country *
                    </label>
                    <input
                      type="text"
                      name="clinic_country"
                      value={formData.clinic_country}
                      onChange={handleChange}
                      className="input-field"
                      required={formData.is_available_in_person}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => router.push('/dashboard')}
              className="btn-secondary"
            >
              Cancel
            </button>
            
            <button
              type="submit"
              disabled={loading || formData.category_ids.length === 0}
              className="btn-primary flex items-center"
            >
              {loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-5 w-5 mr-2" />
                  {hasProfile ? 'Update Profile' : 'Complete Profile'}
                </>
              )}
            </button>
          </div>

          {/* Success Message */}
          {success && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-green-800 text-sm font-medium flex items-center">
                <CheckCircle className="h-5 w-5 mr-2" />
                Profile saved successfully! Redirecting to dashboard...
              </p>
            </div>
          )}
        </form>
      </div>
      <Footer />
    </div>
  );
};

export default DoctorProfileSetup;