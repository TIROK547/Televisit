'use client';

import React, { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  CheckCircle, ArrowRight, Download, Calendar,
  Home, FileText, Sparkles
} from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';

const PaymentSuccess: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const appointmentId = searchParams?.get('appointment');

  useEffect(() => {
    // Play success sound (optional)
    // const audio = new Audio('/success-sound.mp3');
    // audio.play().catch(err => console.log('Audio play failed:', err));

    // Confetti animation (optional)
    if (typeof window !== 'undefined') {
      // You could add a confetti library here
    }
  }, []);

  const handleViewConfirmation = () => {
    if (appointmentId) {
      router.push(`/appointments/${appointmentId}/confirmation`);
    } else {
      router.push('/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50 flex flex-col">
      <Header />

      <div className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-2xl w-full">
          {/* Success Animation */}
          <div className="text-center mb-12 animate-fade-in">
            <div className="inline-flex items-center justify-center w-32 h-32 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full mb-8 animate-scale-in shadow-2xl relative">
              <CheckCircle className="h-20 w-20 text-white" strokeWidth={3} />
              <div className="absolute inset-0 rounded-full bg-green-400 animate-ping opacity-75"></div>
            </div>

            <div className="space-y-4">
              <h1 className="text-5xl font-extrabold text-gray-900">
                Payment Successful! 🎉
              </h1>
              <p className="text-2xl text-gray-600">
                Your appointment has been confirmed
              </p>
              <p className="text-lg text-gray-500 max-w-xl mx-auto">
                We've sent a confirmation email with all the details. You're all set for your consultation!
              </p>
            </div>
          </div>

          {/* Success Card */}
          <div className="bg-white rounded-3xl shadow-2xl p-8 border border-gray-100 mb-8">
            <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-200">
              <div className="bg-gradient-to-br from-green-100 to-emerald-100 p-4 rounded-2xl">
                <Sparkles className="h-8 w-8 text-green-600" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">What's Next?</h2>
                <p className="text-gray-600">Here are your next steps</p>
              </div>
            </div>

            <div className="space-y-4 mb-8">
              <div className="flex items-start gap-4 p-4 bg-green-50 rounded-xl border border-green-200">
                <div className="bg-green-600 text-white rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0 font-bold">
                  1
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">Check Your Email</h3>
                  <p className="text-sm text-gray-600">
                    We've sent a confirmation with appointment details and instructions
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-4 bg-blue-50 rounded-xl border border-blue-200">
                <div className="bg-blue-600 text-white rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0 font-bold">
                  2
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">Prepare for Your Visit</h3>
                  <p className="text-sm text-gray-600">
                    Gather any medical records or questions you want to discuss
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-4 bg-purple-50 rounded-xl border border-purple-200">
                <div className="bg-purple-600 text-white rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0 font-bold">
                  3
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">Join Your Appointment</h3>
                  <p className="text-sm text-gray-600">
                    Access your appointment from the dashboard when it's time
                  </p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid md:grid-cols-2 gap-4">
              <button
                onClick={handleViewConfirmation}
                className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold py-4 px-6 rounded-xl transition-all flex items-center justify-center shadow-lg hover:shadow-xl"
              >
                <FileText className="h-5 w-5 mr-2" />
                View Confirmation
                <ArrowRight className="h-5 w-5 ml-2" />
              </button>
              <button
                onClick={() => router.push('/dashboard')}
                className="bg-white hover:bg-gray-50 text-gray-700 font-semibold py-4 px-6 rounded-xl transition-all flex items-center justify-center border-2 border-gray-200 shadow-sm hover:shadow-md"
              >
                <Home className="h-5 w-5 mr-2" />
                Go to Dashboard
              </button>
            </div>
          </div>

          {/* Additional Info */}
          <div className="text-center">
            <p className="text-sm text-gray-500">
              Need help? Contact our support team at{' '}
              <a href="mailto:support@televisit24.com" className="text-primary-600 hover:text-primary-700 font-medium">
                support@televisit24.com
              </a>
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
        @keyframes scale-in {
          from {
            transform: scale(0);
          }
          to {
            transform: scale(1);
          }
        }
        .animate-fade-in {
          animation: fade-in 0.6s ease-out;
        }
        .animate-scale-in {
          animation: scale-in 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }
        @keyframes ping {
          75%, 100% {
            transform: scale(1.5);
            opacity: 0;
          }
        }
        .animate-ping {
          animation: ping 1s cubic-bezier(0, 0, 0.2, 1) infinite;
        }
      `}</style>

      <Footer />
    </div>
  );
};

export default PaymentSuccess;
