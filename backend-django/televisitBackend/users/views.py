from rest_framework import status, generics, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
from django.contrib.auth import authenticate
from django.utils import timezone
from django.db import transaction
from datetime import timedelta

from .models import User, Profile, EmailVerificationToken, PasswordResetToken
from .serializers import (
    UserSerializer, RegisterSerializer, LoginSerializer,
    ChangePasswordSerializer, PasswordResetRequestSerializer,
    PasswordResetConfirmSerializer, ProfileUpdateSerializer, ProfileSerializer
)
from .tasks import send_verification_email, send_password_reset_email


class RegisterView(APIView):
    """User registration endpoint"""

    permission_classes = [permissions.AllowAny]

    @transaction.atomic
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()

            # Create doctor profile if role is doctor
            if user.role == 'doctor':
                from doctors.models import DoctorProfile
                DoctorProfile.objects.create(user=user)

            # Create email verification token
            verification_token = EmailVerificationToken.objects.create(user=user)

            # Send verification email (async via Celery)
            send_verification_email.delay(user.id, str(verification_token.token))

            # Generate JWT tokens
            refresh = RefreshToken.for_user(user)

            return Response({
                'message': 'Registration successful. Please check your email to verify your account.',
                'user': UserSerializer(user).data,
                'tokens': {
                    'refresh': str(refresh),
                    'access': str(refresh.access_token),
                }
            }, status=status.HTTP_201_CREATED)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class LoginView(APIView):
    """User login endpoint"""

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        if serializer.is_valid():
            email = serializer.validated_data['email'].lower()
            password = serializer.validated_data['password']

            user = authenticate(request, username=email, password=password)

            if user is None:
                return Response(
                    {'detail': 'Invalid credentials.'},
                    status=status.HTTP_401_UNAUTHORIZED
                )

            if not user.is_active:
                return Response(
                    {'detail': 'Account is disabled.'},
                    status=status.HTTP_403_FORBIDDEN
                )

            # Update last login
            user.last_login = timezone.now()
            user.save(update_fields=['last_login'])

            # Generate JWT tokens
            refresh = RefreshToken.for_user(user)
            access_token = str(refresh.access_token)
            refresh_token = str(refresh)

            # Create response
            response = Response({
                'message': 'Login successful.',
                'user': UserSerializer(user).data,
                # Still send tokens in response for backward compatibility
                'tokens': {
                    'refresh': refresh_token,
                    'access': access_token,
                }
            }, status=status.HTTP_200_OK)

            # Set tokens as HttpOnly cookies for WebSocket authentication
            # Access token cookie (short-lived)
            response.set_cookie(
                key='access_token',
                value=access_token,
                httponly=True,  # Prevent JavaScript access
                secure=False,  # Set to True in production with HTTPS
                samesite='Lax',  # CSRF protection
                max_age=3600,  # 1 hour (match JWT expiry)
            )

            # Refresh token cookie (long-lived)
            response.set_cookie(
                key='refresh_token',
                value=refresh_token,
                httponly=True,
                secure=False,  # Set to True in production with HTTPS
                samesite='Lax',
                max_age=86400 * 7,  # 7 days
            )

            return response

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class LogoutView(APIView):
    """User logout endpoint (blacklist refresh token)"""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            # Try to get refresh token from request body or cookie
            refresh_token = request.data.get('refresh') or request.COOKIES.get('refresh_token')
            if not refresh_token:
                return Response(
                    {'detail': 'Refresh token is required.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            token = RefreshToken(refresh_token)
            token.blacklist()

            # Create response and clear cookies
            response = Response(
                {'message': 'Logout successful.'},
                status=status.HTTP_205_RESET_CONTENT
            )

            # Clear cookies
            response.delete_cookie('access_token')
            response.delete_cookie('refresh_token')

            return response
        except TokenError:
            return Response(
                {'detail': 'Invalid token.'},
                status=status.HTTP_400_BAD_REQUEST
            )


class VerifyEmailView(APIView):
    """Email verification endpoint"""

    permission_classes = [permissions.AllowAny]

    def get(self, request, token):
        try:
            verification_token = EmailVerificationToken.objects.get(token=token)

            if not verification_token.is_valid():
                return Response(
                    {'detail': 'Token is invalid or expired.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Mark user as verified
            user = verification_token.user
            user.is_verified = True
            user.save(update_fields=['is_verified'])

            # Mark token as used
            verification_token.is_used = True
            verification_token.save(update_fields=['is_used'])

            return Response({
                'message': 'Email verified successfully.'
            }, status=status.HTTP_200_OK)

        except EmailVerificationToken.DoesNotExist:
            return Response(
                {'detail': 'Invalid token.'},
                status=status.HTTP_404_NOT_FOUND
            )


class ResendVerificationView(APIView):
    """Resend email verification"""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user = request.user

        if user.is_verified:
            return Response(
                {'detail': 'Email is already verified.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Invalidate old tokens
        EmailVerificationToken.objects.filter(user=user, is_used=False).update(is_used=True)

        # Create new token
        verification_token = EmailVerificationToken.objects.create(user=user)

        # Send email
        send_verification_email.delay(user.id, str(verification_token.token))

        return Response({
            'message': 'Verification email sent.'
        }, status=status.HTTP_200_OK)


class MeView(APIView):
    """Get current user profile"""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data, status=status.HTTP_200_OK)


class UpdateProfileView(APIView):
    """Update user profile"""

    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request):
        profile = request.user.profile
        serializer = ProfileUpdateSerializer(
            profile,
            data=request.data,
            partial=True,
            context={'request': request}
        )

        if serializer.is_valid():
            serializer.save()
            return Response({
                'message': 'Profile updated successfully.',
                'profile': ProfileSerializer(profile).data
            }, status=status.HTTP_200_OK)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ChangePasswordView(APIView):
    """Change user password"""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)

        if serializer.is_valid():
            user = request.user

            # Check old password
            if not user.check_password(serializer.validated_data['old_password']):
                return Response(
                    {'old_password': 'Wrong password.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Set new password
            user.set_password(serializer.validated_data['new_password'])
            user.save()

            return Response({
                'message': 'Password changed successfully.'
            }, status=status.HTTP_200_OK)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class PasswordResetRequestView(APIView):
    """Request password reset"""

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)

        if serializer.is_valid():
            email = serializer.validated_data['email'].lower()

            try:
                user = User.objects.get(email=email, is_active=True)

                # Invalidate old tokens
                PasswordResetToken.objects.filter(user=user, is_used=False).update(is_used=True)

                # Create new token
                reset_token = PasswordResetToken.objects.create(user=user)

                # Send email
                send_password_reset_email.delay(user.id, str(reset_token.token))

            except User.DoesNotExist:
                pass  # Don't reveal if email exists

            # Always return success to prevent email enumeration
            return Response({
                'message': 'If the email exists, a password reset link has been sent.'
            }, status=status.HTTP_200_OK)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class PasswordResetConfirmView(APIView):
    """Confirm password reset with token"""

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)

        if serializer.is_valid():
            token = serializer.validated_data['token']

            try:
                reset_token = PasswordResetToken.objects.get(token=token)

                if not reset_token.is_valid():
                    return Response(
                        {'detail': 'Token is invalid or expired.'},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # Reset password
                user = reset_token.user
                user.set_password(serializer.validated_data['new_password'])
                user.save()

                # Mark token as used
                reset_token.is_used = True
                reset_token.save(update_fields=['is_used'])

                return Response({
                    'message': 'Password reset successfully.'
                }, status=status.HTTP_200_OK)

            except PasswordResetToken.DoesNotExist:
                return Response(
                    {'detail': 'Invalid token.'},
                    status=status.HTTP_404_NOT_FOUND
                )

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class DeleteAccountView(APIView):
    """Delete user account"""

    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request):
        password = request.data.get('password')

        if not password:
            return Response(
                {'detail': 'Password is required to delete account.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        user = request.user

        if not user.check_password(password):
            return Response(
                {'detail': 'Invalid password.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Soft delete (mark inactive) or hard delete
        user.is_active = False
        user.email = f"deleted_{user.id}@deleted.com"  # Prevent email reuse
        user.save()

        return Response({
            'message': 'Account deleted successfully.'
        }, status=status.HTTP_204_NO_CONTENT)