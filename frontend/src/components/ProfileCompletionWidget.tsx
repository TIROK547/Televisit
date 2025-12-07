'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle, XCircle, AlertCircle, ChevronRight, Award, DollarSign,
  Stethoscope, MapPin
} from 'lucide-react';

interface ProfileCompletionWidgetProps {
  doctorProfile: any;
}

const ProfileCompletionWidget: React.FC<ProfileCompletionWidgetProps> = ({ doctorProfile }) => {
  const router = useRouter();

  // Calculate completion steps
  const steps = [
    {
      id: 'specialties',
      label: 'Select Specialties',
      completed: doctorProfile?.categories?.length > 0,
      required: true,
      icon: Stethoscope,
      description: 'Choose your medical specialties',
    },
    {
      id: 'professional',
      label: 'Professional Info',
      completed: doctorProfile?.medical_license_number && doctorProfile?.qualifications && doctorProfile?.bio,
      required: true,
      icon: Award,
      description: 'License, qualifications, and bio',
    },
    {
      id: 'pricing',
      label: 'Set Your Rates',
      completed: doctorProfile?.price_per_visit_online || doctorProfile?.price_per_visit_in_person,
      required: true,
      icon: DollarSign,
      description: 'Online/in-person consultation prices',
    },
    {
      id: 'clinic',
      label: 'Clinic Details',
      completed: doctorProfile?.is_available_in_person ? doctorProfile?.clinic_name && doctorProfile?.clinic_address : true,
      required: false,
      icon: MapPin,
      description: 'Add clinic location (optional)',
    },
  ];

  const completedSteps = steps.filter(step => step.completed).length;
  const totalSteps = steps.length;
  const requiredCompleted = steps.filter(step => step.required && step.completed).length;
  const totalRequired = steps.filter(step => step.required).length;
  const isProfileComplete = requiredCompleted === totalRequired;
  const completionPercentage = Math.round((completedSteps / totalSteps) * 100);

  if (isProfileComplete && doctorProfile?.is_accepting_patients) {
    return null; // Hide widget when profile is complete
  }

  return (
    <div className={`mb-8 rounded-2xl shadow-xl overflow-hidden ${
      isProfileComplete
        ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200'
        : 'bg-gradient-to-br from-yellow-50 to-orange-50 border-2 border-yellow-300'
    }`}>
      <div className="p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              {isProfileComplete ? (
                <CheckCircle className="h-8 w-8 text-green-600" />
              ) : (
                <AlertCircle className="h-8 w-8 text-yellow-600" />
              )}
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  {isProfileComplete ? 'Profile Complete!' : 'Complete Your Doctor Profile'}
                </h2>
                <p className="text-sm text-gray-600">
                  {isProfileComplete
                    ? 'Activate your profile to start accepting patients'
                    : `${requiredCompleted} of ${totalRequired} required steps completed`
                  }
                </p>
              </div>
            </div>
          </div>

          <div className="text-right">
            <div className="text-4xl font-bold text-gray-900">{completionPercentage}%</div>
            <div className="text-xs text-gray-600">Complete</div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-6">
          <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                isProfileComplete ? 'bg-gradient-to-r from-green-500 to-emerald-500' : 'bg-gradient-to-r from-yellow-500 to-orange-500'
              }`}
              style={{ width: `${completionPercentage}%` }}
            />
          </div>
        </div>

        {/* Steps */}
        <div className="space-y-3 mb-6">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <div
                key={step.id}
                className={`flex items-center gap-4 p-4 rounded-xl transition-all ${
                  step.completed
                    ? 'bg-white/80 border-2 border-green-200'
                    : 'bg-white/50 border-2 border-gray-200 hover:border-yellow-300'
                }`}
              >
                <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
                  step.completed
                    ? 'bg-green-100'
                    : 'bg-gray-100'
                }`}>
                  {step.completed ? (
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  ) : (
                    <Icon className="h-5 w-5 text-gray-600" />
                  )}
                </div>

                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className={`font-semibold ${step.completed ? 'text-green-900' : 'text-gray-900'}`}>
                      {step.label}
                    </h3>
                    {step.required && !step.completed && (
                      <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-medium">
                        Required
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600">{step.description}</p>
                </div>

                {step.completed ? (
                  <CheckCircle className="h-6 w-6 text-green-600" />
                ) : (
                  <XCircle className="h-6 w-6 text-gray-300" />
                )}
              </div>
            );
          })}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          {isProfileComplete ? (
            <>
              <button
                onClick={() => router.push('/doctor/profile-setup')}
                className="flex-1 bg-white hover:bg-gray-50 text-gray-900 font-semibold py-4 px-6 rounded-xl transition-all flex items-center justify-center border-2 border-gray-200"
              >
                Review Profile
                <ChevronRight className="h-5 w-5 ml-2" />
              </button>
              <button
                onClick={() => {/* TODO: Activate profile API call */}}
                className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-bold py-4 px-6 rounded-xl transition-all flex items-center justify-center shadow-lg hover:shadow-xl"
              >
                <CheckCircle className="h-5 w-5 mr-2" />
                Activate & Start Accepting Patients
              </button>
            </>
          ) : (
            <button
              onClick={() => router.push('/doctor/profile-setup')}
              className="w-full bg-gradient-to-r from-primary-600 to-blue-600 hover:from-primary-700 hover:to-blue-700 text-white font-bold py-4 px-6 rounded-xl transition-all flex items-center justify-center shadow-lg hover:shadow-xl"
            >
              {completedSteps === 0 ? 'Get Started' : 'Continue Setup'}
              <ChevronRight className="h-5 w-5 ml-2" />
            </button>
          )}
        </div>

        {!isProfileComplete && (
          <p className="mt-4 text-center text-sm text-gray-600">
            💡 Complete all required steps to appear in patient searches and start booking appointments
          </p>
        )}
      </div>
    </div>
  );
};

export default ProfileCompletionWidget;
