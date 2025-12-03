'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import {
  CreditCard, Wallet, CheckCircle, ArrowRight,
  Lock, Shield, Calendar, Clock, Video, MapPin,
  ChevronLeft, AlertCircle
} from 'lucide-react';
import api from '../services/api';
import Header from '../components/Header';
import Footer from '../components/Footer';

interface PaymentPageProps {
  appointmentId: string;
}

interface Appointment {
  id: string;
  doctor_name: string;
  start_datetime: string;
  local_start_datetime: string;
  appointment_type: string;
  price_display: number;
  duration_minutes: number;
  chief_complaint: string;
  doctor?: {
    avatar?: string;
  };
}

const PaymentPage: React.FC<PaymentPageProps> = ({ appointmentId }) => {
  const { t } = useTranslation();
  const router = useRouter();
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<'card' | 'wallet' | null>(null);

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
      router.push('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async (testResult: 'success' | 'failure') => {
    if (!selectedMethod) {
      alert('Please select a payment method');
      return;
    }

    setProcessing(true);

    // Simulate payment processing
    await new Promise(resolve => setTimeout(resolve, 2000));

    setProcessing(false);

    // For testing: route to success or failure based on parameter
    if (testResult === 'success') {
      router.push(`/payment/success?appointment=${appointmentId}`);
    } else {
      router.push(`/payment/failure?appointment=${appointmentId}`);
    }
  };

  const formatDateTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return {
      date: date.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      }),
      time: date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading payment details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!appointment) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
            <p className="text-gray-600">Appointment not found</p>
            <button
              onClick={() => router.push('/dashboard')}
              className="mt-4 btn-primary"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { date, time } = formatDateTime(appointment.local_start_datetime);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex flex-col">
      <Header />

      <div className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Back Button */}
        <button
          onClick={() => router.back()}
          className="mb-6 flex items-center gap-2 text-gray-600 hover:text-gray-900 transition"
        >
          <ChevronLeft className="h-5 w-5" />
          <span>Back</span>
        </button>

        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-primary-500 to-blue-600 rounded-full mb-4">
            <Lock className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Secure Payment</h1>
          <p className="text-lg text-gray-600">Complete your booking payment</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Payment Methods */}
          <div className="lg:col-span-2 space-y-6">
            {/* Security Banner */}
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-2xl p-4">
              <div className="flex items-center gap-3">
                <Shield className="h-6 w-6 text-green-600 flex-shrink-0" />
                <div>
                  <p className="font-semibold text-green-900 text-sm">Secure Payment</p>
                  <p className="text-green-700 text-xs">Your payment information is encrypted and secure</p>
                </div>
              </div>
            </div>

            {/* Payment Method Selection */}
            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Select Payment Method</h2>

              <div className="space-y-4">
                {/* Credit Card Option */}
                <button
                  onClick={() => setSelectedMethod('card')}
                  className={`w-full p-5 border-2 rounded-xl transition-all text-left ${
                    selectedMethod === 'card'
                      ? 'border-primary-500 bg-gradient-to-r from-primary-50 to-blue-50 shadow-md'
                      : 'border-gray-200 hover:border-primary-300 hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl ${
                        selectedMethod === 'card'
                          ? 'bg-gradient-to-br from-primary-600 to-blue-600'
                          : 'bg-gray-100'
                      }`}>
                        <CreditCard className={`h-6 w-6 ${
                          selectedMethod === 'card' ? 'text-white' : 'text-gray-600'
                        }`} />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 text-lg">Credit/Debit Card</h3>
                        <p className="text-sm text-gray-600">Pay securely with your card</p>
                      </div>
                    </div>
                    {selectedMethod === 'card' && (
                      <CheckCircle className="h-6 w-6 text-primary-600" />
                    )}
                  </div>
                </button>

                {/* Digital Wallet Option */}
                <button
                  onClick={() => setSelectedMethod('wallet')}
                  className={`w-full p-5 border-2 rounded-xl transition-all text-left ${
                    selectedMethod === 'wallet'
                      ? 'border-purple-500 bg-gradient-to-r from-purple-50 to-pink-50 shadow-md'
                      : 'border-gray-200 hover:border-purple-300 hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl ${
                        selectedMethod === 'wallet'
                          ? 'bg-gradient-to-br from-purple-600 to-pink-600'
                          : 'bg-gray-100'
                      }`}>
                        <Wallet className={`h-6 w-6 ${
                          selectedMethod === 'wallet' ? 'text-white' : 'text-gray-600'
                        }`} />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 text-lg">Digital Wallet</h3>
                        <p className="text-sm text-gray-600">Apple Pay, Google Pay, etc.</p>
                      </div>
                    </div>
                    {selectedMethod === 'wallet' && (
                      <CheckCircle className="h-6 w-6 text-purple-600" />
                    )}
                  </div>
                </button>
              </div>

              {/* Test Buttons (For Development) */}
              <div className="mt-8 pt-6 border-t border-gray-200">
                <p className="text-sm text-gray-500 mb-3">Test Payment (Development Only):</p>
                <div className="flex gap-3">
                  <button
                    onClick={() => handlePayment('success')}
                    disabled={!selectedMethod || processing}
                    className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold py-3 px-6 rounded-xl transition-all flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {processing ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                        Processing...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-5 w-5 mr-2" />
                        Test Success
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => handlePayment('failure')}
                    disabled={!selectedMethod || processing}
                    className="flex-1 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-semibold py-3 px-6 rounded-xl transition-all flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {processing ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                        Processing...
                      </>
                    ) : (
                      <>
                        <AlertCircle className="h-5 w-5 mr-2" />
                        Test Failure
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100 sticky top-8">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Order Summary</h2>

              {/* Doctor Info */}
              <div className="flex items-center gap-3 mb-6 pb-6 border-b border-gray-200">
                <img
                  src={appointment.doctor?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(appointment.doctor_name)}&size=60&background=3b82f6&color=fff&bold=true`}
                  alt={appointment.doctor_name}
                  className="h-14 w-14 rounded-xl ring-2 ring-primary-100"
                />
                <div>
                  <h3 className="font-semibold text-gray-900">{appointment.doctor_name}</h3>
                  <p className="text-sm text-gray-600">Healthcare Professional</p>
                </div>
              </div>

              {/* Appointment Details */}
              <div className="space-y-3 mb-6 pb-6 border-b border-gray-200">
                <div className="flex items-center gap-3 text-sm">
                  <Calendar className="h-5 w-5 text-primary-600 flex-shrink-0" />
                  <span className="text-gray-700">{date}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Clock className="h-5 w-5 text-primary-600 flex-shrink-0" />
                  <span className="text-gray-700">{time}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  {appointment.appointment_type === 'online' ? (
                    <>
                      <Video className="h-5 w-5 text-green-600 flex-shrink-0" />
                      <span className="text-gray-700">Online Video Call</span>
                    </>
                  ) : (
                    <>
                      <MapPin className="h-5 w-5 text-orange-600 flex-shrink-0" />
                      <span className="text-gray-700">In-Person Visit</span>
                    </>
                  )}
                </div>
                {appointment.chief_complaint && (
                  <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs font-semibold text-gray-500 mb-1">Chief Complaint:</p>
                    <p className="text-sm text-gray-700">{appointment.chief_complaint}</p>
                  </div>
                )}
              </div>

              {/* Price Breakdown */}
              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Consultation Fee</span>
                  <span className="font-semibold text-gray-900">${appointment.price_display}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Service Fee</span>
                  <span className="font-semibold text-gray-900">$0.00</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Tax</span>
                  <span className="font-semibold text-gray-900">$0.00</span>
                </div>
              </div>

              {/* Total */}
              <div className="pt-4 border-t-2 border-gray-200">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-bold text-gray-900">Total</span>
                  <span className="text-3xl font-bold bg-gradient-to-r from-primary-600 to-blue-600 bg-clip-text text-transparent">
                    ${appointment.price_display}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default PaymentPage;
