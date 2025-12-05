'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../contexts/AuthContext';
import { User, Phone, MapPin, Calendar, Save, Camera, DollarSign, Video } from 'lucide-react';
import api from '../services/api';
import Header from '../components/Header';
import Footer from '../components/Footer';

const ProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [isDoctorProfileLoading, setIsDoctorProfileLoading] = useState(false);

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    date_of_birth: '',
    gender: '',
    bio: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    country: '',
    postal_code: '',
  });

  const [doctorData, setDoctorData] = useState({
    is_available_online: false,
    is_available_in_person: false,
    price_per_visit_online: '',
    price_per_visit_in_person: '',
  });

  useEffect(() => {
    if (user?.profile) {
      setFormData({
        first_name: user.profile.first_name || '',
        last_name: user.profile.last_name || '',
        phone: user.profile.phone || '',
        date_of_birth: user.profile.date_of_birth || '',
        gender: user.profile.gender || '',
        bio: user.profile.bio || '',
        address_line1: user.profile.address_line1 || '',
        address_line2: user.profile.address_line2 || '',
        city: user.profile.city || '',
        state: user.profile.state || '',
        country: user.profile.country || '',
        postal_code: user.profile.postal_code || '',
      });
    }

    // Fetch doctor profile if user is a doctor
    if (user?.role === 'doctor') {
      fetchDoctorProfile();
    }
  }, [user]);

  const fetchDoctorProfile = async () => {
    setIsDoctorProfileLoading(true);
    try {
      const response = await api.get('/doctors/me/');
      if (response.data) {
        setDoctorData({
          is_available_online: response.data.is_available_online ?? false,
          is_available_in_person: response.data.is_available_in_person ?? false,
          price_per_visit_online: response.data.price_per_visit_online
            ? (response.data.price_per_visit_online / 100).toFixed(2)
            : '',
          price_per_visit_in_person: response.data.price_per_visit_in_person
            ? (response.data.price_per_visit_in_person / 100).toFixed(2)
            : '',
        });
      }
    } catch (error) {
      console.error('Error fetching doctor profile:', error);
    } finally {
      setIsDoctorProfileLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleDoctorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setDoctorData({
      ...doctorData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(false);

    try {
      // Update user profile
      await api.patch('/users/me/update/', formData);

      // Update doctor profile if user is a doctor
      if (user?.role === 'doctor') {
        const doctorPayload = {
          is_available_online: doctorData.is_available_online,
          is_available_in_person: doctorData.is_available_in_person,
          price_per_visit_online: doctorData.price_per_visit_online
            ? Math.round(parseFloat(doctorData.price_per_visit_online) * 100)
            : 0,
          price_per_visit_in_person: doctorData.price_per_visit_in_person
            ? Math.round(parseFloat(doctorData.price_per_visit_in_person) * 100)
            : 0,
        };
        await api.patch('/doctors/me/', doctorPayload);
      }

      await refreshUser();
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (error: any) {
      console.error('Error updating profile:', error);
      alert('Failed to update profile');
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
          <h1 className="text-3xl font-bold text-gray-900">My Profile</h1>
          <p className="text-gray-600 mt-2">Update your personal information</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Avatar Section */}
          <div className="card">
            <div className="flex items-center space-x-6">
              <div className="relative">
                <div className="h-24 w-24 rounded-full bg-primary-100 flex items-center justify-center">
                  <User className="h-12 w-12 text-primary-600" />
                </div>
                <button
                  type="button"
                  className="absolute bottom-0 right-0 bg-white rounded-full p-2 shadow-lg border border-gray-200 hover:bg-gray-50"
                >
                  <Camera className="h-4 w-4 text-gray-600" />
                </button>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{user?.email}</h3>
                <p className="text-sm text-gray-600 capitalize">{user?.role}</p>
                <p className="text-sm text-gray-500 mt-1">
                  {user?.is_verified ? (
                    <span className="text-green-600">✓ Email Verified</span>
                  ) : (
                    <span className="text-yellow-600">⚠ Email Not Verified</span>
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Basic Information */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <User className="h-5 w-5 mr-2" />
              Basic Information
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  First Name *
                </label>
                <input
                  type="text"
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleChange}
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Last Name *
                </label>
                <input
                  type="text"
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleChange}
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    className="input-field pl-10"
                    placeholder="+1 (555) 000-0000"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date of Birth
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="date"
                    name="date_of_birth"
                    value={formData.date_of_birth}
                    onChange={handleChange}
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Gender
                </label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  className="input-field"
                >
                  <option value="">Select Gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Bio
              </label>
              <textarea
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                rows={3}
                className="input-field"
                placeholder="Tell us about yourself..."
              />
            </div>
          </div>

          {/* Address Information */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <MapPin className="h-5 w-5 mr-2" />
              Address Information
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Address Line 1
                </label>
                <input
                  type="text"
                  name="address_line1"
                  value={formData.address_line1}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="Street address"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Address Line 2
                </label>
                <input
                  type="text"
                  name="address_line2"
                  value={formData.address_line2}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="Apartment, suite, etc."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    City
                  </label>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    State / Province
                  </label>
                  <input
                    type="text"
                    name="state"
                    value={formData.state}
                    onChange={handleChange}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Postal Code
                  </label>
                  <input
                    type="text"
                    name="postal_code"
                    value={formData.postal_code}
                    onChange={handleChange}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Country
                </label>
                <input
                  type="text"
                  name="country"
                  value={formData.country}
                  onChange={handleChange}
                  className="input-field"
                />
              </div>
            </div>
          </div>

          {/* Doctor Pricing (Only for doctors) */}
          {user?.role === 'doctor' && (
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <DollarSign className="h-5 w-5 mr-2" />
                Consultation Pricing
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Set your default consultation prices. These will be used when creating new time slots.
              </p>

              <div className="space-y-4">
                {/* Online Consultation */}
                <div>
                  <label className="flex items-center space-x-2 mb-3">
                    <input
                      type="checkbox"
                      name="is_available_online"
                      checked={doctorData.is_available_online}
                      onChange={handleDoctorChange}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <Video className="h-5 w-5 text-gray-600" />
                    <span className="text-sm font-medium text-gray-700">
                      Available for Online Consultations
                    </span>
                  </label>

                  {doctorData.is_available_online && (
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
                          value={doctorData.price_per_visit_online}
                          onChange={handleDoctorChange}
                          className="input-field pl-8"
                          min="0"
                          step="0.01"
                          placeholder="50.00"
                          required={doctorData.is_available_online}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* In-Person Consultation */}
                <div>
                  <label className="flex items-center space-x-2 mb-3">
                    <input
                      type="checkbox"
                      name="is_available_in_person"
                      checked={doctorData.is_available_in_person}
                      onChange={handleDoctorChange}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <MapPin className="h-5 w-5 text-gray-600" />
                    <span className="text-sm font-medium text-gray-700">
                      Available for In-Person Visits
                    </span>
                  </label>

                  {doctorData.is_available_in_person && (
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
                          value={doctorData.price_per_visit_in_person}
                          onChange={handleDoctorChange}
                          className="input-field pl-8"
                          min="0"
                          step="0.01"
                          placeholder="80.00"
                          required={doctorData.is_available_in_person}
                        />
                      </div>
                    </div>
                  )}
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
              disabled={loading}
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
                  Save Changes
                </>
              )}
            </button>
          </div>

          {/* Success Message */}
          {success && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-green-800 text-sm font-medium">
                ✓ Profile updated successfully!
              </p>
            </div>
          )}
        </form>
      </div>
      <Footer />
    </div>
  );
};

export default ProfilePage;