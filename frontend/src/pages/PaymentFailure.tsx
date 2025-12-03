'use client';

import React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  XCircle, ArrowLeft, HelpCircle, Phone,
  Mail, RefreshCw, Home, AlertTriangle
} from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';

const PaymentFailure: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const appointmentId = searchParams?.get('appointment');

  const handleRetryPayment = () => {
    if (appointmentId) {
      router.push(`/appointments/${appointmentId}/payment`);
    } else {
      router.push('/dashboard');
    }
  };

  const commonReasons = [
    {
      icon: <AlertTriangle className="h-5 w-5" />,
      title: 'Insufficient Funds',
      description: 'Your card may not have enough balance'
    },
    {
      icon: <AlertTriangle className="h-5 w-5" />,
      title: 'Card Declined',
      description: 'Your bank may have declined the transaction'
    },
    {
      icon: <AlertTriangle className="h-5 w-5" />,
      title: 'Incorrect Details',
      description: 'Card number, CVV, or expiry date may be incorrect'
    },
    {
      icon: <AlertTriangle className="h-5 w-5" />,
      title: 'Connection Issue',
      description: 'Network problem during payment processing'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-orange-50 flex flex-col">
      <Header />

      <div className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-2xl w-full">
          {/* Failure Animation */}
          <div className="text-center mb-12 animate-fade-in">
            <div className="inline-flex items-center justify-center w-32 h-32 bg-gradient-to-br from-red-400 to-rose-500 rounded-full mb-8 animate-shake shadow-2xl">
              <XCircle className="h-20 w-20 text-white" strokeWidth={3} />
            </div>

            <div className="space-y-4">
              <h1 className="text-5xl font-extrabold text-gray-900">
                Payment Failed
              </h1>
              <p className="text-2xl text-gray-600">
                We couldn't process your payment
              </p>
              <p className="text-lg text-gray-500 max-w-xl mx-auto">
                Don't worry! Your appointment slot is still reserved for the next 15 minutes. You can try again.
              </p>
            </div>
          </div>

          {/* Failure Card */}
          <div className="bg-white rounded-3xl shadow-2xl p-8 border border-gray-100 mb-8">
            {/* Common Reasons */}
            <div className="mb-8">
              <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <HelpCircle className="h-6 w-6 text-orange-600" />
                Common Reasons for Payment Failure
              </h2>
              <div className="grid md:grid-cols-2 gap-4">
                {commonReasons.map((reason, index) => (
                  <div key={index} className="flex items-start gap-3 p-4 bg-red-50 rounded-xl border border-red-200">
                    <div className="text-red-600 mt-1">{reason.icon}</div>
                    <div>
                      <h3 className="font-semibold text-gray-900 text-sm mb-1">{reason.title}</h3>
                      <p className="text-xs text-gray-600">{reason.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* What to Do */}
            <div className="mb-8 p-6 bg-gradient-to-r from-blue-50 to-primary-50 rounded-2xl border-2 border-blue-200">
              <h3 className="font-bold text-gray-900 mb-4 text-lg">What You Can Do:</h3>
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <span className="text-blue-600 mt-1">✓</span>
                  <span className="text-gray-700">Check your card details and try again</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-blue-600 mt-1">✓</span>
                  <span className="text-gray-700">Try a different payment method</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-blue-600 mt-1">✓</span>
                  <span className="text-gray-700">Contact your bank if the issue persists</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-blue-600 mt-1">✓</span>
                  <span className="text-gray-700">Reach out to our support team for assistance</span>
                </li>
              </ul>
            </div>

            {/* Action Buttons */}
            <div className="grid md:grid-cols-2 gap-4 mb-6">
              <button
                onClick={handleRetryPayment}
                className="bg-gradient-to-r from-primary-600 to-blue-600 hover:from-primary-700 hover:to-blue-700 text-white font-semibold py-4 px-6 rounded-xl transition-all flex items-center justify-center shadow-lg hover:shadow-xl"
              >
                <RefreshCw className="h-5 w-5 mr-2" />
                Try Again
              </button>
              <button
                onClick={() => router.push('/dashboard')}
                className="bg-white hover:bg-gray-50 text-gray-700 font-semibold py-4 px-6 rounded-xl transition-all flex items-center justify-center border-2 border-gray-200 shadow-sm hover:shadow-md"
              >
                <Home className="h-5 w-5 mr-2" />
                Go to Dashboard
              </button>
            </div>

            {/* Contact Support */}
            <div className="pt-6 border-t border-gray-200">
              <h3 className="font-semibold text-gray-900 mb-3 text-center">Need Help?</h3>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <a
                  href="mailto:support@televisit24.com"
                  className="flex items-center justify-center gap-2 text-primary-600 hover:text-primary-700 font-medium py-2 px-4 rounded-lg hover:bg-primary-50 transition"
                >
                  <Mail className="h-5 w-5" />
                  support@televisit24.com
                </a>
                <a
                  href="tel:+1234567890"
                  className="flex items-center justify-center gap-2 text-primary-600 hover:text-primary-700 font-medium py-2 px-4 rounded-lg hover:bg-primary-50 transition"
                >
                  <Phone className="h-5 w-5" />
                  +1 (234) 567-890
                </a>
              </div>
            </div>
          </div>

          {/* Reservation Notice */}
          <div className="bg-gradient-to-r from-yellow-50 to-amber-50 border-2 border-yellow-300 rounded-2xl p-6 text-center">
            <AlertTriangle className="h-10 w-10 text-yellow-600 mx-auto mb-3" />
            <p className="font-semibold text-yellow-900 mb-2">Your Appointment Slot is Reserved</p>
            <p className="text-sm text-yellow-800">
              We're holding your appointment slot for the next 15 minutes. Please complete your payment within this time to confirm your booking.
            </p>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          10%, 30%, 50%, 70%, 90% { transform: translateX(-10px); }
          20%, 40%, 60%, 80% { transform: translateX(10px); }
        }
        .animate-fade-in {
          animation: fade-in 0.6s ease-out;
        }
        .animate-shake {
          animation: shake 0.8s ease-in-out;
        }
      `}</style>

      <Footer />
    </div>
  );
};

export default PaymentFailure;
