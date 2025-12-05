'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Calendar,
  Clock,
  PlusCircle,
  RefreshCw,
  Video,
  MapPin,
  CheckCircle,
  XCircle,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import doctorAPI from '../services/doctor';
import type { BulkSlotPayload, CreateSlotPayload, ScheduleSlot } from '../services/doctor';
import Header from '../components/Header';
import Footer from '../components/Footer';

type TimeFilter = 'upcoming' | 'past';
type Tab = 'single' | 'bulk';

const defaultSingleForm = {
  start: '',
  duration: 30,
  is_online: true,
  is_in_person: false,
  price_online: '',
  price_in_person: '',
  notes: '',
};

const defaultBulkForm = {
  date: '',
  start_time: '',
  end_time: '',
  slot_duration: 30,
  repeat_days: 0,
  is_online: true,
  is_in_person: false,
  price_online: '',
  price_in_person: '',
};

const ScheduleManager: React.FC = () => {
  const { user } = useAuth();
  const router = useRouter();
  const [slots, setSlots] = useState<ScheduleSlot[]>([]);
  const [singleForm, setSingleForm] = useState(defaultSingleForm);
  const [bulkForm, setBulkForm] = useState(defaultBulkForm);
  const [activeTab, setActiveTab] = useState<Tab>('single');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('upcoming');
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [creating, setCreating] = useState(false);
  const [bulkCreating, setBulkCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [defaultPrices, setDefaultPrices] = useState({
    online: '',
    inPerson: ''
  });

  const isDoctor = useMemo(() => user?.role === 'doctor', [user]);

  useEffect(() => {
    if (isDoctor) {
      fetchSlots();
      fetchDoctorProfile();
    }
  }, [isDoctor]);

  useEffect(() => {
    if (isDoctor) {
      fetchSlots();
    }
  }, [timeFilter]);

  const fetchSlots = async () => {
    setLoadingSlots(true);
    setError(null);
    try {
      const data = await doctorAPI.getMySlots({ time: timeFilter });
      setSlots(Array.isArray(data) ? data : []);
    } catch (err) {
      setError('Failed to load schedule');
      setSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  };

  const fetchDoctorProfile = async () => {
    try {
      const response = await api.get('/doctors/me/');
      if (response.data) {
        setDefaultPrices({
          online: response.data.price_per_visit_online
            ? (response.data.price_per_visit_online / 100).toFixed(2)
            : '0.00',
          inPerson: response.data.price_per_visit_in_person
            ? (response.data.price_per_visit_in_person / 100).toFixed(2)
            : '0.00'
        });
      }
    } catch (err) {
      console.error('Failed to fetch doctor profile:', err);
    }
  };

  const checkOverlap = (newStart: Date, newEnd: Date): boolean => {
    return slots.some(slot => {
      if (slot.status === 'cancelled') return false;
      const slotStart = new Date(slot.start_datetime);
      const slotEnd = new Date(slot.end_datetime);
      return newStart < slotEnd && newEnd > slotStart;
    });
  };

  const handleSingleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!singleForm.start) {
      setError('Please select a start date and time');
      return;
    }

    if (!singleForm.is_online && !singleForm.is_in_person) {
      setError('Select at least one consultation type');
      return;
    }

    if (singleForm.duration < 15 || singleForm.duration > 240) {
      setError('Duration must be between 15 minutes and 4 hours');
      return;
    }

    const startDate = new Date(singleForm.start);
    const endDate = new Date(startDate.getTime() + singleForm.duration * 60000);

    if (checkOverlap(startDate, endDate)) {
      setError('This slot overlaps with an existing slot');
      return;
    }

    const payload: CreateSlotPayload = {
      start_datetime: startDate.toISOString(),
      end_datetime: endDate.toISOString(),
      is_online: singleForm.is_online,
      is_in_person: singleForm.is_in_person,
    };

    let priceToUse = '';
    if (singleForm.is_online && singleForm.price_online?.trim()) {
      priceToUse = singleForm.price_online;
    } else if (singleForm.is_in_person && singleForm.price_in_person?.trim()) {
      priceToUse = singleForm.price_in_person;
    }

    if (priceToUse) {
      payload.price = Math.round(parseFloat(priceToUse) * 100);
    }

    if (singleForm.notes?.trim()) {
      payload.notes = singleForm.notes.trim();
    }

    setCreating(true);
    try {
      await doctorAPI.createSlot(payload);
      setSuccess('Slot created successfully!');
      setSingleForm(defaultSingleForm);
      fetchSlots();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      const errorData = err?.response?.data;
      let message = 'Failed to create slot';

      if (errorData) {
        if (errorData.detail) {
          message = errorData.detail;
        } else if (errorData.non_field_errors?.[0]) {
          message = errorData.non_field_errors[0];
        } else if (typeof errorData === 'object') {
          const firstError = Object.values(errorData)[0];
          message = Array.isArray(firstError) ? firstError[0] : String(firstError);
        }
      }

      setError(message);
    } finally {
      setCreating(false);
    }
  };

  const handleBulkSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const { date, start_time, end_time, slot_duration, repeat_days, is_online, is_in_person } = bulkForm;

    if (!date || !start_time || !end_time) {
      setError('Please fill all required fields');
      return;
    }

    if (!is_online && !is_in_person) {
      setError('Select at least one consultation type');
      return;
    }

    const payload: BulkSlotPayload = {
      date,
      start_time,
      end_time,
      slot_duration,
      repeat_days,
      is_online,
      is_in_person,
    };

    let priceToUse = '';
    if (is_online && bulkForm.price_online?.trim()) {
      priceToUse = bulkForm.price_online;
    } else if (is_in_person && bulkForm.price_in_person?.trim()) {
      priceToUse = bulkForm.price_in_person;
    }

    if (priceToUse) {
      payload.price = Math.round(parseFloat(priceToUse) * 100);
    }

    setBulkCreating(true);
    try {
      const response = await doctorAPI.bulkCreateSlots(payload);
      setSuccess(response.message || 'Slots created successfully!');
      setBulkForm(defaultBulkForm);
      fetchSlots();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      const message = err?.response?.data?.detail || err?.response?.data?.non_field_errors?.[0] || 'Failed to create slots';
      setError(message);
    } finally {
      setBulkCreating(false);
    }
  };

  const formatSlotDate = (value: string) => {
    const date = new Date(value);
    return date.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatSlotTime = (value: string) => {
    const date = new Date(value);
    return date.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusBadge = (status: ScheduleSlot['status']) => {
    const styles = {
      available: 'bg-green-100 text-green-700 border-green-200',
      booked: 'bg-blue-100 text-blue-700 border-blue-200',
      completed: 'bg-gray-100 text-gray-600 border-gray-200',
      cancelled: 'bg-red-100 text-red-600 border-red-200',
    };
    const icons = {
      available: <CheckCircle className="h-3 w-3 mr-1" />,
      booked: <Clock className="h-3 w-3 mr-1" />,
      completed: <CheckCircle className="h-3 w-3 mr-1" />,
      cancelled: <XCircle className="h-3 w-3 mr-1" />,
    };
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${styles[status]}`}>
        {icons[status]}
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  if (!isDoctor) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center bg-white shadow-md rounded-lg p-8 max-w-md">
            <AlertCircle className="mx-auto h-16 w-16 text-amber-500 mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Doctors Only</h1>
            <p className="text-gray-600 mb-6">
              The schedule manager is available for doctors only.
            </p>
            <button
              onClick={() => router.push('/dashboard')}
              className="btn-primary"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      <Header />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Schedule Manager</h1>
          <p className="text-lg text-gray-600">Create and manage your availability slots</p>
        </div>

        {/* Error/Success Messages */}
        {error && (
          <div className="mb-6 bg-red-50 border-l-4 border-red-400 p-4 rounded-r-lg shadow-sm">
            <div className="flex items-center">
              <AlertCircle className="h-5 w-5 text-red-600 mr-3" />
              <p className="text-sm text-red-700">{error}</p>
              <button onClick={() => setError(null)} className="ml-auto text-red-600 hover:text-red-800 font-bold">✕</button>
            </div>
          </div>
        )}

        {success && (
          <div className="mb-6 bg-green-50 border-l-4 border-green-400 p-4 rounded-r-lg shadow-sm">
            <div className="flex items-center">
              <CheckCircle className="h-5 w-5 text-green-600 mr-3" />
              <p className="text-sm text-green-700">{success}</p>
              <button onClick={() => setSuccess(null)} className="ml-auto text-green-600 hover:text-green-800 font-bold">✕</button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Create Slots */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
              <div className="bg-gradient-to-r from-primary-600 to-primary-700 p-4">
                <h2 className="text-xl font-bold text-white flex items-center">
                  <PlusCircle className="h-6 w-6 mr-2" />
                  Create Slots
                </h2>
              </div>

              {/* Tabs */}
              <div className="border-b border-gray-200">
                <div className="flex">
                  <button
                    onClick={() => setActiveTab('single')}
                    className={`flex-1 py-3 text-sm font-medium ${
                      activeTab === 'single'
                        ? 'border-b-2 border-primary-600 text-primary-600'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    Single Slot
                  </button>
                  <button
                    onClick={() => setActiveTab('bulk')}
                    className={`flex-1 py-3 text-sm font-medium ${
                      activeTab === 'bulk'
                        ? 'border-b-2 border-primary-600 text-primary-600'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    Bulk Create
                  </button>
                </div>
              </div>

              <div className="p-6">
                {activeTab === 'single' ? (
                  <form onSubmit={handleSingleSubmit} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Start Date & Time *
                      </label>
                      <input
                        type="datetime-local"
                        className="input-field"
                        value={singleForm.start}
                        onChange={(e) => setSingleForm((prev) => ({ ...prev, start: e.target.value }))}
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Duration (minutes) *
                      </label>
                      <input
                        type="number"
                        min={15}
                        max={240}
                        step={15}
                        className="input-field"
                        value={singleForm.duration}
                        onChange={(e) => setSingleForm((prev) => ({ ...prev, duration: parseInt(e.target.value) }))}
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Consultation Type *
                      </label>
                      <div className="space-y-2">
                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            checked={singleForm.is_online}
                            onChange={(e) => setSingleForm((prev) => ({ ...prev, is_online: e.target.checked }))}
                            className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                          />
                          <Video className="h-4 w-4 mx-2 text-gray-600" />
                          <span className="text-sm text-gray-700">Online</span>
                        </label>
                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            checked={singleForm.is_in_person}
                            onChange={(e) => setSingleForm((prev) => ({ ...prev, is_in_person: e.target.checked }))}
                            className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                          />
                          <MapPin className="h-4 w-4 mx-2 text-gray-600" />
                          <span className="text-sm text-gray-700">In-Person</span>
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Custom Price (optional)
                      </label>
                      <p className="text-xs text-gray-500 mb-2">Leave empty to use default pricing</p>

                      {singleForm.is_online && (
                        <div className="mb-3">
                          <label className="block text-xs text-gray-600 mb-1">Online Consultation</label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              className="input-field pl-8"
                              placeholder={defaultPrices.online}
                              value={singleForm.price_online}
                              onChange={(e) => setSingleForm((prev) => ({ ...prev, price_online: e.target.value }))}
                            />
                          </div>
                        </div>
                      )}

                      {singleForm.is_in_person && (
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">In-Person Visit</label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              className="input-field pl-8"
                              placeholder={defaultPrices.inPerson}
                              value={singleForm.price_in_person}
                              onChange={(e) => setSingleForm((prev) => ({ ...prev, price_in_person: e.target.value }))}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Notes (optional)
                      </label>
                      <textarea
                        rows={2}
                        className="input-field"
                        placeholder="Internal notes..."
                        value={singleForm.notes}
                        onChange={(e) => setSingleForm((prev) => ({ ...prev, notes: e.target.value }))}
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={creating}
                      className="btn-primary w-full"
                    >
                      {creating ? 'Creating...' : 'Create Slot'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleBulkSubmit} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Date *
                      </label>
                      <input
                        type="date"
                        className="input-field"
                        value={bulkForm.date}
                        onChange={(e) => setBulkForm((prev) => ({ ...prev, date: e.target.value }))}
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Start Time *
                        </label>
                        <input
                          type="time"
                          className="input-field"
                          value={bulkForm.start_time}
                          onChange={(e) => setBulkForm((prev) => ({ ...prev, start_time: e.target.value }))}
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          End Time *
                        </label>
                        <input
                          type="time"
                          className="input-field"
                          value={bulkForm.end_time}
                          onChange={(e) => setBulkForm((prev) => ({ ...prev, end_time: e.target.value }))}
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Slot Duration (minutes) *
                      </label>
                      <input
                        type="number"
                        min={15}
                        max={240}
                        step={15}
                        className="input-field"
                        value={bulkForm.slot_duration}
                        onChange={(e) => setBulkForm((prev) => ({ ...prev, slot_duration: parseInt(e.target.value) }))}
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Repeat (days)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={90}
                        className="input-field"
                        value={bulkForm.repeat_days}
                        onChange={(e) => setBulkForm((prev) => ({ ...prev, repeat_days: parseInt(e.target.value) }))}
                      />
                      <p className="text-xs text-gray-500 mt-1">0 = today only</p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Consultation Type *
                      </label>
                      <div className="space-y-2">
                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            checked={bulkForm.is_online}
                            onChange={(e) => setBulkForm((prev) => ({ ...prev, is_online: e.target.checked }))}
                            className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                          />
                          <Video className="h-4 w-4 mx-2 text-gray-600" />
                          <span className="text-sm text-gray-700">Online</span>
                        </label>
                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            checked={bulkForm.is_in_person}
                            onChange={(e) => setBulkForm((prev) => ({ ...prev, is_in_person: e.target.checked }))}
                            className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                          />
                          <MapPin className="h-4 w-4 mx-2 text-gray-600" />
                          <span className="text-sm text-gray-700">In-Person</span>
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Custom Price (optional)
                      </label>
                      <p className="text-xs text-gray-500 mb-2">Leave empty to use default pricing</p>

                      {bulkForm.is_online && (
                        <div className="mb-3">
                          <label className="block text-xs text-gray-600 mb-1">Online Consultation</label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              className="input-field pl-8"
                              placeholder={defaultPrices.online}
                              value={bulkForm.price_online}
                              onChange={(e) => setBulkForm((prev) => ({ ...prev, price_online: e.target.value }))}
                            />
                          </div>
                        </div>
                      )}

                      {bulkForm.is_in_person && (
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">In-Person Visit</label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              className="input-field pl-8"
                              placeholder={defaultPrices.inPerson}
                              value={bulkForm.price_in_person}
                              onChange={(e) => setBulkForm((prev) => ({ ...prev, price_in_person: e.target.value }))}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={bulkCreating}
                      className="btn-primary w-full"
                    >
                      {bulkCreating ? 'Creating...' : 'Create Slots'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>

          {/* Right Column - Slot List */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
              <div className="bg-gradient-to-r from-primary-600 to-primary-700 p-4 flex items-center justify-between">
                <h2 className="text-xl font-bold text-white flex items-center">
                  <Calendar className="h-6 w-6 mr-2" />
                  Your Slots
                </h2>
                <button
                  onClick={() => fetchSlots()}
                  className="p-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors"
                  title="Refresh"
                >
                  <RefreshCw className="h-5 w-5 text-white" />
                </button>
              </div>

              {/* Time Filter */}
              <div className="border-b border-gray-200 bg-gray-50 px-6 py-3">
                <div className="flex space-x-2">
                  <button
                    onClick={() => setTimeFilter('upcoming')}
                    className={`px-4 py-2 text-sm font-medium rounded-lg ${
                      timeFilter === 'upcoming'
                        ? 'bg-primary-600 text-white'
                        : 'bg-white text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    Upcoming
                  </button>
                  <button
                    onClick={() => setTimeFilter('past')}
                    className={`px-4 py-2 text-sm font-medium rounded-lg ${
                      timeFilter === 'past'
                        ? 'bg-primary-600 text-white'
                        : 'bg-white text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    Past
                  </button>
                </div>
              </div>

              {/* Slots List */}
              <div className="p-6">
                {loadingSlots ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-primary-600"></div>
                  </div>
                ) : slots.length === 0 ? (
                  <div className="text-center py-12">
                    <Calendar className="h-16 w-16 mx-auto text-gray-300 mb-4" />
                    <p className="text-gray-500 text-lg">No slots found</p>
                    <p className="text-gray-400 text-sm mt-1">Create your first slot to get started</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {slots.map((slot) => (
                      <div
                        key={slot.id}
                        className="border border-gray-200 rounded-lg p-4 hover:border-primary-300 hover:shadow-md transition-all"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <span className="text-sm font-semibold text-gray-900">
                                {formatSlotDate(slot.start_datetime)}
                              </span>
                              <span className="text-sm text-gray-600">
                                {formatSlotTime(slot.start_datetime)} - {formatSlotTime(slot.end_datetime)}
                              </span>
                              <span className="text-xs text-gray-500">
                                ({slot.duration_minutes} min)
                              </span>
                            </div>
                            <div className="flex items-center space-x-2">
                              {getStatusBadge(slot.status)}
                              {slot.is_online && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-blue-50 text-blue-700">
                                  <Video className="h-3 w-3 mr-1" />
                                  Online
                                </span>
                              )}
                              {slot.is_in_person && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-green-50 text-green-700">
                                  <MapPin className="h-3 w-3 mr-1" />
                                  In-Person
                                </span>
                              )}
                              <span className="text-sm font-medium text-gray-700">
                                ${slot.price_display}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default ScheduleManager;
