'use client';

import { ProtectedRoute } from '../../../../components/ProtectedRoute';
import PaymentPage from '../../../../pages/PaymentPage';
import { useParams } from 'next/navigation';

export default function PaymentPageRoute() {
  const params = useParams();
  const appointmentId = params.id as string;

  return (
    <ProtectedRoute>
      <PaymentPage appointmentId={appointmentId} />
    </ProtectedRoute>
  );
}
