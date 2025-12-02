'use client';

import { ProtectedRoute } from '../../components/ProtectedRoute';
import ScheduleManager from '../../pages/ScheduleManager';

export default function SchedulePage() {
  return (
    <ProtectedRoute>
      <ScheduleManager />
    </ProtectedRoute>
  );
}
