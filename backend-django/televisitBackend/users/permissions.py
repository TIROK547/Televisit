from rest_framework import permissions


class IsPatient(permissions.BasePermission):
    """Permission check for patient role"""

    message = "You must be a patient to access this resource."

    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.is_patient


class IsDoctor(permissions.BasePermission):
    """Permission check for doctor role"""

    message = "You must be a doctor to access this resource."

    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.is_doctor


class IsAdmin(permissions.BasePermission):
    """Permission check for admin role"""

    message = "You must be an admin to access this resource."

    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.is_admin


class IsOwnerOrAdmin(permissions.BasePermission):
    """Permission check: owner of object or admin"""

    message = "You must be the owner or an admin to access this resource."

    def has_object_permission(self, request, view, obj):
        # Admins can access everything
        if request.user.is_admin:
            return True

        # Check if object has a 'user' attribute (for Profile, etc.)
        if hasattr(obj, 'user'):
            return obj.user == request.user

        # Check if object has a 'patient' or 'doctor' attribute (for Appointments, etc.)
        if hasattr(obj, 'patient'):
            return obj.patient == request.user
        if hasattr(obj, 'doctor'):
            return obj.doctor == request.user

        # Default: check if object is the user
        return obj == request.user


class IsVerified(permissions.BasePermission):
    """Permission check: user must have verified email"""

    message = "You must verify your email to access this resource."

    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.is_verified


class IsPatientOrReadOnly(permissions.BasePermission):
    """
    Patient can do anything, others can only read.
    Useful for endpoints where patients create but others can view.
    """

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return request.user.is_authenticated
        return request.user.is_authenticated and request.user.is_patient


class IsDoctorOrReadOnly(permissions.BasePermission):
    """
    Doctor can do anything, others can only read.
    Useful for doctor-specific endpoints.
    """

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return request.user.is_authenticated
        return request.user.is_authenticated and request.user.is_doctor