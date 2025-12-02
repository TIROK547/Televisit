'use client';

import { ProtectedRoute } from '../../components/ProtectedRoute';
import EmergencyBooking from '../../pages/EmergencyBooking';

export default function EmergencyPage() {
  return (
    <ProtectedRoute>
      <EmergencyBooking />
    </ProtectedRoute>
  );
}
