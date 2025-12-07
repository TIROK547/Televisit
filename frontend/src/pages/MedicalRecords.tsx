'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import {
  FileText, Calendar, User, Pill, Stethoscope,
  AlertCircle, Clock, ChevronRight, Download,
  Search, Filter, X, Heart, Activity,
  ClipboardList, CheckCircle, Phone, Mail
} from 'lucide-react';
import api from '../services/api';
import Header from '../components/Header';
import Footer from '../components/Footer';

interface MedicalRecord {
  id: string;
  doctor_name: string;
  patient_name: string;
  start_datetime: string;
  local_start_datetime: string;
  appointment_type: string;
  chief_complaint: string;
  symptoms: string[] | string;
  diagnosis: string;
  prescription: string;
  doctor_notes: string;
  follow_up_required: boolean;
  follow_up_date: string | null;
  completed_at: string;
  doctor?: {
    avatar?: string;
    email?: string;
  };
  patient?: {
    avatar?: string;
    email?: string;
    phone?: string;
  };
}

interface Patient {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  total_appointments: number;
  last_visit: string;
  conditions: string[];
}

const MedicalRecords: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const router = useRouter();
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<MedicalRecord | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  // Helper function to format symptoms for display
  const formatSymptoms = (symptoms: string[] | string | null | undefined): string => {
    if (!symptoms) return 'N/A';
    if (Array.isArray(symptoms)) {
      return symptoms.length > 0 ? symptoms.join(', ') : 'N/A';
    }
    return symptoms || 'N/A';
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      if (user?.is_patient) {
        await fetchPatientRecords();
      } else if (user?.is_doctor) {
        await fetchDoctorPatients();
      }
    } catch (err: any) {
      console.error('Error fetching medical records:', err);
      setError('Failed to load medical records');
    } finally {
      setLoading(false);
    }
  };

  const fetchPatientRecords = async () => {
    try {
      // Fetch completed appointments with medical details
      const response = await api.get('/appointments/my/', {
        params: {
          status: 'completed',
          ordering: '-completed_at'
        }
      });
      const data = response.data.results || response.data;
      setRecords(Array.isArray(data) ? data : []);
    } catch (error: any) {
      console.error('Error fetching patient records:', error);
      throw error;
    }
  };

  const fetchDoctorPatients = async () => {
    try {
      // Fetch all completed appointments as doctor
      const response = await api.get('/appointments/my/', {
        params: {
          status: 'completed',
          ordering: '-completed_at'
        }
      });
      const appointmentsData = response.data.results || response.data;
      const appointments = Array.isArray(appointmentsData) ? appointmentsData : [];

      setRecords(appointments);

      // Extract unique patients
      const uniquePatients = new Map<string, Patient>();

      appointments.forEach((appointment: MedicalRecord) => {
        const patientId = appointment.patient?.email || appointment.patient_name;
        if (!uniquePatients.has(patientId)) {
          uniquePatients.set(patientId, {
            id: patientId,
            name: appointment.patient_name,
            email: appointment.patient?.email || '',
            phone: appointment.patient?.phone || '',
            avatar: appointment.patient?.avatar,
            total_appointments: 1,
            last_visit: appointment.completed_at || appointment.start_datetime,
            conditions: appointment.diagnosis ? [appointment.diagnosis.substring(0, 50)] : []
          });
        } else {
          const patient = uniquePatients.get(patientId)!;
          patient.total_appointments++;
          if (appointment.completed_at > patient.last_visit) {
            patient.last_visit = appointment.completed_at;
          }
        }
      });

      setPatients(Array.from(uniquePatients.values()));
    } catch (error: any) {
      console.error('Error fetching doctor patients:', error);
      throw error;
    }
  };

  const handleRecordClick = (record: MedicalRecord) => {
    setSelectedRecord(record);
    setShowDetailModal(true);
  };

  const handleDownloadRecord = (record: MedicalRecord) => {
    // Create a simple text file with the medical record
    const content = `
MEDICAL RECORD
==============

Date: ${new Date(record.completed_at || record.start_datetime).toLocaleDateString()}
Patient: ${record.patient_name}
Doctor: ${record.doctor_name}

CHIEF COMPLAINT:
${record.chief_complaint || 'N/A'}

SYMPTOMS:
${formatSymptoms(record.symptoms)}

DIAGNOSIS:
${record.diagnosis || 'N/A'}

PRESCRIPTION:
${record.prescription || 'N/A'}

FOLLOW-UP REQUIRED: ${record.follow_up_required ? 'Yes' : 'No'}
${record.follow_up_date ? `Follow-up Date: ${new Date(record.follow_up_date).toLocaleDateString()}` : ''}
    `.trim();

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `medical-record-${record.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return {
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      time: date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    };
  };

  const filteredRecords = records.filter(record =>
    record.patient_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    record.doctor_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    record.diagnosis?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    record.chief_complaint?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredPatients = patients.filter(patient =>
    patient.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading medical records...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 flex flex-col">
      <Header />

      <div className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-50 border-l-4 border-red-400 p-4 rounded-r-lg shadow-sm">
            <div className="flex items-center">
              <AlertCircle className="h-5 w-5 text-red-600 mr-3" />
              <p className="text-sm text-red-700">{error}</p>
              <button
                onClick={() => setError('')}
                className="ml-auto text-red-600 hover:text-red-800 font-bold"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 mb-2 flex items-center">
                <FileText className="h-10 w-10 mr-3 text-primary-600" />
                Medical Records
              </h1>
              <p className="text-lg text-gray-600">
                {user?.is_patient
                  ? 'View your medical history and treatment records'
                  : 'Manage your patients and their medical records'}
              </p>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder={user?.is_patient ? "Search records by doctor, diagnosis..." : "Search patients by name, email..."}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="block w-full pl-12 pr-4 py-3.5 border-2 border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all bg-white"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        {user?.is_patient ? (
          /* Patient View - Medical Records List */
          <div>
            {filteredRecords.length === 0 ? (
              <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 p-12 text-center">
                <div className="inline-flex p-6 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full mb-6">
                  <FileText className="h-16 w-16 text-gray-400" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">
                  No medical records found
                </h3>
                <p className="text-gray-600 mb-6 max-w-md mx-auto">
                  You don't have any completed appointments with medical records yet.
                </p>
                <button
                  onClick={() => router.push('/doctors')}
                  className="btn-primary inline-flex items-center"
                >
                  <Search className="h-5 w-5 mr-2" />
                  Find Doctors
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredRecords.map((record) => {
                  const { date, time } = formatDate(record.completed_at || record.start_datetime);
                  return (
                    <div
                      key={record.id}
                      className="group bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all cursor-pointer border border-gray-100 overflow-hidden"
                      onClick={() => handleRecordClick(record)}
                    >
                      <div className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-start space-x-4 flex-1">
                            {/* Date Badge */}
                            <div className="bg-gradient-to-br from-primary-100 to-blue-100 p-4 rounded-xl">
                              <Calendar className="h-6 w-6 text-primary-600" />
                            </div>

                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                <h3 className="font-bold text-gray-900 text-lg">
                                  {record.doctor_name}
                                </h3>
                                {record.follow_up_required && (
                                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-800">
                                    Follow-up Required
                                  </span>
                                )}
                              </div>

                              <p className="text-sm text-gray-600 mb-3">
                                {date} at {time}
                              </p>

                              <div className="space-y-2">
                                <div className="flex items-start gap-2">
                                  <ClipboardList className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                                  <div className="flex-1">
                                    <span className="text-xs font-semibold text-gray-500">CHIEF COMPLAINT:</span>
                                    <p className="text-sm text-gray-700">{record.chief_complaint || 'N/A'}</p>
                                  </div>
                                </div>

                                {record.diagnosis && (
                                  <div className="flex items-start gap-2">
                                    <Stethoscope className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                                    <div className="flex-1">
                                      <span className="text-xs font-semibold text-gray-500">DIAGNOSIS:</span>
                                      <p className="text-sm text-gray-700 line-clamp-2">{record.diagnosis}</p>
                                    </div>
                                  </div>
                                )}

                                {record.prescription && (
                                  <div className="flex items-start gap-2">
                                    <Pill className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                                    <div className="flex-1">
                                      <span className="text-xs font-semibold text-gray-500">PRESCRIPTION:</span>
                                      <p className="text-sm text-gray-700 line-clamp-2">{record.prescription}</p>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex gap-3 pt-4 border-t border-gray-100">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDownloadRecord(record);
                            }}
                            className="flex-1 bg-gray-50 hover:bg-gray-100 text-gray-700 font-medium py-2.5 px-4 rounded-lg transition-all flex items-center justify-center border border-gray-200"
                          >
                            <Download className="h-4 w-4 mr-2" />
                            Download
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRecordClick(record);
                            }}
                            className="flex-1 bg-gradient-to-r from-primary-600 to-blue-600 hover:from-primary-700 hover:to-blue-700 text-white font-medium py-2.5 px-4 rounded-lg transition-all flex items-center justify-center"
                          >
                            View Details
                            <ChevronRight className="h-4 w-4 ml-1" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Doctor View - Patients List */
          <div>
            {filteredPatients.length === 0 ? (
              <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 p-12 text-center">
                <div className="inline-flex p-6 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full mb-6">
                  <User className="h-16 w-16 text-gray-400" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">
                  No patients found
                </h3>
                <p className="text-gray-600 mb-6 max-w-md mx-auto">
                  You haven't had any completed appointments with patients yet.
                </p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredPatients.map((patient) => (
                  <div
                    key={patient.id}
                    className="group bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all cursor-pointer border border-gray-100 p-6"
                    onClick={() => {
                      // Filter records for this patient
                      const patientRecords = records.filter(r => r.patient_name === patient.name);
                      if (patientRecords.length > 0) {
                        handleRecordClick(patientRecords[0]);
                      }
                    }}
                  >
                    <div className="flex items-center gap-4 mb-4">
                      <img
                        src={patient.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(patient.name)}&size=60&background=3b82f6&color=fff&bold=true`}
                        alt={patient.name}
                        className="h-14 w-14 rounded-full ring-4 ring-primary-100"
                      />
                      <div className="flex-1">
                        <h3 className="font-bold text-gray-900 text-lg group-hover:text-primary-600 transition">
                          {patient.name}
                        </h3>
                        <p className="text-sm text-gray-500">Patient</p>
                      </div>
                    </div>

                    <div className="space-y-2 mb-4">
                      {patient.email && (
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Mail className="h-4 w-4 text-gray-400" />
                          <span className="truncate">{patient.email}</span>
                        </div>
                      )}
                      {patient.phone && (
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Phone className="h-4 w-4 text-gray-400" />
                          <span>{patient.phone}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                      <div className="text-center flex-1">
                        <div className="text-2xl font-bold text-primary-600">{patient.total_appointments}</div>
                        <div className="text-xs text-gray-500">Visits</div>
                      </div>
                      <div className="h-8 w-px bg-gray-200"></div>
                      <div className="text-center flex-1">
                        <div className="text-sm font-semibold text-gray-700">
                          {formatDate(patient.last_visit).date}
                        </div>
                        <div className="text-xs text-gray-500">Last Visit</div>
                      </div>
                    </div>

                    <button className="w-full mt-4 bg-gradient-to-r from-primary-600 to-blue-600 hover:from-primary-700 hover:to-blue-700 text-white font-medium py-2.5 px-4 rounded-lg transition-all flex items-center justify-center">
                      View Records
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {showDetailModal && selectedRecord && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-gradient-to-r from-primary-600 to-blue-600 px-6 py-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white">Medical Record Details</h2>
              <button
                onClick={() => setShowDetailModal(false)}
                className="text-white hover:text-gray-200 transition"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Header Info */}
              <div className="flex items-center gap-4 pb-6 border-b border-gray-200">
                <div className="bg-gradient-to-br from-primary-100 to-blue-100 p-4 rounded-xl">
                  <Calendar className="h-8 w-8 text-primary-600" />
                </div>
                <div>
                  <h3 className="font-bold text-xl text-gray-900">
                    {user?.is_patient ? selectedRecord.doctor_name : selectedRecord.patient_name}
                  </h3>
                  <p className="text-gray-600">
                    {formatDate(selectedRecord.completed_at || selectedRecord.start_datetime).date} at {formatDate(selectedRecord.completed_at || selectedRecord.start_datetime).time}
                  </p>
                </div>
              </div>

              {/* Medical Details */}
              <div className="space-y-4">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <ClipboardList className="h-5 w-5 text-primary-600" />
                    <h4 className="font-semibold text-gray-900">Chief Complaint</h4>
                  </div>
                  <p className="text-gray-700 bg-gray-50 p-4 rounded-xl">
                    {selectedRecord.chief_complaint || 'N/A'}
                  </p>
                </div>

                {selectedRecord.symptoms && formatSymptoms(selectedRecord.symptoms) !== 'N/A' && (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Activity className="h-5 w-5 text-primary-600" />
                      <h4 className="font-semibold text-gray-900">Symptoms</h4>
                    </div>
                    <p className="text-gray-700 bg-gray-50 p-4 rounded-xl">
                      {formatSymptoms(selectedRecord.symptoms)}
                    </p>
                  </div>
                )}

                {selectedRecord.diagnosis && (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Stethoscope className="h-5 w-5 text-primary-600" />
                      <h4 className="font-semibold text-gray-900">Diagnosis</h4>
                    </div>
                    <p className="text-gray-700 bg-gray-50 p-4 rounded-xl whitespace-pre-wrap">
                      {selectedRecord.diagnosis}
                    </p>
                  </div>
                )}

                {selectedRecord.prescription && (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Pill className="h-5 w-5 text-primary-600" />
                      <h4 className="font-semibold text-gray-900">Prescription</h4>
                    </div>
                    <p className="text-gray-700 bg-gray-50 p-4 rounded-xl whitespace-pre-wrap">
                      {selectedRecord.prescription}
                    </p>
                  </div>
                )}

                {selectedRecord.follow_up_required && (
                  <div className="bg-yellow-50 border-2 border-yellow-200 p-4 rounded-xl">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
                      <div>
                        <h4 className="font-semibold text-yellow-900 mb-1">Follow-up Required</h4>
                        {selectedRecord.follow_up_date && (
                          <p className="text-yellow-800 text-sm">
                            Scheduled for: {new Date(selectedRecord.follow_up_date).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-6 border-t border-gray-200">
                <button
                  onClick={() => handleDownloadRecord(selectedRecord)}
                  className="flex-1 bg-gray-50 hover:bg-gray-100 text-gray-700 font-medium py-3 px-4 rounded-xl transition-all flex items-center justify-center border border-gray-200"
                >
                  <Download className="h-5 w-5 mr-2" />
                  Download Record
                </button>
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="flex-1 bg-gradient-to-r from-primary-600 to-blue-600 hover:from-primary-700 hover:to-blue-700 text-white font-medium py-3 px-4 rounded-xl transition-all"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default MedicalRecords;
