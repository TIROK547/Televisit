import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Calendar as CalendarIcon, Clock, AlertCircle, Video, MapPin,
  ChevronLeft, ChevronRight, AlertTriangle
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import DashboardHeader from '../components/DashboardHeader';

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
  const { doctorId } = useParams<{ doctorId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  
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
  const fromAI = searchParams.get('ai') === 'true';
  const triageId = searchParams.get('triage_id');

  useEffect(() => {
    fetchDoctor();
    fetchSlots();
  }, [doctorId]);

  useEffect(() => {
    if (selectedDate) {
      filterSlotsByDate(selectedDate);
    }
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
      navigate(`/appointments/${response.data.id}/confirmation`);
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
    // This is just a placeholder
    return date.toLocaleDateString('fa-IR');
  };

  const calendarDays = generateCalendarDays();
  const selectedDateSlots = selectedDate ? filterSlotsByDate(selectedDate) : [];

  if (loading || !doctor) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* AI Recommendation Banner */}
        {fromAI && (
          <div className="mb-6 bg-primary-50 border border-primary-200 rounded-lg p-4">
            <div className="flex items-center">
              <AlertCircle className="h-5 w-5 text-primary-600 mr-3" />
              <p className="text-primary-900">
                This doctor was recommended by our AI based on your symptoms
              </p>
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left: Doctor Info */}
          <div className="lg:col-span-1">
            <div className="card sticky top-8">
              <div className="flex items-center gap-4 mb-4">
                <img
                  src={doctor.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.full_name)}`}
                  alt={doctor.full_name}
                  className="h-16 w-16 rounded-full"
                />
                <div>
                  <h2 className="text-lg font-bold text-gray-900">{doctor.full_name}</h2>
                  <p className="text-sm text-gray-600">
                    {doctor.categories.map(c => c.name).join(', ')}
                  </p>
                </div>
              </div>

              {/* Booking Type Selection */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Consultation Type
                </label>
                <div className="space-y-2">
                  <button
                    onClick={() => setBookingType('online')}
                    className={`w-full p-3 border-2 rounded-lg flex items-center justify-between ${
                      bookingType === 'online'
                        ? 'border-primary-600 bg-primary-50'
                        : 'border-gray-200'
                    }`}
                  >
                    <div className="flex items-center">
                      <Video className="h-5 w-5 mr-2" />
                      <span>Online Video Call</span>
                    </div>
                    <span className="font-bold text-primary-600">
                      ${doctor.price_online}
                    </span>
                  </button>
                  <button
                    onClick={() => setBookingType('in_person')}
                    className={`w-full p-3 border-2 rounded-lg flex items-center justify-between ${
                      bookingType === 'in_person'
                        ? 'border-primary-600 bg-primary-50'
                        : 'border-gray-200'
                    }`}
                  >
                    <div className="flex items-center">
                      <MapPin className="h-5 w-5 mr-2" />
                      <span>In-Person Visit</span>
                    </div>
                    <span className="font-bold text-primary-600">
                      ${doctor.price_in_person}
                    </span>
                  </button>
                </div>
              </div>

              {/* Appointment Details Form */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    What brings you here? *
                  </label>
                  <input
                    type="text"
                    value={chiefComplaint}
                    onChange={(e) => setChiefComplaint(e.target.value)}
                    className="input-field"
                    placeholder="e.g., Headache, Fever"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Symptoms (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={symptoms}
                    onChange={(e) => setSymptoms(e.target.value)}
                    className="input-field"
                    placeholder="e.g., fever, cough, fatigue"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Additional Notes
                  </label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="input-field"
                    rows={3}
                    placeholder="Any other information..."
                  />
                </div>
              </div>

              {/* Selected Slot Summary */}
              {selectedSlot && (
                <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-sm font-medium text-green-900 mb-2">
                    Selected Appointment
                  </p>
                  <p className="text-sm text-green-700">
                    {new Date(selectedSlot.start_datetime).toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                  <p className="text-sm text-green-700">
                    {convertToLocalTime(selectedSlot.start_datetime)}
                    {' - '}
                    {convertToLocalTime(selectedSlot.end_datetime)}
                  </p>
                  <p className="text-sm text-green-700">
                    ({selectedSlot.duration_minutes} minutes)
                  </p>
                  <p className="text-lg font-bold text-green-900 mt-2">
                    ${selectedSlot.price_display}
                  </p>
                </div>
              )}

              <button
                onClick={handleBookAppointment}
                disabled={!selectedSlot || !chiefComplaint}
                className="w-full btn-primary mt-6"
              >
                Book Appointment
              </button>
            </div>
          </div>

          {/* Right: Calendar & Time Slots */}
          <div className="lg:col-span-2">
            <div className="card">
              {/* Calendar Type Toggle */}
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-900">
                  Select Date & Time
                </h3>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCalendarType('gregorian')}
                    className={`px-3 py-1 rounded text-sm ${
                      calendarType === 'gregorian'
                        ? 'bg-primary-600 text-white'
                        : 'bg-gray-200 text-gray-700'
                    }`}
                  >
                    Gregorian
                  </button>
                  <button
                    onClick={() => setCalendarType('shamsi')}
                    className={`px-3 py-1 rounded text-sm ${
                      calendarType === 'shamsi'
                        ? 'bg-primary-600 text-white'
                        : 'bg-gray-200 text-gray-700'
                    }`}
                  >
                    Shamsi (شمسی)
                  </button>
                </div>
              </div>

              {/* Calendar Header */}
              <div className="flex items-center justify-between mb-4">
                <button
                  onClick={() => {
                    const newMonth = new Date(currentMonth);
                    newMonth.setMonth(newMonth.getMonth() - 1);
                    setCurrentMonth(newMonth);
                  }}
                  className="p-2 hover:bg-gray-100 rounded"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <h4 className="text-lg font-semibold">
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
                  className="p-2 hover:bg-gray-100 rounded"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-2 mb-6">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                  <div key={day} className="text-center text-sm font-medium text-gray-600 py-2">
                    {day}
                  </div>
                ))}
                {calendarDays.map((day, idx) => (
                  <button
                    key={idx}
                    onClick={() => day.hasSlots && setSelectedDate(day.date)}
                    disabled={!day.hasSlots || !day.isCurrentMonth}
                    className={`
                      aspect-square p-2 rounded-lg text-sm transition-colors
                      ${!day.isCurrentMonth ? 'text-gray-300' : ''}
                      ${day.isToday ? 'ring-2 ring-primary-400' : ''}
                      ${day.hasSlots && day.isCurrentMonth
                        ? 'bg-primary-50 text-primary-900 hover:bg-primary-100 cursor-pointer'
                        : 'text-gray-400'
                      }
                      ${selectedDate?.getTime() === day.date.getTime()
                        ? 'bg-primary-600 text-white hover:bg-primary-700'
                        : ''
                      }
                    `}
                  >
                    <div>{day.date.getDate()}</div>
                    {day.hasSlots && (
                      <div className="text-xs mt-1">
                        {day.slots.length} slots
                      </div>
                    )}
                  </button>
                ))}
              </div>

              {/* Time Slots */}
              {selectedDate && (
                <div>
                  <h4 className="text-lg font-semibold text-gray-900 mb-4">
                    Available Times for {selectedDate.toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </h4>
                  {selectedDateSlots.length === 0 ? (
                    <p className="text-gray-600 text-center py-8">
                      No available slots for this day
                    </p>
                  ) : (
                    <div className="grid grid-cols-3 gap-3">
                      {selectedDateSlots.map(slot => (
                        <button
                          key={slot.id}
                          onClick={() => setSelectedSlot(slot)}
                          className={`
                            p-3 border-2 rounded-lg text-sm transition-all
                            ${selectedSlot?.id === slot.id
                              ? 'border-primary-600 bg-primary-50'
                              : 'border-gray-200 hover:border-primary-300'
                            }
                          `}
                        >
                          <div className="flex items-center justify-center">
                            <Clock className="h-4 w-4 mr-1" />
                            {convertToLocalTime(slot.start_datetime)}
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
    </div>
  );
};

export default BookingPage;