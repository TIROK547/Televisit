'use client';

import { ProtectedRoute } from '../../../components/ProtectedRoute';
import DoctorProfileSetup from '../../../pages/DoctorProfileSetup';

export default function DoctorProfileSetupPage() {
  return (
    <ProtectedRoute>
      <DoctorProfileSetup />
    </ProtectedRoute>
  );
}
