'use client';

import { ProtectedRoute } from '../../../../components/ProtectedRoute';
import AppointmentConfirmation from '../../../../pages/AppointmentConfirmation';
import { useParams } from 'next/navigation';

export default function AppointmentConfirmationPage() {
  const params = useParams();
  const appointmentId = params.id as string;

  return (
    <ProtectedRoute>
      <AppointmentConfirmation appointmentId={appointmentId} />
    </ProtectedRoute>
  );
}
