import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Clock, Activity, CheckCircle } from 'lucide-react';
import api from '../services/api';
import DashboardHeader from '../components/DashboardHeader';

interface LockedSlot {
  id: string;
  start_datetime: string;
  end_datetime: string;
  duration_minutes: number;
  price_display: number;
  doctor: {
    full_name: string;
    avatar: string;
  };
}

interface EmergencyBookingResponse {
  id: string;
  is_emergency: boolean;
  urgency_score: number;
  ai_assessment: {
    recommended_action: string;
    confidence: number;
    keywords_detected: string[];
  };
  locked_slots: LockedSlot[];
  lock_expires_at: string;
  time_remaining: number;
}

const EmergencyBooking: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<'input' | 'assessment' | 'booking'>('input');
  const [symptoms, setSymptoms] = useState('');
  const [loading, setLoading] = useState(false);
  const [emergencyBooking, setEmergencyBooking] = useState<EmergencyBookingResponse | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [timeRemaining, setTimeRemaining] = useState(0);

  const handleSubmitSymptoms = async () => {
    if (symptoms.length < 10) {
      alert('Please provide more details about your symptoms');
      return;
    }

    setLoading(true);
    try {
      const userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const response = await api.post('/appointments/emergency/', {
        symptoms_text: symptoms,
        patient_timezone: userTimezone
      });
      
      setEmergencyBooking(response.data);
      setTimeRemaining(response.data.time_remaining);
      setStep('assessment');

      // Start countdown timer
      if (response.data.is_emergency) {
        const interval = setInterval(() => {
          setTimeRemaining(prev => {
            if (prev <= 1) {
              clearInterval(interval);
              navigate('/doctors'); // Redirect when time expires
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      }
    } catch (error: any) {
      console.error('Error submitting symptoms:', error);
      alert(error.response?.data?.detail || 'Failed to process emergency assessment');
    } finally {
      setLoading(false);
    }
  };

  const handleBookEmergencySlot = async () => {
    if (!selectedSlotId || !emergencyBooking) return;

    setLoading(true);
    try {
      const response = await api.post(
        `/appointments/emergency/${emergencyBooking.id}/book/`,
        {
          slot_id: selectedSlotId,
          patient_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
        }
      );
      
      navigate(`/appointments/${response.data.id}/confirmation`);
    } catch (error: any) {
      console.error('Error booking slot:', error);
      alert(error.response?.data?.detail || 'Failed to book appointment');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const convertToLocalTime = (utcDateStr: string) => {
    const date = new Date(utcDateStr);
    const userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: userTimezone
    });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Step 1: Symptom Input */}
        {step === 'input' && (
          <div className="card">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-red-100 p-3 rounded-full">
                <AlertTriangle className="h-8 w-8 text-red-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Emergency Consultation
                </h1>
                <p className="text-gray-600">
                  Describe your symptoms for immediate assessment
                </p>
              </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
              <div className="flex items-start">
                <AlertTriangle className="h-5 w-5 text-yellow-600 mr-3 mt-0.5" />
                <div className="text-sm text-yellow-800">
                  <p className="font-medium mb-1">For Life-Threatening Emergencies:</p>
                  <p>
                    If you are experiencing severe chest pain, difficulty breathing, 
                    heavy bleeding, or loss of consciousness, call emergency services 
                    immediately (911 or your local emergency number).
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Describe your symptoms in detail *
                </label>
                <textarea
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  className="input-field"
                  rows={6}
                  placeholder="Please describe:
- What symptoms are you experiencing?
- When did they start?
- How severe are they (1-10)?
- Any relevant medical history?

Example: I have severe chest pain that started 30 minutes ago, rated 8/10. The pain radiates to my left arm. I have a history of high blood pressure."
                />
                <p className="mt-2 text-sm text-gray-500">
                  Minimum 10 characters required
                </p>
              </div>

              <button
                onClick={handleSubmitSymptoms}
                disabled={loading || symptoms.length < 10}
                className="w-full btn-primary text-lg py-4"
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <Activity className="animate-spin h-5 w-5 mr-2" />
                    Analyzing symptoms...
                  </span>
                ) : (
                  'Get AI Assessment'
                )}
              </button>
            </div>
          </div>
        )}

        {/* Step 2: AI Assessment */}
        {step === 'assessment' && emergencyBooking && (
          <div className="space-y-6">
            {/* Assessment Result */}
            <div className={`card ${
              emergencyBooking.is_emergency 
                ? 'border-2 border-red-500' 
                : 'border-2 border-yellow-500'
            }`}>
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className={`p-3 rounded-full ${
                    emergencyBooking.is_emergency 
                      ? 'bg-red-100' 
                      : 'bg-yellow-100'
                  }`}>
                    <AlertTriangle className={`h-8 w-8 ${
                      emergencyBooking.is_emergency 
                        ? 'text-red-600' 
                        : 'text-yellow-600'
                    }`} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                      {emergencyBooking.is_emergency 
                        ? 'Emergency Detected' 
                        : 'Urgent Care Recommended'}
                    </h2>
                    <p className="text-gray-600">
                      Urgency Score: {emergencyBooking.urgency_score}/5
                    </p>
                  </div>
                </div>

                {emergencyBooking.is_emergency && (
                  <div className="text-center">
                    <div className="text-3xl font-bold text-red-600">
                      {formatTime(timeRemaining)}
                    </div>
                    <p className="text-sm text-gray-600">Time remaining</p>
                  </div>
                )}
              </div>

              {/* AI Insights */}
              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <h3 className="font-semibold text-gray-900 mb-2">
                  AI Analysis
                </h3>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-700">Emergency Status:</span>
                    <span className={`font-bold ${
                      emergencyBooking.is_emergency ? 'text-red-600' : 'text-yellow-600'
                    }`}>
                      {emergencyBooking.is_emergency ? 'EMERGENCY' : 'Non-Emergency'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-700">AI Accuracy:</span>
                    <span className="font-medium text-gray-900">
                      {(emergencyBooking.ai_assessment.accuracy * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                    <div 
                      className={`h-2 rounded-full ${
                        emergencyBooking.is_emergency ? 'bg-red-600' : 'bg-yellow-500'
                      }`}
                      style={{ width: `${emergencyBooking.ai_assessment.accuracy * 100}%` }}
                    />
                  </div>
                </div>
              </div>

              {emergencyBooking.is_emergency ? (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-sm text-red-800">
                    <strong>Emergency Priority Access:</strong> We've reserved the 
                    next 3 available slots for you. Please select one within{' '}
                    <strong>{formatTime(timeRemaining)}</strong> or the reservation 
                    will expire.
                  </p>
                </div>
              ) : (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <p className="text-sm text-yellow-800">
                    <strong>Urgent Care Recommended:</strong> We recommend booking 
                    an appointment soon. Select from the available slots below.
                  </p>
                </div>
              )}
            </div>

            {/* Available Slots */}
            {emergencyBooking.locked_slots.length > 0 ? (
              <div className="card">
                <h3 className="text-xl font-bold text-gray-900 mb-4">
                  {emergencyBooking.is_emergency 
                    ? 'Reserved Emergency Slots' 
                    : 'Available Slots'}
                </h3>

                <div className="space-y-4">
                  {emergencyBooking.locked_slots.map((slot, idx) => (
                    <button
                      key={slot.id}
                      onClick={() => setSelectedSlotId(slot.id)}
                      className={`w-full p-4 border-2 rounded-lg text-left transition-all ${
                        selectedSlotId === slot.id
                          ? 'border-primary-600 bg-primary-50'
                          : 'border-gray-200 hover:border-primary-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          {emergencyBooking.is_emergency && (
                            <div className="text-2xl font-bold text-primary-600">
                              #{idx + 1}
                            </div>
                          )}
                          <div>
                            <p className="font-semibold text-gray-900">
                              {convertToLocalTime(slot.start_datetime)}
                            </p>
                            <p className="text-sm text-gray-600">
                              {slot.duration_minutes} minutes • ${slot.price_display}
                            </p>
                          </div>
                        </div>
                        {selectedSlotId === slot.id && (
                          <CheckCircle className="h-6 w-6 text-primary-600" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>

                <button
                  onClick={handleBookEmergencySlot}
                  disabled={!selectedSlotId || loading}
                  className="w-full btn-primary mt-6 text-lg py-4"
                >
                  {loading ? 'Booking...' : 'Confirm Emergency Booking'}
                </button>
              </div>
            ) : (
              <div className="card text-center py-12">
                <Clock className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">
                  No immediate slots available. Please browse our doctors for the 
                  earliest available appointment.
                </p>
                <button
                  onClick={() => navigate('/doctors')}
                  className="btn-primary mt-4"
                >
                  Browse Doctors
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default EmergencyBooking;