'use client';

import { PublicRoute } from '../../components/ProtectedRoute';
import Login from '../../pages/Login';

export default function LoginPage() {
  return (
    <PublicRoute>
      <Login />
    </PublicRoute>
  );
}
