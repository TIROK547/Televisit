'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle, Clock, Activity, CheckCircle,
  Zap, Heart, FileText, Sparkles
} from 'lucide-react';
import api from '../services/api';
import Header from '../components/Header';
import Footer from '../components/Footer';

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
    accuracy: number;
    keywords_detected: string[];
  };
  locked_slots: LockedSlot[];
  lock_expires_at: string;
  time_remaining: number;
}

const EmergencyBooking: React.FC = () => {
  const router = useRouter();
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
              router.push('/doctors'); // Redirect when time expires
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

      router.push(`/appointments/${response.data.id}/payment`);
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 relative overflow-hidden">
      {/* Decorative Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-red-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-orange-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-yellow-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000"></div>
      </div>

      <Header />

      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Step 1: Symptom Input */}
        {step === 'input' && (
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 p-8">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-4 bg-gradient-to-br from-red-600 to-orange-600 rounded-2xl shadow-lg">
                <AlertTriangle className="h-10 w-10 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-extrabold bg-gradient-to-r from-red-600 to-orange-600 bg-clip-text text-transparent">
                  Emergency Consultation
                </h1>
                <p className="text-gray-600 text-lg">
                  Describe your symptoms for immediate AI assessment
                </p>
              </div>
            </div>

            <div className="bg-gradient-to-r from-yellow-50 to-amber-50 border-2 border-yellow-300 rounded-2xl p-5 mb-8 shadow-md">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-gradient-to-br from-yellow-600 to-amber-600 rounded-xl flex-shrink-0">
                  <AlertTriangle className="h-5 w-5 text-white" />
                </div>
                <div className="text-sm text-yellow-900">
                  <p className="font-bold mb-2">For Life-Threatening Emergencies:</p>
                  <p className="leading-relaxed">
                    If you are experiencing severe chest pain, difficulty breathing,
                    heavy bleeding, or loss of consciousness, call emergency services
                    immediately (911 or your local emergency number).
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-gray-900 mb-3">
                  <FileText className="h-5 w-5 text-red-600" />
                  Describe your symptoms in detail *
                </label>
                <textarea
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  className="block w-full px-4 py-4 border-2 border-gray-200 rounded-2xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all resize-none"
                  rows={8}
                  placeholder="Please describe:
- What symptoms are you experiencing?
- When did they start?
- How severe are they (1-10)?
- Any relevant medical history?

Example: I have severe chest pain that started 30 minutes ago, rated 8/10. The pain radiates to my left arm. I have a history of high blood pressure."
                />
                <div className="flex items-center justify-between mt-3">
                  <p className="text-sm text-gray-500">
                    Minimum 10 characters required
                  </p>
                  <p className={`text-sm font-semibold ${
                    symptoms.length >= 10 ? 'text-green-600' : 'text-gray-400'
                  }`}>
                    {symptoms.length} / 10
                  </p>
                </div>
              </div>

              <button
                onClick={handleSubmitSymptoms}
                disabled={loading || symptoms.length < 10}
                className="w-full flex items-center justify-center gap-3 px-8 py-5 bg-gradient-to-r from-red-600 to-orange-600 text-white font-bold rounded-2xl hover:shadow-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed text-lg hover:scale-105 disabled:hover:scale-100"
              >
                {loading ? (
                  <>
                    <Activity className="animate-spin h-6 w-6" />
                    Analyzing symptoms with AI...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-6 w-6" />
                    Get AI Assessment
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Step 2: AI Assessment */}
        {step === 'assessment' && emergencyBooking && (
          <div className="space-y-6">
            {/* Assessment Result */}
            <div className={`bg-white rounded-3xl shadow-2xl border-4 p-8 ${
              emergencyBooking.is_emergency
                ? 'border-red-500'
                : 'border-yellow-500'
            }`}>
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                  <div className={`p-4 rounded-2xl shadow-lg ${
                    emergencyBooking.is_emergency
                      ? 'bg-gradient-to-br from-red-600 to-orange-600'
                      : 'bg-gradient-to-br from-yellow-600 to-amber-600'
                  }`}>
                    {emergencyBooking.is_emergency ? (
                      <Zap className="h-10 w-10 text-white" />
                    ) : (
                      <img src="/logos/televisit_logo.svg" alt="TeleVisit" className="h-10 w-10" />
                    )}
                  </div>
                  <div>
                    <h2 className={`text-3xl font-extrabold ${
                      emergencyBooking.is_emergency
                        ? 'bg-gradient-to-r from-red-600 to-orange-600 bg-clip-text text-transparent'
                        : 'bg-gradient-to-r from-yellow-600 to-amber-600 bg-clip-text text-transparent'
                    }`}>
                      {emergencyBooking.is_emergency
                        ? 'Emergency Detected'
                        : 'Urgent Care Recommended'}
                    </h2>
                    <p className="text-gray-600 text-lg mt-1">
                      Urgency Score: <span className="font-bold">{emergencyBooking.urgency_score}/5</span>
                    </p>
                  </div>
                </div>

                {emergencyBooking.is_emergency && (
                  <div className="text-center bg-gradient-to-br from-red-50 to-orange-50 border-2 border-red-300 rounded-2xl p-4 shadow-md">
                    <div className="text-4xl font-extrabold bg-gradient-to-r from-red-600 to-orange-600 bg-clip-text text-transparent mb-1">
                      {formatTime(timeRemaining)}
                    </div>
                    <p className="text-sm text-gray-600 font-semibold">Time remaining</p>
                  </div>
                )}
              </div>

              {/* AI Insights */}
              <div className="bg-gradient-to-br from-gray-50 to-white rounded-2xl border border-gray-200 p-6 mb-6 shadow-sm">
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="h-5 w-5 text-primary-600" />
                  <h3 className="font-bold text-gray-900 text-lg">
                    AI Analysis
                  </h3>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-white rounded-xl border border-gray-200">
                    <span className="text-sm font-semibold text-gray-700">Emergency Status:</span>
                    <span className={`font-bold px-3 py-1 rounded-lg ${
                      emergencyBooking.is_emergency
                        ? 'bg-gradient-to-r from-red-600 to-orange-600 text-white'
                        : 'bg-gradient-to-r from-yellow-600 to-amber-600 text-white'
                    }`}>
                      {emergencyBooking.is_emergency ? 'EMERGENCY' : 'Non-Emergency'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-white rounded-xl border border-gray-200">
                    <span className="text-sm font-semibold text-gray-700">AI Confidence:</span>
                    <span className="font-bold text-gray-900">
                      {(emergencyBooking.ai_assessment.accuracy * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3 mt-3 overflow-hidden">
                    <div
                      className={`h-3 rounded-full transition-all duration-500 ${
                        emergencyBooking.is_emergency
                          ? 'bg-gradient-to-r from-red-600 to-orange-600'
                          : 'bg-gradient-to-r from-yellow-500 to-amber-500'
                      }`}
                      style={{ width: `${emergencyBooking.ai_assessment.accuracy * 100}%` }}
                    />
                  </div>
                </div>
              </div>

              {emergencyBooking.is_emergency ? (
                <div className="bg-gradient-to-r from-red-50 to-orange-50 border-2 border-red-300 rounded-2xl p-5 shadow-md">
                  <div className="flex items-start gap-3">
                    <Zap className="h-6 w-6 text-red-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-red-900 mb-1">
                        Emergency Priority Access Granted
                      </p>
                      <p className="text-sm text-red-800 leading-relaxed">
                        We've reserved the next 3 available slots for you. Please select one within{' '}
                        <strong className="text-red-900">{formatTime(timeRemaining)}</strong> or the reservation
                        will expire.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-gradient-to-r from-yellow-50 to-amber-50 border-2 border-yellow-300 rounded-2xl p-5 shadow-md">
                  <div className="flex items-start gap-3">
                    <Heart className="h-6 w-6 text-yellow-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-yellow-900 mb-1">
                        Urgent Care Recommended
                      </p>
                      <p className="text-sm text-yellow-800 leading-relaxed">
                        We recommend booking an appointment soon. Select from the available slots below.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Available Slots */}
            {emergencyBooking.locked_slots.length > 0 ? (
              <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 p-8">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 bg-gradient-to-br from-primary-600 to-blue-600 rounded-xl">
                    <Clock className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900">
                    {emergencyBooking.is_emergency
                      ? 'Reserved Emergency Slots'
                      : 'Available Slots'}
                  </h3>
                </div>

                <div className="space-y-4">
                  {emergencyBooking.locked_slots.map((slot, idx) => (
                    <button
                      key={slot.id}
                      onClick={() => setSelectedSlotId(slot.id)}
                      className={`w-full p-6 border-2 rounded-2xl text-left transition-all ${
                        selectedSlotId === slot.id
                          ? 'border-primary-600 bg-gradient-to-r from-primary-50 to-blue-50 shadow-xl scale-105'
                          : 'border-gray-200 hover:border-primary-300 hover:shadow-lg bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          {emergencyBooking.is_emergency && (
                            <div className={`text-3xl font-extrabold px-4 py-2 rounded-xl ${
                              selectedSlotId === slot.id
                                ? 'bg-gradient-to-r from-primary-600 to-blue-600 text-white'
                                : 'bg-gradient-to-r from-gray-100 to-gray-200 text-gray-600'
                            }`}>
                              #{idx + 1}
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-gray-900 text-lg mb-1">
                              {convertToLocalTime(slot.start_datetime)}
                            </p>
                            <div className="flex items-center gap-3 text-sm text-gray-600">
                              <span className="flex items-center gap-1">
                                <Clock className="h-4 w-4" />
                                {slot.duration_minutes} minutes
                              </span>
                              <span className="text-gray-400">•</span>
                              <span className="font-bold text-primary-600">
                                ${slot.price_display}
                              </span>
                            </div>
                          </div>
                        </div>
                        {selectedSlotId === slot.id && (
                          <div className="p-2 bg-gradient-to-br from-green-600 to-emerald-600 rounded-xl shadow-md">
                            <CheckCircle className="h-6 w-6 text-white" />
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>

                <button
                  onClick={handleBookEmergencySlot}
                  disabled={!selectedSlotId || loading}
                  className="w-full flex items-center justify-center gap-3 px-8 py-5 bg-gradient-to-r from-primary-600 to-blue-600 text-white font-bold rounded-2xl hover:shadow-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed text-lg mt-6 hover:scale-105 disabled:hover:scale-100"
                >
                  {loading ? (
                    <>
                      <Activity className="animate-spin h-6 w-6" />
                      Booking...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-6 w-6" />
                      Confirm Emergency Booking
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 p-12 text-center">
                <div className="inline-flex p-6 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full mb-6">
                  <Clock className="h-16 w-16 text-gray-400" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">
                  No Immediate Slots Available
                </h3>
                <p className="text-gray-600 mb-6 max-w-md mx-auto">
                  We're sorry, but there are no immediate slots available. Please browse our doctors
                  for the earliest available appointment.
                </p>
                <button
                  onClick={() => router.push('/doctors')}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-primary-600 to-blue-600 text-white font-semibold rounded-xl hover:shadow-xl transition-all"
                >
                  Browse Doctors
                </button>
              </div>
            )}
          </div>
        )}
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

export default EmergencyBooking;
