'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import {
  Calendar as CalendarIcon, Clock, Video, MapPin,
  ChevronLeft, ChevronRight, Sparkles, CheckCircle, FileText, Stethoscope
} from 'lucide-react';
import api from '../services/api';
import Header from '../components/Header';
import Footer from '../components/Footer';

interface Doctor {
  id: string;
  full_name: string;
  avatar: string;
  categories: Array<{ name: string }>;
  price_online: number;
  price_in_person: number;
}

interface TimeSlot {
  id: string;
  start_datetime: string;
  end_datetime: string;
  duration_minutes: number;
  is_online: boolean;
  price_display: number;
}

interface CalendarDay {
  date: Date;
  dateString: string;
  isCurrentMonth: boolean;
  isToday: boolean;
  hasSlots: boolean;
  slots: TimeSlot[];
}

const BookingPage: React.FC = () => {
  const params = useParams<{ doctorId: string }>();
  const doctorId = params?.doctorId || '';
  const router = useRouter();
  const searchParams = useSearchParams();

  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [loading, setLoading] = useState(true);

  // Calendar state
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);

  // Form state
  const [bookingType, setBookingType] = useState<'online' | 'in_person'>('online');
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [notes, setNotes] = useState('');

  // Calendar type (Gregorian or Shamsi)
  const [calendarType, setCalendarType] = useState<'gregorian' | 'shamsi'>('gregorian');

  // User timezone
  const [userTimezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);

  // Check if from AI recommendation
  const fromAI = searchParams?.get('ai') === 'true';
  const triageId = searchParams?.get('triage_id');

  useEffect(() => {
    fetchDoctor();
    fetchSlots();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctorId]);

  useEffect(() => {
    if (selectedDate) {
      filterSlotsByDate(selectedDate);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate, slots]);

  const fetchDoctor = async () => {
    try {
      const response = await api.get(`/doctors/${doctorId}/`);
      setDoctor(response.data);
    } catch (error) {
      console.error('Error fetching doctor:', error);
    }
  };

  const fetchSlots = async () => {
    setLoading(true);
    try {
      const startDate = new Date();
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + 30); // Next 30 days

      const response = await api.get(`/doctors/${doctorId}/availability/`, {
        params: {
          start_date: startDate.toISOString().split('T')[0],
          end_date: endDate.toISOString().split('T')[0],
        }
      });
      setSlots(response.data);
    } catch (error) {
      console.error('Error fetching slots:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterSlotsByDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return slots.filter(slot =>
      slot.start_datetime.startsWith(dateStr)
    );
  };

  const generateCalendarDays = (): CalendarDay[] => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days: CalendarDay[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Previous month days
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      const date = new Date(year, month - 1, prevMonthLastDay - i);
      days.push({
        date,
        dateString: date.toISOString().split('T')[0],
        isCurrentMonth: false,
        isToday: false,
        hasSlots: false,
        slots: []
      });
    }

    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const dateString = date.toISOString().split('T')[0];
      const daySlots = slots.filter(s => s.start_datetime.startsWith(dateString));

      days.push({
        date,
        dateString,
        isCurrentMonth: true,
        isToday: date.getTime() === today.getTime(),
        hasSlots: daySlots.length > 0,
        slots: daySlots
      });
    }

    // Next month days to fill grid
    const remainingDays = 42 - days.length; // 6 weeks * 7 days
    for (let day = 1; day <= remainingDays; day++) {
      const date = new Date(year, month + 1, day);
      days.push({
        date,
        dateString: date.toISOString().split('T')[0],
        isCurrentMonth: false,
        isToday: false,
        hasSlots: false,
        slots: []
      });
    }

    return days;
  };

  const handleBookAppointment = async () => {
    if (!selectedSlot) {
      alert('Please select a time slot');
      return;
    }

    try {
      const appointmentData = {
        doctor_id: doctorId,
        slot_id: selectedSlot.id,
        appointment_type: bookingType,
        patient_timezone: userTimezone,
        chief_complaint: chiefComplaint,
        symptoms: symptoms.split(',').map(s => s.trim()).filter(Boolean),
        patient_notes: notes,
        booking_method: fromAI ? 'ai_recommended' : 'manual',
        triage_request_id: triageId || null
      };

      const response = await api.post('/appointments/', appointmentData);

      // Navigate to appointment confirmation
      router.push(`/appointments/${response.data.id}/confirmation`);
    } catch (error: any) {
      console.error('Error booking appointment:', error);
      alert(error.response?.data?.detail || 'Failed to book appointment');
    }
  };

  const convertToLocalTime = (utcDateStr: string) => {
    const date = new Date(utcDateStr);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: userTimezone
    });
  };

  const convertToShamsiDate = (date: Date) => {
    // Simplified Shamsi conversion (you'd use a proper library like moment-jalaali)
    return date.toLocaleDateString('fa-IR');
  };

  const calendarDays = generateCalendarDays();
  const selectedDateSlots = selectedDate ? filterSlotsByDate(selectedDate) : [];

  if (loading || !doctor) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-flex p-6 bg-gradient-to-br from-primary-100 to-blue-100 rounded-full mb-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-primary-600"></div>
          </div>
          <p className="text-lg font-semibold text-gray-700">Loading booking details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 relative overflow-hidden">
      {/* Decorative Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000"></div>
      </div>

      <Header />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* AI Recommendation Banner */}
        {fromAI && (
          <div className="mb-6 bg-gradient-to-r from-primary-50 to-blue-50 border-2 border-primary-300 rounded-2xl p-5 shadow-md">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-primary-600 to-blue-600 rounded-xl">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="font-bold text-primary-900 text-lg">AI Recommended</p>
                <p className="text-primary-700">
                  This doctor was recommended by our AI based on your symptoms
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left: Doctor Info & Booking Form */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-6 sticky top-24">
              {/* Doctor Info */}
              <div className="flex items-center gap-4 mb-6 pb-6 border-b-2 border-gray-100">
                <div className="relative">
                  <img
                    src={doctor.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.full_name)}&size=64&background=3b82f6&color=fff&bold=true`}
                    alt={doctor.full_name}
                    className="h-16 w-16 rounded-2xl object-cover ring-4 ring-primary-100"
                  />
                  <div className="absolute -bottom-1 -right-1 h-5 w-5 bg-green-500 rounded-full border-2 border-white"></div>
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">{doctor.full_name}</h2>
                  <p className="text-sm text-gray-600">
                    {doctor.categories.map(c => c.name).join(', ')}
                  </p>
                </div>
              </div>

              {/* Booking Type Selection */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <Stethoscope className="h-5 w-5 text-primary-600" />
                  <label className="block text-sm font-bold text-gray-900">
                    Consultation Type
                  </label>
                </div>
                <div className="space-y-3">
                  <button
                    onClick={() => setBookingType('online')}
                    className={`w-full p-4 border-2 rounded-xl flex items-center justify-between transition-all ${
                      bookingType === 'online'
                        ? 'border-green-400 bg-gradient-to-r from-green-50 to-emerald-50 shadow-md'
                        : 'border-gray-200 hover:border-green-300 hover:shadow-sm'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${
                        bookingType === 'online'
                          ? 'bg-gradient-to-br from-green-600 to-emerald-600'
                          : 'bg-gray-100'
                      }`}>
                        <Video className={`h-5 w-5 ${
                          bookingType === 'online' ? 'text-white' : 'text-gray-600'
                        }`} />
                      </div>
                      <div className="text-left">
                        <span className="font-semibold text-gray-900">Online Video Call</span>
                        <p className="text-xs text-gray-600">Connect from anywhere</p>
                      </div>
                    </div>
                    <span className="text-xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                      ${doctor.price_online}
                    </span>
                  </button>
                  <button
                    onClick={() => setBookingType('in_person')}
                    className={`w-full p-4 border-2 rounded-xl flex items-center justify-between transition-all ${
                      bookingType === 'in_person'
                        ? 'border-primary-400 bg-gradient-to-r from-primary-50 to-blue-50 shadow-md'
                        : 'border-gray-200 hover:border-primary-300 hover:shadow-sm'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${
                        bookingType === 'in_person'
                          ? 'bg-gradient-to-br from-primary-600 to-blue-600'
                          : 'bg-gray-100'
                      }`}>
                        <MapPin className={`h-5 w-5 ${
                          bookingType === 'in_person' ? 'text-white' : 'text-gray-600'
                        }`} />
                      </div>
                      <div className="text-left">
                        <span className="font-semibold text-gray-900">In-Person Visit</span>
                        <p className="text-xs text-gray-600">Visit the clinic</p>
                      </div>
                    </div>
                    <span className="text-xl font-bold bg-gradient-to-r from-primary-600 to-blue-600 bg-clip-text text-transparent">
                      ${doctor.price_in_person}
                    </span>
                  </button>
                </div>
              </div>

              {/* Appointment Details Form */}
              <div className="space-y-4 mb-6">
                <div>
                  <label className="flex items-center gap-2 text-sm font-bold text-gray-900 mb-2">
                    <FileText className="h-4 w-4 text-primary-600" />
                    What brings you here? *
                  </label>
                  <input
                    type="text"
                    value={chiefComplaint}
                    onChange={(e) => setChiefComplaint(e.target.value)}
                    className="block w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                    placeholder="e.g., Headache, Fever"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-2">
                    Symptoms (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={symptoms}
                    onChange={(e) => setSymptoms(e.target.value)}
                    className="block w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                    placeholder="e.g., fever, cough, fatigue"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-2">
                    Additional Notes
                  </label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="block w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all resize-none"
                    rows={3}
                    placeholder="Any other information..."
                  />
                </div>
              </div>

              {/* Selected Slot Summary */}
              {selectedSlot && (
                <div className="mb-6 p-5 bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-300 rounded-2xl shadow-md">
                  <div className="flex items-center gap-2 mb-3">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <p className="text-sm font-bold text-green-900">
                      Selected Appointment
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-green-800 mb-1">
                    {new Date(selectedSlot.start_datetime).toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                  <div className="flex items-center gap-2 text-sm text-green-700 mb-1">
                    <Clock className="h-4 w-4" />
                    <span className="font-medium">
                      {convertToLocalTime(selectedSlot.start_datetime)}
                      {' - '}
                      {convertToLocalTime(selectedSlot.end_datetime)}
                      {' '}({selectedSlot.duration_minutes} min)
                    </span>
                  </div>
                  <p className="text-2xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent mt-3">
                    ${selectedSlot.price_display}
                  </p>
                </div>
              )}

              <button
                onClick={handleBookAppointment}
                disabled={!selectedSlot || !chiefComplaint}
                className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-gradient-to-r from-primary-600 to-blue-600 text-white font-bold rounded-xl hover:shadow-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105 disabled:hover:scale-100"
              >
                <CalendarIcon className="h-5 w-5" />
                Book Appointment
              </button>
            </div>
          </div>

          {/* Right: Calendar & Time Slots */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8">
              {/* Calendar Type Toggle */}
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-extrabold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                  Select Date & Time
                </h3>
                <div className="flex gap-2 bg-gray-100 p-1 rounded-xl">
                  <button
                    onClick={() => setCalendarType('gregorian')}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                      calendarType === 'gregorian'
                        ? 'bg-gradient-to-r from-primary-600 to-blue-600 text-white shadow-md'
                        : 'text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    Gregorian
                  </button>
                  <button
                    onClick={() => setCalendarType('shamsi')}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                      calendarType === 'shamsi'
                        ? 'bg-gradient-to-r from-primary-600 to-blue-600 text-white shadow-md'
                        : 'text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    Shamsi (شمسی)
                  </button>
                </div>
              </div>

              {/* Calendar Header */}
              <div className="flex items-center justify-between mb-6 p-4 bg-gradient-to-r from-gray-50 to-white rounded-2xl">
                <button
                  onClick={() => {
                    const newMonth = new Date(currentMonth);
                    newMonth.setMonth(newMonth.getMonth() - 1);
                    setCurrentMonth(newMonth);
                  }}
                  className="p-2 hover:bg-primary-100 rounded-lg transition-all"
                >
                  <ChevronLeft className="h-6 w-6 text-gray-700" />
                </button>
                <h4 className="text-xl font-bold text-gray-900">
                  {calendarType === 'gregorian'
                    ? currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
                    : convertToShamsiDate(currentMonth)
                  }
                </h4>
                <button
                  onClick={() => {
                    const newMonth = new Date(currentMonth);
                    newMonth.setMonth(newMonth.getMonth() + 1);
                    setCurrentMonth(newMonth);
                  }}
                  className="p-2 hover:bg-primary-100 rounded-lg transition-all"
                >
                  <ChevronRight className="h-6 w-6 text-gray-700" />
                </button>
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-2 mb-8">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                  <div key={day} className="text-center text-sm font-bold text-gray-600 py-2">
                    {day}
                  </div>
                ))}
                {calendarDays.map((day, idx) => (
                  <button
                    key={idx}
                    onClick={() => day.hasSlots && setSelectedDate(day.date)}
                    disabled={!day.hasSlots || !day.isCurrentMonth}
                    className={`
                      aspect-square p-2 rounded-xl text-sm font-semibold transition-all
                      ${!day.isCurrentMonth ? 'text-gray-300' : ''}
                      ${day.isToday ? 'ring-2 ring-primary-400' : ''}
                      ${day.hasSlots && day.isCurrentMonth
                        ? 'bg-gradient-to-br from-primary-50 to-blue-50 text-primary-900 hover:from-primary-100 hover:to-blue-100 cursor-pointer border-2 border-primary-200 hover:shadow-md'
                        : 'text-gray-400 bg-gray-50'
                      }
                      ${selectedDate?.getTime() === day.date.getTime()
                        ? 'bg-gradient-to-br from-primary-600 to-blue-600 text-white hover:from-primary-700 hover:to-blue-700 border-primary-600 shadow-lg'
                        : ''
                      }
                    `}
                  >
                    <div>{day.date.getDate()}</div>
                    {day.hasSlots && selectedDate?.getTime() !== day.date.getTime() && (
                      <div className="text-xs mt-1 px-1 py-0.5 bg-primary-200 rounded">
                        {day.slots.length}
                      </div>
                    )}
                  </button>
                ))}
              </div>

              {/* Time Slots */}
              {selectedDate && (
                <div className="pt-6 border-t-2 border-gray-100">
                  <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <Clock className="h-5 w-5 text-primary-600" />
                    Available Times for {selectedDate.toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </h4>
                  {selectedDateSlots.length === 0 ? (
                    <div className="text-center py-12 bg-gradient-to-br from-gray-50 to-white rounded-2xl border border-gray-200">
                      <div className="inline-flex p-6 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full mb-4">
                        <Clock className="h-12 w-12 text-gray-400" />
                      </div>
                      <p className="text-gray-600 font-medium">No available slots for this day</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-3">
                      {selectedDateSlots.map(slot => (
                        <button
                          key={slot.id}
                          onClick={() => setSelectedSlot(slot)}
                          className={`
                            p-4 border-2 rounded-xl text-sm font-semibold transition-all
                            ${selectedSlot?.id === slot.id
                              ? 'border-primary-600 bg-gradient-to-br from-primary-50 to-blue-50 shadow-lg'
                              : 'border-gray-200 hover:border-primary-300 hover:shadow-md bg-white'
                            }
                          `}
                        >
                          <div className="flex items-center justify-center gap-2">
                            <Clock className={`h-4 w-4 ${
                              selectedSlot?.id === slot.id ? 'text-primary-600' : 'text-gray-600'
                            }`} />
                            <span className={selectedSlot?.id === slot.id ? 'text-primary-900' : 'text-gray-900'}>
                              {convertToLocalTime(slot.start_datetime)}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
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

export default BookingPage;
