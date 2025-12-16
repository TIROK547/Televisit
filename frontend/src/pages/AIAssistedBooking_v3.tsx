// This file will be renamed to AIAssistedBooking.tsx - backup the old one first

'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Brain, AlertTriangle, TrendingUp, Stethoscope, ArrowRight,
  Loader, CheckCircle, XCircle, Info, AlertCircle, Sparkles, X, Search,
  HelpCircle, Shield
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

// NEW: Safe triage response types
interface ConditionAssessment {
  condition: string;
  likelihood: 'very_low' | 'low' | 'moderate' | 'high' | 'very_high';
  likelihood_label: string;
  reasoning: string;
  field_slug: string;
  field_name: string;
  severity: 'self_care' | 'monitor' | 'urgent';
  requires_emergency_symptoms: boolean;
  missing_criteria?: string;
  category?: Category;
}

interface TriageResponse {
  has_emergency_red_flags: boolean;
  emergency_red_flags: string[];
  needs_more_info: boolean;
  followup_questions: string[];
  possible_conditions: ConditionAssessment[];
  severity_level: 'self_care' | 'monitor' | 'urgent';
  recommendation: string;
  symptoms_analyzed: string[];
  confidence_note: string;
}

type Step = 'input' | 'analyzing' | 'followup' | 'results';

