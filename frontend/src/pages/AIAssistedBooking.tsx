'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Brain, AlertTriangle, TrendingUp, Stethoscope, ArrowRight,
  Loader, CheckCircle, XCircle, Info, AlertCircle, Sparkles, X, Search
} from 'lucide-react';
import api from '../services/api';
import { useTranslation } from 'react-i18next';

interface Category {
  id: string;
  name: string;
  name_fa: string;
  slug: string;
  icon: string;
  doctors_count: number;
}

interface DiseasePrediction {
  disease: string;
  confidence: number;
  field_slug: string;
  field_name: string;
  field_confidence: number;
  is_critical: boolean;
  category: Category | null;
}

interface AIAnalysisResponse {
  top_predictions: DiseasePrediction[];
  symptoms_analyzed: string[];
  emergency_assessment: {
    is_emergency: boolean;
    confidence: number;
    urgency_score: number;
    message: string;
  };
  recommendations: {
    should_use_emergency_booking: boolean;
    show_warning: boolean;
    allow_regular_booking: boolean;
  };
}

const AIAssistedBooking: React.FC = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const [step, setStep] = useState<'input' | 'analyzing' | 'results'>('input');
  const [symptomQuery, setSymptomQuery] = useState('');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [symptomSuggestions, setSymptomSuggestions] = useState<string[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [analysis, setAnalysis] = useState<AIAnalysisResponse | null>(null);
  const [error, setError] = useState('');
  const [showEmergencyWarning, setShowEmergencyWarning] = useState(false);

  // Search for symptoms with debounce
  const handleSymptomSearch = async (query: string) => {
    setSymptomQuery(query);

    if (query.trim().length < 2) {
      setSymptomSuggestions([]);
      return;
    }

    setLoadingSuggestions(true);
    try {
      const response = await api.post('/appointments/symptoms/search/', {
        query: query.trim(),
        limit: 5
      });
      setSymptomSuggestions(response.data.symptoms || []);
    } catch (err) {
      console.error('Symptom search error:', err);
      setSymptomSuggestions([]);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  // Add selected symptom
  const handleAddSymptom = (symptom: string) => {
    if (!selectedSymptoms.includes(symptom)) {
      setSelectedSymptoms([...selectedSymptoms, symptom]);
    }
    setSymptomQuery('');
    setSymptomSuggestions([]);
  };

  // Remove selected symptom
  const handleRemoveSymptom = (symptom: string) => {
    setSelectedSymptoms(selectedSymptoms.filter(s => s !== symptom));
  };

  const handleAnalyze = async () => {
    if (selectedSymptoms.length === 0) {
      setError('Please select at least one symptom');
      return;
    }

    setError('');
    setStep('analyzing');

    try {
      const response = await api.post('/appointments/ai-predict/', {
        symptoms: selectedSymptoms
      });

      setAnalysis(response.data);
      setStep('results');

      // Show emergency warning if detected
      if (response.data.emergency_assessment.is_emergency) {
        setShowEmergencyWarning(true);
      }
    } catch (err: any) {
      console.error('AI analysis error:', err);
      setError(err.response?.data?.error || 'Failed to analyze symptoms. Please try again.');
      setStep('input');
    }
  };

  const handleViewDoctors = (categorySlug: string) => {
    router.push(`/doctors?category=${categorySlug}`);
  };

  const handleEmergencyBooking = () => {
    router.push('/emergency');
  };

  const handleRegularBooking = () => {
    if (analysis?.primary_recommendation.category) {
      handleViewDoctors(analysis.primary_recommendation.category.slug);
    }
  };

  // Input Step
  if (step === 'input') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-8 px-4">
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl mb-4">
              <Brain className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              AI Health Assistant
            </h1>
            <p className="text-gray-600">
              Describe your symptoms and let our AI recommend the right specialist
            </p>
          </div>

          {/* Info Alert */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
            <div className="flex gap-3">
              <Info className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-900">
                <p className="font-semibold mb-1">How it works:</p>
                <ul className="list-disc list-inside space-y-1 text-blue-800">
                  <li>Search and select your symptoms from our database</li>
                  <li>Our AI predicts the most likely diseases</li>
                  <li>Get recommended medical specialties</li>
                  <li>Book an appointment with the right specialist</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Symptoms Search */}
          <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              Search and select your symptoms *
            </label>

            {/* Search Input */}
            <div className="relative">
              <div className="relative">
                <Search className="absolute left-4 top-3.5 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  value={symptomQuery}
                  onChange={(e) => handleSymptomSearch(e.target.value)}
                  placeholder="Type to search symptoms (e.g., headache, fever, cough...)"
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                {loadingSuggestions && (
                  <Loader className="absolute right-4 top-3.5 h-5 w-5 text-gray-400 animate-spin" />
                )}
              </div>

              {/* Suggestions Dropdown */}
              {symptomSuggestions.length > 0 && (
                <div className="absolute z-10 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">
                  {symptomSuggestions.map((symptom, index) => (
                    <button
                      key={index}
                      onClick={() => handleAddSymptom(symptom)}
                      disabled={selectedSymptoms.includes(symptom)}
                      className={`w-full text-left px-4 py-3 hover:bg-blue-50 transition-colors border-b border-gray-100 last:border-b-0 ${
                        selectedSymptoms.includes(symptom)
                          ? 'bg-gray-50 text-gray-400 cursor-not-allowed'
                          : 'text-gray-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span>{symptom}</span>
                        {selectedSymptoms.includes(symptom) && (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Selected Symptoms Chips */}
            {selectedSymptoms.length > 0 && (
              <div className="mt-4">
                <p className="text-sm font-semibold text-gray-700 mb-2">
                  Selected symptoms ({selectedSymptoms.length}):
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedSymptoms.map((symptom, index) => (
                    <div
                      key={index}
                      className="inline-flex items-center gap-2 bg-blue-100 text-blue-800 px-3 py-1.5 rounded-lg text-sm font-medium"
                    >
                      <span>{symptom}</span>
                      <button
                        onClick={() => handleRemoveSymptom(symptom)}
                        className="hover:bg-blue-200 rounded-full p-0.5 transition-colors"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Helper Text */}
            <div className="flex justify-between items-center mt-3">
              <span className={`text-sm ${selectedSymptoms.length >= 1 ? 'text-green-600' : 'text-gray-500'}`}>
                {selectedSymptoms.length === 0
                  ? 'Select at least 1 symptom'
                  : `${selectedSymptoms.length} symptom${selectedSymptoms.length > 1 ? 's' : ''} selected`
                }
              </span>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
              <div className="flex gap-3">
                <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0" />
                <p className="text-sm text-red-800">{error}</p>
              </div>
            </div>
          )}

          {/* Emergency Disclaimer */}
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
            <div className="flex gap-3">
              <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-red-900">
                <p className="font-semibold mb-1">⚠️ Life-threatening emergencies:</p>
                <p className="text-red-800">
                  If you're experiencing chest pain, difficulty breathing, severe bleeding,
                  or other life-threatening symptoms, call emergency services (911) immediately.
                </p>
              </div>
            </div>
          </div>

          {/* Analyze Button */}
          <button
            onClick={handleAnalyze}
            disabled={selectedSymptoms.length === 0}
            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-4 px-6 rounded-xl font-semibold hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
          >
            <Sparkles className="h-5 w-5" />
            Analyze Symptoms with AI
          </button>
        </div>
      </div>
    );
  }

  // Analyzing Step
  if (step === 'analyzing') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center px-4">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full mb-6 animate-pulse">
            <Loader className="h-10 w-10 text-white animate-spin" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Analyzing your symptoms...
          </h2>
          <p className="text-gray-600">
            Our AI is processing your information
          </p>
        </div>
      </div>
    );
  }

  // Results Step
  if (step === 'results' && analysis) {
    const { top_predictions, emergency_assessment } = analysis;
    const hasCriticalDisease = top_predictions.some(p => p.is_critical);

    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-8 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Emergency Warning Modal */}
          {showEmergencyWarning && emergency_assessment.is_emergency && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-2xl p-6 max-w-md w-full">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                    <AlertTriangle className="h-6 w-6 text-red-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">Urgent Attention Needed</h3>
                    <p className="text-sm text-gray-600">Emergency symptoms detected</p>
                  </div>
                </div>

                <p className="text-gray-700 mb-6">
                  {emergency_assessment.message} We recommend using our emergency booking system
                  to get the earliest available appointments.
                </p>

                <div className="flex gap-3">
                  <button
                    onClick={handleEmergencyBooking}
                    className="flex-1 bg-red-600 text-white py-3 px-4 rounded-xl font-semibold hover:bg-red-700 transition-all"
                  >
                    Emergency Booking
                  </button>
                  <button
                    onClick={() => setShowEmergencyWarning(false)}
                    className="flex-1 bg-gray-200 text-gray-700 py-3 px-4 rounded-xl font-semibold hover:bg-gray-300 transition-all"
                  >
                    Continue Anyway
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Header */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl mb-4">
              <CheckCircle className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Analysis Complete
            </h1>
            <p className="text-gray-600">
              Based on your symptoms, here are the top 3 predicted conditions
            </p>
          </div>

          {/* Emergency Alert (if applicable) */}
          {emergency_assessment.is_emergency && (
            <div className="bg-red-50 border-2 border-red-300 rounded-xl p-6 mb-6">
              <div className="flex items-start gap-4">
                <AlertTriangle className="h-6 w-6 text-red-600 flex-shrink-0 mt-1" />
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-red-900 mb-2">
                    Urgent Attention Recommended
                  </h3>
                  <p className="text-red-800 mb-4">{emergency_assessment.message}</p>
                  <button
                    onClick={handleEmergencyBooking}
                    className="bg-red-600 text-white py-2 px-6 rounded-lg font-semibold hover:bg-red-700 transition-all"
                  >
                    Use Emergency Booking
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Top 3 Disease Predictions */}
          <div className="space-y-4 mb-6">
            <h2 className="text-xl font-bold text-gray-900">
              Predicted Conditions & Recommended Specialties
            </h2>
            {top_predictions.map((prediction, index) => {
              const confidence = prediction.confidence * 100;
              const isHighConfidence = confidence >= 70;

              return (
                <div key={index} className="bg-white rounded-2xl shadow-xl p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg ${
                        index === 0 ? 'bg-blue-100 text-blue-800' :
                        index === 1 ? 'bg-purple-100 text-purple-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        #{index + 1}
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-gray-900">
                          {prediction.disease}
                        </h3>
                        <p className="text-gray-600 text-sm">
                          Confidence: {confidence.toFixed(1)}%
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <div className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        isHighConfidence
                          ? 'bg-green-100 text-green-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {isHighConfidence ? 'High Confidence' : 'Moderate'}
                      </div>
                      {prediction.is_critical && (
                        <div className="px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800">
                          ⚠️ Critical
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Recommended Specialty */}
                  <div className="border-t border-gray-200 pt-4">
                    <p className="text-sm font-semibold text-gray-700 mb-2">
                      Recommended Specialty:
                    </p>
                    {prediction.category ? (
                      <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-4">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-xl">
                            {prediction.category.icon || '🏥'}
                          </div>
                          <div className="flex-1">
                            <h4 className="font-bold text-gray-900">
                              {prediction.category.name}
                            </h4>
                            <p className="text-gray-600 text-sm">
                              {prediction.category.name_fa}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-sm text-gray-600 mb-3">
                          <span>{prediction.category.doctors_count} doctors available</span>
                          <span>Match: {prediction.field_confidence}%</span>
                        </div>
                        <button
                          onClick={() => handleViewDoctors(prediction.category!.slug)}
                          className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-2 px-4 rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 transition-all flex items-center justify-center gap-2"
                        >
                          <Stethoscope className="h-4 w-4" />
                          View {prediction.field_name} Doctors
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                        <p className="text-gray-600 font-semibold">
                          {prediction.field_name}
                        </p>
                        <p className="text-gray-500 text-sm mt-1">
                          No doctors found in this specialty yet.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Analyzed Symptoms */}
          <div className="bg-gray-50 rounded-xl p-6 mb-6">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">
              Analyzed Symptoms ({analysis.symptoms_analyzed.length}):
            </h3>
            <div className="flex flex-wrap gap-2">
              {analysis.symptoms_analyzed.map((symptom, index) => (
                <div
                  key={index}
                  className="inline-flex items-center bg-blue-100 text-blue-800 px-3 py-1.5 rounded-lg text-sm font-medium"
                >
                  {symptom}
                </div>
              ))}
            </div>
          </div>

          {/* Disclaimer */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6">
            <div className="flex gap-3">
              <Info className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-yellow-900">
                <p className="font-semibold mb-1">Medical Disclaimer:</p>
                <p className="text-yellow-800">
                  These predictions are AI-generated and should not replace professional medical diagnosis.
                  Please consult with a qualified healthcare provider for proper evaluation.
                </p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-6 flex gap-3">
            <button
              onClick={() => {
                setStep('input');
                setSymptomQuery('');
                setSelectedSymptoms([]);
                setSymptomSuggestions([]);
                setAnalysis(null);
                setError('');
                setShowEmergencyWarning(false);
              }}
              className="flex-1 bg-gray-200 text-gray-700 py-3 px-6 rounded-xl font-semibold hover:bg-gray-300 transition-all"
            >
              Start Over
            </button>
            <button
              onClick={() => router.push('/doctors')}
              className="flex-1 bg-gray-800 text-white py-3 px-6 rounded-xl font-semibold hover:bg-gray-900 transition-all"
            >
              Browse All Doctors
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default AIAssistedBooking;
