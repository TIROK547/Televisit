'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import {
  Clock, Video, MapPin, CheckCircle, XCircle, AlertTriangle, User
} from 'lucide-react';

interface AppointmentCardProps {
  appointment: {
    id: string;
    doctor_name?: string;
    patient_name?: string;
    start_datetime: string;
    local_start_datetime: string;
    appointment_type: string;
    status: string;
    urgency: string;
    chief_complaint: string;
    can_cancel: boolean;
    price_display?: number;
    duration_minutes?: number;
  };
  isDoctor?: boolean;
  onCancel?: (id: string) => void;
  onConfirm?: (id: string) => void;
}

const AppointmentCard: React.FC<AppointmentCardProps> = ({
  appointment,
  isDoctor,
  onCancel,
  onConfirm,
}) => {
  const router = useRouter();
  const [formattedDate, setFormattedDate] = React.useState({ date: '', time: '', dayOfWeek: '' });

  React.useEffect(() => {
    const date = new Date(appointment.local_start_datetime);
    setFormattedDate({
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      time: date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      dayOfWeek: date.toLocaleDateString('en-US', { weekday: 'short' }),
    });
  }, [appointment.local_start_datetime]);

  const { date, time, dayOfWeek } = formattedDate;

  const statusColors: Record<string, string> = {
    pending: 'bg-yellow-50 text-yellow-700 border-yellow-200',
    confirmed: 'bg-green-50 text-green-700 border-green-200',
    completed: 'bg-gray-50 text-gray-700 border-gray-200',
    cancelled_by_patient: 'bg-red-50 text-red-700 border-red-200',
    cancelled_by_doctor: 'bg-red-50 text-red-700 border-red-200',
    in_progress: 'bg-blue-50 text-blue-700 border-blue-200',
  };

  return (
    <div
      onClick={() => router.push(`/appointments/${appointment.id}`)}
      className="bg-white rounded-xl p-5 border border-gray-100 hover:border-blue-200 hover:shadow-md transition-all cursor-pointer group"
    >
      <div className="flex gap-4">
        {/* Date Badge */}
        <div className="flex-shrink-0">
          <div className="w-16 h-16 bg-primary-50 rounded-xl flex flex-col items-center justify-center border border-primary-200">
            <span className="text-xs font-medium text-primary-600">{dayOfWeek}</span>
            <span className="text-xl font-bold text-primary-900">{date.split(' ')[1]}</span>
            <span className="text-xs text-primary-600">{date.split(' ')[0]}</span>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between mb-2">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold text-gray-900 truncate">
                  {isDoctor ? appointment.patient_name : appointment.doctor_name}
                </h3>
                {appointment.urgency === 'emergency' && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
                    <AlertTriangle className="h-3 w-3 mr-1" />
                    Emergency
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-600 line-clamp-1">
                {appointment.chief_complaint || 'General Consultation'}
              </p>
            </div>

            <span className={`ml-3 px-3 py-1 rounded-full text-xs font-medium border ${statusColors[appointment.status] || statusColors.pending}`}>
              {appointment.status.replace(/_/g, ' ')}
            </span>
          </div>

          <div className="flex items-center gap-4 text-sm text-gray-500 mb-3">
            <div className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-blue-600" />
              <span className="font-medium text-gray-700">{time}</span>
            </div>
            {appointment.appointment_type === 'online' ? (
              <div className="flex items-center gap-1.5 text-green-600">
                <Video className="h-4 w-4" />
                <span className="font-medium">Video Call</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-purple-600">
                <MapPin className="h-4 w-4" />
                <span className="font-medium">In Person</span>
              </div>
            )}
            {appointment.duration_minutes && (
              <span>{appointment.duration_minutes} min</span>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            {appointment.status === 'confirmed' && appointment.appointment_type === 'online' && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  router.push(`/appointments/${appointment.id}/video`);
                }}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white text-sm font-medium py-2 px-4 rounded-lg transition flex items-center justify-center gap-2"
              >
                <Video className="h-4 w-4" />
                Join Call
              </button>
            )}

            {isDoctor && appointment.status === 'pending' && onConfirm && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onConfirm(appointment.id);
                }}
                className="flex-1 bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium py-2 px-4 rounded-lg transition flex items-center justify-center gap-2"
              >
                <CheckCircle className="h-4 w-4" />
                Confirm
              </button>
            )}

            {appointment.can_cancel && !isDoctor && onCancel && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onCancel(appointment.id);
                }}
                className="flex-1 bg-red-50 hover:bg-red-100 text-red-600 text-sm font-medium py-2 px-4 rounded-lg transition border border-red-200 flex items-center justify-center gap-2"
              >
                <XCircle className="h-4 w-4" />
                Cancel
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppointmentCard;
