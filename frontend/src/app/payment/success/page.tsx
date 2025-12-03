'use client';

import { ProtectedRoute } from '../../../components/ProtectedRoute';
import PaymentSuccess from '../../../pages/PaymentSuccess';

export default function PaymentSuccessPage() {
  return (
    <ProtectedRoute>
      <PaymentSuccess />
    </ProtectedRoute>
  );
}
