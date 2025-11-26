import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  Clock,
  PlusCircle,
  RefreshCw,
  Repeat,
  Video,
  MapPin,
  Check,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import doctorAPI from '../services/doctor';
import type { BulkSlotPayload, CreateSlotPayload, ScheduleSlot } from '../services/doctor';
import DashboardHeader from '../components/DashboardHeader';
import Footer from '../components/Footer';

type TimeFilter = 'upcoming' | 'past';
type Tab = 'single' | 'bulk';

const defaultSingleForm = {
  start: '',
  duration: 30,
  is_online: true,
  is_in_person: false,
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
};

const ScheduleManager: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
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

  const isDoctor = useMemo(() => user?.role === 'doctor', [user]);

  useEffect(() => {
    if (isDoctor) {
      fetchSlots();
    }
  }, [timeFilter, isDoctor]);

  const fetchSlots = async () => {
    setLoadingSlots(true);
    setError(null);
    try {
      const data = await doctorAPI.getMySlots({ time: timeFilter });
      // Ensure data is always an array
      setSlots(Array.isArray(data) ? data : []);
    } catch (err) {
      setError('Failed to load your current schedule. Please try again.');
      setSlots([]); // Reset to empty array on error
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleSingleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!singleForm.start) {
      setError('Please select a start date and time.');
      return;
    }

    if (!singleForm.is_online && !singleForm.is_in_person) {
      setError('Select at least one consultation type.');
      return;
    }

    if (singleForm.duration < 15 || singleForm.duration > 240) {
      setError('Duration must be between 15 minutes and 4 hours.');
      return;
    }

    const startDate = new Date(singleForm.start);
    if (Number.isNaN(startDate.getTime())) {
      setError('Invalid start date/time.');
      return;
    }

    const payload: CreateSlotPayload = {
      start_datetime: startDate.toISOString(),
      end_datetime: new Date(startDate.getTime() + singleForm.duration * 60000).toISOString(),
      is_online: singleForm.is_online,
      is_in_person: singleForm.is_in_person,
    };
    
    // Only include notes if it has a value
    if (singleForm.notes?.trim()) {
      payload.notes = singleForm.notes.trim();
    }

    setCreating(true);
    try {
      await doctorAPI.createSlot(payload);
      setSuccess('New slot created successfully.');
      setSingleForm(defaultSingleForm);
      fetchSlots();
    } catch (err: any) {
      // Show detailed validation errors
      const errorData = err?.response?.data;
      let message = 'Unable to create slot. Please review the form and try again.';
      
      if (errorData) {
        if (errorData.detail) {
          message = errorData.detail;
        } else if (errorData.non_field_errors?.[0]) {
          message = errorData.non_field_errors[0];
        } else if (typeof errorData === 'object') {
          // Show first field error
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

    const { date, start_time, end_time, slot_duration, repeat_days, is_online, is_in_person } =
      bulkForm;

    if (!date || !start_time || !end_time) {
      setError('Please provide date, start time, and end time for the bulk schedule.');
      return;
    }

    if (!is_online && !is_in_person) {
      setError('Select at least one consultation type.');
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

    setBulkCreating(true);
    try {
      const response = await doctorAPI.bulkCreateSlots(payload);
      setSuccess(response.message || 'Slots created successfully.');
      setBulkForm(defaultBulkForm);
      fetchSlots();
    } catch (err: any) {
      const message =
        err?.response?.data?.detail ||
        err?.response?.data?.non_field_errors?.[0] ||
        'Unable to create bulk slots. Please review the form and try again.';
      setError(message);
    } finally {
      setBulkCreating(false);
    }
  };

  const renderStatusBadge = (status: ScheduleSlot['status']) => {
    const styles: Record<ScheduleSlot['status'], string> = {
      available: 'bg-green-100 text-green-700',
      booked: 'bg-blue-100 text-blue-700',
      completed: 'bg-gray-100 text-gray-600',
      cancelled: 'bg-red-100 text-red-600',
    };
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${styles[status]}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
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

  if (!isDoctor) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="max-w-md text-center bg-white shadow rounded-xl p-8">
          <AlertCircle className="mx-auto h-12 w-12 text-amber-500 mb-4" />
          <h1 className="text-2xl font-semibold text-gray-900 mb-2">Doctors Only</h1>
          <p className="text-gray-600">
            The schedule manager is available for doctors. If you believe this is an error, please
            contact support.
          </p>
          <button
            onClick={() => navigate('/dashboard')}
            className="btn-primary mt-6 inline-flex items-center justify-center"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-16">
      <DashboardHeader />
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm uppercase tracking-wide text-gray-500">Schedule manager</p>
              <h1 className="text-3xl font-bold text-gray-900 mt-1">Add Booking Slots</h1>
              <p className="text-gray-600 mt-2">
                Create new availability windows so patients can book appointments with you.
              </p>
            </div>
            <button onClick={() => navigate('/dashboard')} className="btn-secondary">
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        {(error || success) && (
          <div
            className={`rounded-lg border px-4 py-3 text-sm ${
              error
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-green-200 bg-green-50 text-green-700'
            }`}
          >
            {error || success}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">Create Slots</h2>
                <p className="text-sm text-gray-500">
                  Add single availability or generate multiple slots at once.
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-gray-200 p-1">
                <button
                  className={`px-3 py-1 text-sm font-medium rounded-md ${
                    activeTab === 'single'
                      ? 'bg-primary-600 text-white'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                  onClick={() => setActiveTab('single')}
                >
                  Single Slot
                </button>
                <button
                  className={`ml-1 px-3 py-1 text-sm font-medium rounded-md ${
                    activeTab === 'bulk'
                      ? 'bg-primary-600 text-white'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                  onClick={() => setActiveTab('bulk')}
                >
                  Bulk Slots
                </button>
              </div>
            </div>

            {activeTab === 'single' ? (
              <form className="space-y-5" onSubmit={handleSingleSubmit}>
                <div>
                  <label className="form-label">Start date & time</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={singleForm.start}
                    onChange={(e) => setSingleForm((prev) => ({ ...prev, start: e.target.value }))}
                    required
                  />
                </div>

                <div>
                  <label className="form-label">Duration (minutes)</label>
                  <input
                    type="number"
                    min={15}
                    max={240}
                    step={15}
                    className="form-input"
                    value={singleForm.duration}
                    onChange={(e) =>
                      setSingleForm((prev) => ({
                        ...prev,
                        duration: Number(e.target.value),
                      }))
                    }
                    required
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="flex items-center space-x-2 border rounded-lg p-3 cursor-pointer hover:border-primary-400">
                    <input
                      type="checkbox"
                      checked={singleForm.is_online}
                      onChange={(e) =>
                        setSingleForm((prev) => ({ ...prev, is_online: e.target.checked }))
                      }
                    />
                    <div className="flex items-center space-x-2 text-gray-700">
                      <Video className="h-4 w-4 text-primary-500" />
                      <span>Online consult</span>
                    </div>
                  </label>
                  <label className="flex items-center space-x-2 border rounded-lg p-3 cursor-pointer hover:border-primary-400">
                    <input
                      type="checkbox"
                      checked={singleForm.is_in_person}
                      onChange={(e) =>
                        setSingleForm((prev) => ({ ...prev, is_in_person: e.target.checked }))
                      }
                    />
                    <div className="flex items-center space-x-2 text-gray-700">
                      <MapPin className="h-4 w-4 text-primary-500" />
                      <span>In-person visit</span>
                    </div>
                  </label>
                </div>

                <div>
                  <label className="form-label flex items-center space-x-2">
                    <span>Internal notes (optional)</span>
                  </label>
                  <textarea
                    className="form-input"
                    rows={2}
                    placeholder="Add context for this slot"
                    value={singleForm.notes}
                    onChange={(e) =>
                      setSingleForm((prev) => ({ ...prev, notes: e.target.value }))
                    }
                  />
                </div>

                <button
                  type="submit"
                  disabled={creating}
                  className="btn-primary w-full inline-flex items-center justify-center"
                >
                  <PlusCircle className="h-5 w-5 mr-2" />
                  {creating ? 'Creating slot...' : 'Create slot'}
                </button>
              </form>
            ) : (
              <form className="space-y-5" onSubmit={handleBulkSubmit}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={bulkForm.date}
                      onChange={(e) =>
                        setBulkForm((prev) => ({ ...prev, date: e.target.value }))
                      }
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label">Number of repeat days</label>
                    <input
                      type="number"
                      min={0}
                      max={90}
                      className="form-input"
                      value={bulkForm.repeat_days}
                      onChange={(e) =>
                        setBulkForm((prev) => ({
                          ...prev,
                          repeat_days: Number(e.target.value),
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="form-label">Start time</label>
                    <input
                      type="time"
                      className="form-input"
                      value={bulkForm.start_time}
                      onChange={(e) =>
                        setBulkForm((prev) => ({ ...prev, start_time: e.target.value }))
                      }
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label">End time</label>
                    <input
                      type="time"
                      className="form-input"
                      value={bulkForm.end_time}
                      onChange={(e) =>
                        setBulkForm((prev) => ({ ...prev, end_time: e.target.value }))
                      }
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label">Slot length (minutes)</label>
                    <input
                      type="number"
                      min={15}
                      max={240}
                      step={15}
                      className="form-input"
                      value={bulkForm.slot_duration}
                      onChange={(e) =>
                        setBulkForm((prev) => ({
                          ...prev,
                          slot_duration: Number(e.target.value),
                        }))
                      }
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="flex items-center space-x-2 border rounded-lg p-3 cursor-pointer hover:border-primary-400">
                    <input
                      type="checkbox"
                      checked={bulkForm.is_online}
                      onChange={(e) =>
                        setBulkForm((prev) => ({ ...prev, is_online: e.target.checked }))
                      }
                    />
                    <div className="flex items-center space-x-2 text-gray-700">
                      <Video className="h-4 w-4 text-primary-500" />
                      <span>Online consults</span>
                    </div>
                  </label>
                  <label className="flex items-center space-x-2 border rounded-lg p-3 cursor-pointer hover:border-primary-400">
                    <input
                      type="checkbox"
                      checked={bulkForm.is_in_person}
                      onChange={(e) =>
                        setBulkForm((prev) => ({ ...prev, is_in_person: e.target.checked }))
                      }
                    />
                    <div className="flex items-center space-x-2 text-gray-700">
                      <MapPin className="h-4 w-4 text-primary-500" />
                      <span>In-person visits</span>
                    </div>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={bulkCreating}
                  className="btn-primary w-full inline-flex items-center justify-center"
                >
                  <Repeat className="h-5 w-5 mr-2" />
                  {bulkCreating ? 'Creating slots...' : 'Generate slots'}
                </button>
              </form>
            )}
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">Your Slots</h2>
                <p className="text-sm text-gray-500">Tracked in real-time with current status.</p>
              </div>
              <div className="flex items-center space-x-2">
                <select
                  value={timeFilter}
                  onChange={(e) => setTimeFilter(e.target.value as TimeFilter)}
                  className="form-input text-sm"
                >
                  <option value="upcoming">Upcoming</option>
                  <option value="past">Past</option>
                </select>
                <button
                  onClick={fetchSlots}
                  className="btn-secondary inline-flex items-center"
                  disabled={loadingSlots}
                >
                  <RefreshCw className={`h-4 w-4 mr-1 ${loadingSlots ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>
            </div>

            {loadingSlots ? (
              <div className="py-16 text-center text-gray-500">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mx-auto mb-4" />
                Loading your schedule...
              </div>
            ) : slots.length === 0 ? (
              <div className="py-16 text-center text-gray-500">
                <Calendar className="mx-auto h-10 w-10 text-gray-400 mb-4" />
                <p className="font-medium">No {timeFilter} slots found</p>
                <p className="text-sm text-gray-500">
                  Create a slot to start allowing patients to book time with you.
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
                {slots.map((slot) => (
                  <div
                    key={slot.id}
                    className="border border-gray-200 rounded-lg p-4 flex items-start justify-between"
                  >
                    <div>
                      <div className="flex items-center space-x-2">
                        <Calendar className="h-4 w-4 text-primary-500" />
                        <p className="font-semibold text-gray-900">
                          {formatSlotDate(slot.start_datetime)}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2 text-sm text-gray-600 mt-1">
                        <Clock className="h-4 w-4" />
                        <span>
                          {formatSlotTime(slot.start_datetime)} — {formatSlotTime(slot.end_datetime)}
                        </span>
                        <span className="text-gray-400">•</span>
                        <span>{slot.duration_minutes} min</span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2 text-xs text-gray-600">
                        {slot.is_online && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                            <Video className="h-3 w-3 mr-1" /> Online
                          </span>
                        )}
                        {slot.is_in_person && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                            <MapPin className="h-3 w-3 mr-1" /> In person
                          </span>
                        )}
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                          <Check className="h-3 w-3 mr-1" />
                          ${slot.price_display.toFixed(2)}
                        </span>
                      </div>
                      {slot.notes && (
                        <p className="text-sm text-gray-500 mt-2 border-l-2 border-gray-200 pl-3">
                          {slot.notes}
                        </p>
                      )}
                    </div>
                    {renderStatusBadge(slot.status)}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default ScheduleManager;

