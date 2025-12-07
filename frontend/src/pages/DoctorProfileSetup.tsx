'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../contexts/AuthContext';
import {
  Save, Stethoscope, Award, DollarSign, MapPin,
  Video, CheckCircle, ChevronRight, ChevronLeft, Home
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

  const [currentStep, setCurrentStep] = useState(1);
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

  const steps = [
    {
      id: 1,
      title: 'Specialties',
      icon: Stethoscope,
      description: 'Select your medical specialties',
    },
    {
      id: 2,
      title: 'Professional Info',
      icon: Award,
      description: 'License & qualifications',
    },
    {
      id: 3,
      title: 'Pricing',
      icon: DollarSign,
      description: 'Set your consultation rates',
    },
    {
      id: 4,
      title: 'Clinic Details',
      icon: MapPin,
      description: 'Location information (optional)',
    },
  ];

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

  const isStepValid = (step: number): boolean => {
    switch (step) {
      case 1:
        return formData.category_ids.length > 0;
      case 2:
        return !!(formData.medical_license_number && formData.qualifications && formData.bio && formData.experience_years);
      case 3:
        return !!(formData.price_per_visit_online || formData.price_per_visit_in_person);
      case 4:
        return !formData.is_available_in_person || !!(formData.clinic_name && formData.clinic_address && formData.clinic_city);
      default:
        return false;
    }
  };

  const handleNext = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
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

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-100 rounded-full mb-4">
                <Stethoscope className="h-8 w-8 text-primary-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Select Your Specialties</h2>
              <p className="text-gray-600">Choose all medical specialties that apply to your practice</p>
            </div>

            <div className="card">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {categories.map(category => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => handleCategoryToggle(category.id)}
                    className={`p-4 border-2 rounded-xl text-sm font-medium transition-all ${
                      formData.category_ids.includes(category.id)
                        ? 'border-primary-600 bg-primary-50 text-primary-900 shadow-lg scale-105'
                        : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
                    }`}
                  >
                    <CheckCircle className={`h-5 w-5 mx-auto mb-2 ${
                      formData.category_ids.includes(category.id) ? 'text-primary-600' : 'text-gray-300'
                    }`} />
                    {category.name}
                  </button>
                ))}
              </div>
              {formData.category_ids.length === 0 && (
                <p className="text-sm text-red-600 mt-4 text-center">
                  ⚠️ Please select at least one specialty
                </p>
              )}
              {formData.category_ids.length > 0 && (
                <p className="text-sm text-green-600 mt-4 text-center font-medium">
                  ✓ {formData.category_ids.length} {formData.category_ids.length === 1 ? 'specialty' : 'specialties'} selected
                </p>
              )}
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-100 rounded-full mb-4">
                <Award className="h-8 w-8 text-primary-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Professional Information</h2>
              <p className="text-gray-600">Tell us about your qualifications and experience</p>
            </div>

            <div className="card space-y-4">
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
                >
                  <option value="">Select your experience level</option>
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
                  placeholder="e.g., MD from Harvard Medical School&#10;Board Certified in Cardiology&#10;Fellowship in Advanced Cardiac Care"
                />
                <p className="text-xs text-gray-500 mt-1">List your degrees, certifications, and board certifications</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  About You *
                </label>
                <textarea
                  name="bio"
                  value={formData.bio}
                  onChange={handleChange}
                  rows={4}
                  className="input-field"
                  placeholder="Tell patients about yourself, your approach to care, and your expertise..."
                />
                <p className="text-xs text-gray-500 mt-1">This will be shown to patients on your profile</p>
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-100 rounded-full mb-4">
                <DollarSign className="h-8 w-8 text-primary-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Set Your Consultation Rates</h2>
              <p className="text-gray-600">Choose how you want to see patients and set your prices</p>
            </div>

            <div className="card space-y-6">
              <div>
                <label className="flex items-center space-x-3 mb-4 p-4 bg-green-50 rounded-xl cursor-pointer hover:bg-green-100 transition">
                  <input
                    type="checkbox"
                    name="is_available_online"
                    checked={formData.is_available_online}
                    onChange={handleChange}
                    className="h-5 w-5 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                  <Video className="h-6 w-6 text-green-600" />
                  <div className="flex-1">
                    <span className="text-sm font-semibold text-gray-900">
                      Available for Online Consultations
                    </span>
                    <p className="text-xs text-gray-600">Video calls with patients from anywhere</p>
                  </div>
                </label>

                {formData.is_available_online && (
                  <div className="ml-14 mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Online Consultation Price (USD) *
                    </label>
                    <div className="relative max-w-xs">
                      <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500 text-lg font-semibold">
                        $
                      </span>
                      <input
                        type="number"
                        name="price_per_visit_online"
                        value={formData.price_per_visit_online}
                        onChange={handleChange}
                        className="input-field pl-10 text-lg font-semibold"
                        min="0"
                        step="0.01"
                        placeholder="50.00"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="flex items-center space-x-3 mb-4 p-4 bg-blue-50 rounded-xl cursor-pointer hover:bg-blue-100 transition">
                  <input
                    type="checkbox"
                    name="is_available_in_person"
                    checked={formData.is_available_in_person}
                    onChange={handleChange}
                    className="h-5 w-5 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                  <MapPin className="h-6 w-6 text-blue-600" />
                  <div className="flex-1">
                    <span className="text-sm font-semibold text-gray-900">
                      Available for In-Person Visits
                    </span>
                    <p className="text-xs text-gray-600">See patients at your clinic</p>
                  </div>
                </label>

                {formData.is_available_in_person && (
                  <div className="ml-14">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      In-Person Visit Price (USD) *
                    </label>
                    <div className="relative max-w-xs">
                      <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500 text-lg font-semibold">
                        $
                      </span>
                      <input
                        type="number"
                        name="price_per_visit_in_person"
                        value={formData.price_per_visit_in_person}
                        onChange={handleChange}
                        className="input-field pl-10 text-lg font-semibold"
                        min="0"
                        step="0.01"
                        placeholder="80.00"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-100 rounded-full mb-4">
                <MapPin className="h-8 w-8 text-primary-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Clinic Information</h2>
              <p className="text-gray-600">
                {formData.is_available_in_person
                  ? 'Add your clinic location for in-person visits'
                  : 'Optional: Add your clinic information'}
              </p>
            </div>

            {!formData.is_available_in_person && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-center">
                <p className="text-sm text-blue-800">
                  <strong>💡 Tip:</strong> Since you're only offering online consultations, you can skip this step.
                </p>
              </div>
            )}

            <div className="card space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Clinic Name {formData.is_available_in_person && '*'}
                </label>
                <input
                  type="text"
                  name="clinic_name"
                  value={formData.clinic_name}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="e.g., Downtown Medical Center"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Clinic Address {formData.is_available_in_person && '*'}
                </label>
                <input
                  type="text"
                  name="clinic_address"
                  value={formData.clinic_address}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="Street address"
                />
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    City {formData.is_available_in_person && '*'}
                  </label>
                  <input
                    type="text"
                    name="clinic_city"
                    value={formData.clinic_city}
                    onChange={handleChange}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    State/Province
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
                    Country {formData.is_available_in_person && '*'}
                  </label>
                  <input
                    type="text"
                    name="clinic_country"
                    value={formData.clinic_country}
                    onChange={handleChange}
                    className="input-field"
                  />
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      <Header />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            {steps.map((step, index) => {
              const Icon = step.icon;
              const isActive = currentStep === step.id;
              const isCompleted = currentStep > step.id || isStepValid(step.id);

              return (
                <React.Fragment key={step.id}>
                  <div className="flex flex-col items-center flex-1">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center mb-2 transition-all ${
                        isCompleted
                          ? 'bg-green-500 text-white shadow-lg scale-110'
                          : isActive
                          ? 'bg-primary-600 text-white shadow-lg scale-110'
                          : 'bg-gray-200 text-gray-600'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle className="h-6 w-6" />
                      ) : (
                        <Icon className="h-6 w-6" />
                      )}
                    </div>
                    <span className={`text-xs font-medium text-center ${
                      isActive ? 'text-primary-600' : isCompleted ? 'text-green-600' : 'text-gray-600'
                    }`}>
                      {step.title}
                    </span>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`flex-1 h-1 mx-2 rounded-full ${
                      currentStep > step.id ? 'bg-green-500' : 'bg-gray-200'
                    }`} />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit}>
          {renderStepContent()}

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between mt-8">
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => router.push('/dashboard')}
                className="btn-secondary flex items-center"
              >
                <Home className="h-5 w-5 mr-2" />
                Back to Dashboard
              </button>
            </div>

            <div className="flex gap-3">
              {currentStep > 1 && (
                <button
                  type="button"
                  onClick={handlePrevious}
                  className="btn-secondary flex items-center"
                >
                  <ChevronLeft className="h-5 w-5 mr-2" />
                  Previous
                </button>
              )}

              {currentStep < steps.length ? (
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={!isStepValid(currentStep)}
                  className="btn-primary flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                  <ChevronRight className="h-5 w-5 ml-2" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={loading || !isStepValid(currentStep)}
                  className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-bold py-3 px-6 rounded-xl transition-all flex items-center disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl"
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
              )}
            </div>
          </div>

          {/* Success Message */}
          {success && (
            <div className="mt-6 bg-green-50 border border-green-200 rounded-xl p-4">
              <p className="text-green-800 text-sm font-medium flex items-center justify-center">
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
