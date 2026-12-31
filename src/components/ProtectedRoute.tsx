import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { LoadingState } from './ui';
import type { UserRole } from '@shared/constants';

export function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles?: UserRole[];
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container-page py-16">
        <LoadingState message="Проверяем авторизацию..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const fallback =
      user.role === 'admin'
        ? '/founder'
        : user.role === 'organization'
          ? '/dashboard/organization'
          : '/dashboard/volunteer';
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
}
