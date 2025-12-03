'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle, Calendar, Clock, Video, MapPin, User,
  Mail, Phone, FileText, Home, ChevronRight, Download,
  Share2, Bell, Heart
} from 'lucide-react';
import api from '../services/api';
import Header from '../components/Header';
import Footer from '../components/Footer';

interface Appointment {
  id: string;
  doctor_name: string;
  patient_name: string;
  start_datetime: string;
  end_datetime: string;
  local_start_datetime: string;
  local_end_datetime: string;
  appointment_type: string;
  status: string;
  urgency: string;
  chief_complaint: string;
  symptoms: string;
  patient_notes: string;
  price_display: number;
  duration_minutes: number;
  currency: string;
  doctor?: {
    avatar?: string;
    email?: string;
    phone?: string;
  };
  patient?: {
    avatar?: string;
    email?: string;
    phone?: string;
  };
}

interface AppointmentConfirmationProps {
  appointmentId: string;
}

const AppointmentConfirmation: React.FC<AppointmentConfirmationProps> = ({ appointmentId }) => {
  const { t } = useTranslation();
  const router = useRouter();
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (appointmentId) {
      fetchAppointment();
    }
  }, [appointmentId]);

  const fetchAppointment = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/appointments/${appointmentId}/`);
      setAppointment(response.data);
    } catch (err: any) {
      console.error('Error fetching appointment:', err);
      setError('Failed to load appointment details');
    } finally {
      setLoading(false);
    }
  };

  const formatDateTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return {
      date: date.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      }),
      time: date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      dayOfWeek: date.toLocaleDateString('en-US', { weekday: 'short' })
    };
  };

  const handleDownloadConfirmation = () => {
    if (!appointment) return;

    const { date, time } = formatDateTime(appointment.local_start_datetime);
    const content = `
APPOINTMENT CONFIRMATION
========================

Confirmation Number: ${appointment.id}
Status: ${appointment.status.replace(/_/g, ' ').toUpperCase()}

APPOINTMENT DETAILS:
-------------------
Doctor: ${appointment.doctor_name}
Patient: ${appointment.patient_name}
Date: ${date}
Time: ${time}
Duration: ${appointment.duration_minutes} minutes
Type: ${appointment.appointment_type === 'online' ? 'Online Video Consultation' : 'In-Person Visit'}

REASON FOR VISIT:
----------------
${appointment.chief_complaint || 'General Consultation'}

${appointment.symptoms ? `SYMPTOMS:\n${appointment.symptoms}\n` : ''}
${appointment.patient_notes ? `NOTES:\n${appointment.patient_notes}\n` : ''}

PAYMENT INFORMATION:
-------------------
Amount Paid: $${appointment.price_display}
Currency: ${appointment.currency}

