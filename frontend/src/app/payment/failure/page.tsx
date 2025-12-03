'use client';

import { ProtectedRoute } from '../../../components/ProtectedRoute';
import PaymentFailure from '../../../pages/PaymentFailure';

export default function PaymentFailurePage() {
  return (
    <ProtectedRoute>
      <PaymentFailure />
    </ProtectedRoute>
  );
}
