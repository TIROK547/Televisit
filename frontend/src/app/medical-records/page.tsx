'use client';

import { ProtectedRoute } from '../../components/ProtectedRoute';
import MedicalRecords from '../../pages/MedicalRecords';

export default function MedicalRecordsPage() {
  return (
    <ProtectedRoute>
      <MedicalRecords />
    </ProtectedRoute>
  );
}