const AIAssistedBooking: React.FC = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const [step, setStep] = useState<Step>('input');
  const [symptomQuery, setSymptomQuery] = useState('');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [symptomSuggestions, setSymptomSuggestions] = useState<string[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [analysis, setAnalysis] = useState<TriageResponse | null>(null);
  const [error, setError] = useState('');
  const [followupAnswers, setFollowupAnswers] = useState<Record<string, string>>({});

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

  const handleAddSymptom = (symptom: string) => {
    if (!selectedSymptoms.includes(symptom)) {
      setSelectedSymptoms([...selectedSymptoms, symptom]);
    }
    setSymptomQuery('');
    setSymptomSuggestions([]);
  };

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
      // NEW: Call the safe triage endpoint
      const response = await api.post('/appointments/ai-triage/', {
        symptoms: selectedSymptoms
      });

      const triageResult: TriageResponse = response.data;
      setAnalysis(triageResult);

      // Check if follow-up questions needed
      if (triageResult.needs_more_info && triageResult.followup_questions.length > 0) {
        setStep('followup');
      } else {
        setStep('results');
      }
    } catch (err: any) {
      console.error('AI triage error:', err);
      setError(err.response?.data?.error || 'Failed to analyze symptoms. Please try again.');
      setStep('input');
    }
  };

  const handleFollowupSubmit = async () => {
    // Add symptoms from followup answers
    const additionalSymptoms: string[] = [];

    // Parse answers for additional symptoms
    Object.entries(followupAnswers).forEach(([question, answer]) => {
      const answerLower = answer.toLowerCase();

      // Map yes/no answers to symptoms
      if (answerLower.includes('yes') || answerLower.includes('severe')) {
        if (question.includes('neck stiffness') || question.includes('stiff neck')) {
          additionalSymptoms.push('stiff neck');
        }
        if (question.includes('headache')) {
          additionalSymptoms.push('severe headache');
        }
        if (question.includes('confusion')) {
          additionalSymptoms.push('confusion');
        }
        if (question.includes('light') || question.includes('photophobia')) {
          additionalSymptoms.push('light sensitivity');
        }
        if (question.includes('chest pain')) {
          additionalSymptoms.push('severe chest pain');
        }
        if (question.includes('shortness of breath') || question.includes('breathing')) {
          additionalSymptoms.push('shortness of breath');
        }
        if (question.includes('rash')) {
          additionalSymptoms.push('rash');
        }
      }
    });

    // Re-analyze with additional symptoms
    const updatedSymptoms = [...new Set([...selectedSymptoms, ...additionalSymptoms])];
    setSelectedSymptoms(updatedSymptoms);

    setStep('analyzing');
    try {
      const response = await api.post('/appointments/ai-triage/', {
        symptoms: updatedSymptoms,
        context: followupAnswers
      });

      setAnalysis(response.data);
      setStep('results');
    } catch (err: any) {
      console.error('Triage error:', err);
      setError(err.response?.data?.error || 'Failed to process follow-up. Please try again.');
      setStep('followup');
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'urgent':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'monitor':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'self_care':
      default:
        return 'bg-green-100 text-green-800 border-green-300';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'urgent':
        return '🔴';
      case 'monitor':
        return '🟡';
      case 'self_care':
      default:
        return '🟢';
    }
  };

  const getLikelihoodColor = (likelihood: string) => {
    switch (likelihood) {
      case 'very_high':
      case 'high':
        return 'bg-red-100 text-red-800';
      case 'moderate':
        return 'bg-yellow-100 text-yellow-800';
      case 'low':
      case 'very_low':
      default:
        return 'bg-gray-100 text-gray-800';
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
              Safe AI Health Assistant
            </h1>
            <p className="text-gray-600">
              Get medically-safe guidance with our improved triage system
            </p>
            <div className="inline-flex items-center gap-2 mt-2 px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-semibold">
              <Shield className="h-4 w-4" />
              Medical Safety v3.0
            </div>
          </div>

          {/* Info Alert */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
            <div className="flex gap-3">
              <Info className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-900">
                <p className="font-semibold mb-1">How our safe AI works:</p>
                <ul className="list-disc list-inside space-y-1 text-blue-800">
                  <li>Select your symptoms from our validated database</li>
                  <li>Answer follow-up questions for accurate assessment</li>
                  <li>Emergency screening protects against misdiagnosis</li>
                  <li>Get evidence-based likelihood (not misleading %)</li>
                  <li>Clinical reasoning explains every recommendation</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Symptoms Search */}
          <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              Search and select your symptoms *
            </label>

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

            <div className="flex justify-between items-center mt-3">
              <span className={`text-sm ${selectedSymptoms.length >= 1 ? 'text-green-600' : 'text-gray-500'}`}>
                {selectedSymptoms.length === 0
                  ? 'Select at least 1 symptom'
                  : `${selectedSymptoms.length} symptom${selectedSymptoms.length > 1 ? 's' : ''} selected`
                }
              </span>
            </div>
          </div>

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
                  If experiencing chest pain, difficulty breathing, severe bleeding,
                  or other life-threatening symptoms, call emergency services (911) immediately.
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={handleAnalyze}
            disabled={selectedSymptoms.length === 0}
            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-4 px-6 rounded-xl font-semibold hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
          >
            <Sparkles className="h-5 w-5" />
            Analyze with Safe AI Triage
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
            Running medical triage...
          </h2>
          <p className="text-gray-600">
            Applying safety gates and emergency screening
          </p>
        </div>
      </div>
    );
  }

  // NEW: Follow-up Questions Step
  if (step === 'followup' && analysis) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-8 px-4">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-600 rounded-2xl mb-4">
              <HelpCircle className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              We need more information
            </h1>
            <p className="text-gray-600">
              Please answer these questions for a more accurate assessment
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
            <p className="text-gray-700 mb-6">
              {analysis.recommendation}
            </p>

            <div className="space-y-4">
              {analysis.followup_questions.map((question, index) => (
                <div key={index} className="border border-gray-200 rounded-xl p-4">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    {index + 1}. {question}
                  </label>
                  <input
                    type="text"
                    placeholder="Your answer..."
                    value={followupAnswers[question] || ''}
                    onChange={(e) => setFollowupAnswers({
                      ...followupAnswers,
                      [question]: e.target.value
                    })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>
              ))}
            </div>

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setStep('input')}
                className="flex-1 bg-gray-200 text-gray-700 py-3 px-6 rounded-xl font-semibold hover:bg-gray-300 transition-all"
              >
                Go Back
              </button>
              <button
                onClick={handleFollowupSubmit}
                className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white py-3 px-6 rounded-xl font-semibold hover:from-purple-700 hover:to-pink-700 transition-all"
              >
                Continue with Assessment
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Results Step - continues in next message due to length
  // (truncated for now, will add in next response)

  return null;
};

export default AIAssistedBooking;