---
This is your appointment confirmation. Please keep this for your records.
    `.trim();

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `appointment-confirmation-${appointment.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading confirmation...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !appointment) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center max-w-md">
            <div className="bg-red-100 rounded-full p-6 inline-flex mb-4">
              <FileText className="h-12 w-12 text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Appointment Not Found</h2>
            <p className="text-gray-600 mb-6">
              We couldn't find the appointment you're looking for.
            </p>
            <button
              onClick={() => router.push('/dashboard')}
              className="btn-primary inline-flex items-center"
            >
              <Home className="h-5 w-5 mr-2" />
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { date, time } = formatDateTime(appointment.local_start_datetime);

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-blue-50 flex flex-col">
      <Header />

      <div className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Success Animation */}
        <div className="text-center mb-8 animate-fade-in">
          <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full mb-6 animate-bounce-once shadow-2xl">
            <CheckCircle className="h-14 w-14 text-white" strokeWidth={3} />
          </div>
          <h1 className="text-4xl font-extrabold text-gray-900 mb-3">
            Appointment Confirmed!
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Your appointment has been successfully booked. We've sent a confirmation email with all the details.
          </p>
        </div>

        {/* Confirmation Card */}
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-100 mb-6">
          {/* Header with Status */}
          <div className="bg-gradient-to-r from-green-500 to-emerald-600 px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-white text-lg font-semibold">Confirmation Number</h2>
                <p className="text-green-100 text-sm font-mono">{appointment.id.substring(0, 13).toUpperCase()}</p>
              </div>
              <span className="bg-white/20 backdrop-blur-sm text-white px-4 py-2 rounded-full text-sm font-semibold capitalize border border-white/30">
                {appointment.status.replace(/_/g, ' ')}
              </span>
            </div>
          </div>

          <div className="p-8">
            {/* Doctor/Patient Info */}
            <div className="flex items-center gap-6 mb-8 pb-8 border-b border-gray-200">
              <img
                src={appointment.doctor?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(appointment.doctor_name)}&size=100&background=3b82f6&color=fff&bold=true`}
                alt={appointment.doctor_name}
                className="h-20 w-20 rounded-2xl ring-4 ring-primary-100 shadow-lg"
              />
              <div className="flex-1">
                <h3 className="text-2xl font-bold text-gray-900 mb-1">
                  {appointment.doctor_name}
                </h3>
                <p className="text-gray-600">Healthcare Professional</p>
                {appointment.doctor?.email && (
                  <div className="flex items-center gap-2 mt-2 text-sm text-gray-500">
                    <Mail className="h-4 w-4" />
                    <span>{appointment.doctor.email}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Appointment Details Grid */}
            <div className="grid md:grid-cols-2 gap-6 mb-8">
              {/* Date & Time */}
              <div className="bg-gradient-to-br from-blue-50 to-primary-50 rounded-2xl p-6 border border-blue-100">
                <div className="flex items-start gap-4">
                  <div className="bg-primary-100 p-3 rounded-xl">
                    <Calendar className="h-6 w-6 text-primary-600" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900 mb-1">Date & Time</h4>
                    <p className="text-gray-700 font-medium">{date}</p>
                    <p className="text-gray-600">{time}</p>
                  </div>
                </div>
              </div>

              {/* Duration */}
              <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-6 border border-purple-100">
                <div className="flex items-start gap-4">
                  <div className="bg-purple-100 p-3 rounded-xl">
                    <Clock className="h-6 w-6 text-purple-600" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900 mb-1">Duration</h4>
                    <p className="text-gray-700 font-medium">{appointment.duration_minutes} minutes</p>
                    <p className="text-gray-600">Consultation time</p>
                  </div>
                </div>
              </div>

              {/* Appointment Type */}
              <div className={`rounded-2xl p-6 border ${
                appointment.appointment_type === 'online'
                  ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-100'
                  : 'bg-gradient-to-br from-orange-50 to-amber-50 border-orange-100'
              }`}>
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-xl ${
                    appointment.appointment_type === 'online' ? 'bg-green-100' : 'bg-orange-100'
                  }`}>
                    {appointment.appointment_type === 'online' ? (
                      <Video className="h-6 w-6 text-green-600" />
                    ) : (
                      <MapPin className="h-6 w-6 text-orange-600" />
                    )}
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900 mb-1">Type</h4>
                    <p className="text-gray-700 font-medium capitalize">
                      {appointment.appointment_type === 'online' ? 'Online Video Call' : 'In-Person Visit'}
                    </p>
                    <p className="text-gray-600">
                      {appointment.appointment_type === 'online' ? 'Connect from anywhere' : 'Office visit'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Payment */}
              <div className="bg-gradient-to-br from-yellow-50 to-amber-50 rounded-2xl p-6 border border-yellow-100">
                <div className="flex items-start gap-4">
                  <div className="bg-yellow-100 p-3 rounded-xl">
                    <Heart className="h-6 w-6 text-yellow-600" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900 mb-1">Payment</h4>
                    <p className="text-gray-700 font-medium text-2xl">${appointment.price_display}</p>
                    <p className="text-gray-600">Paid successfully</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Reason for Visit */}
            {appointment.chief_complaint && (
              <div className="mb-6">
                <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary-600" />
                  Reason for Visit
                </h4>
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                  <p className="text-gray-700">{appointment.chief_complaint}</p>
                  {appointment.symptoms && (
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <p className="text-sm font-semibold text-gray-600 mb-1">Symptoms:</p>
                      <p className="text-gray-700">{appointment.symptoms}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Important Information */}
            <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-6">
              <div className="flex items-start gap-3">
                <Bell className="h-6 w-6 text-blue-600 mt-1 flex-shrink-0" />
                <div>
                  <h4 className="font-semibold text-blue-900 mb-2">Important Reminders</h4>
                  <ul className="space-y-2 text-sm text-blue-800">
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 mt-0.5">•</span>
                      <span>You'll receive a reminder 24 hours and 1 hour before your appointment</span>
                    </li>
                    {appointment.appointment_type === 'online' && (
                      <li className="flex items-start gap-2">
                        <span className="text-blue-600 mt-0.5">•</span>
                        <span>Make sure you have a stable internet connection and your camera/microphone are working</span>
                      </li>
                    )}
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 mt-0.5">•</span>
                      <span>Please arrive/join 5 minutes early</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 mt-0.5">•</span>
                      <span>If you need to cancel or reschedule, please do so at least 24 hours in advance</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid md:grid-cols-3 gap-4 mb-8">
          <button
            onClick={handleDownloadConfirmation}
            className="bg-white hover:bg-gray-50 text-gray-700 font-medium py-4 px-6 rounded-xl transition-all flex items-center justify-center border-2 border-gray-200 shadow-sm hover:shadow-md"
          >
            <Download className="h-5 w-5 mr-2" />
            Download
          </button>
          <button
            onClick={() => router.push(`/appointments/${appointment.id}`)}
            className="bg-white hover:bg-gray-50 text-gray-700 font-medium py-4 px-6 rounded-xl transition-all flex items-center justify-center border-2 border-gray-200 shadow-sm hover:shadow-md"
          >
            <FileText className="h-5 w-5 mr-2" />
            View Details
          </button>
          <button
            onClick={() => router.push('/dashboard')}
            className="bg-gradient-to-r from-primary-600 to-blue-600 hover:from-primary-700 hover:to-blue-700 text-white font-medium py-4 px-6 rounded-xl transition-all flex items-center justify-center shadow-lg hover:shadow-xl"
          >
            <Home className="h-5 w-5 mr-2" />
            Go to Dashboard
          </button>
        </div>

        {/* Next Steps */}
        <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
          <h3 className="text-xl font-bold text-gray-900 mb-4">What happens next?</h3>
          <div className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="bg-primary-100 rounded-full p-2 flex-shrink-0">
                <span className="font-bold text-primary-600">1</span>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900">Confirmation Email</h4>
                <p className="text-gray-600 text-sm">Check your email for appointment details and instructions</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="bg-primary-100 rounded-full p-2 flex-shrink-0">
                <span className="font-bold text-primary-600">2</span>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900">Prepare for Visit</h4>
                <p className="text-gray-600 text-sm">Gather any relevant medical records or questions you want to discuss</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="bg-primary-100 rounded-full p-2 flex-shrink-0">
                <span className="font-bold text-primary-600">3</span>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900">Attend Appointment</h4>
                <p className="text-gray-600 text-sm">
                  {appointment.appointment_type === 'online'
                    ? 'Join the video call from your dashboard when it\'s time'
                    : 'Arrive at the clinic 5 minutes before your scheduled time'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes bounce-once {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-20px);
          }
        }
        .animate-fade-in {
          animation: fade-in 0.6s ease-out;
        }
        .animate-bounce-once {
          animation: bounce-once 0.6s ease-out;
        }
      `}</style>

      <Footer />
    </div>
  );
};

export default AppointmentConfirmation;
