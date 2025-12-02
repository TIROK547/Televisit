'use client';

import { PublicRoute } from '../../components/ProtectedRoute';
import Register from '../../pages/Register';

export default function RegisterPage() {
  return (
    <PublicRoute>
      <Register />
    </PublicRoute>
  );
}
