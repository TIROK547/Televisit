from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    RegisterView, LoginView, LogoutView,
    VerifyEmailView, ResendVerificationView,
    MeView, UpdateProfileView,
    ChangePasswordView, PasswordResetRequestView, PasswordResetConfirmView,
    DeleteAccountView
)

app_name = 'users'

urlpatterns = [
    # Authentication
    path('auth/register/', RegisterView.as_view(), name='register'),
    path('auth/login/', LoginView.as_view(), name='login'),
    path('auth/logout/', LogoutView.as_view(), name='logout'),
    path('auth/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),

    # Email verification
    path('auth/verify-email/<uuid:token>/', VerifyEmailView.as_view(), name='verify_email'),
    path('auth/resend-verification/', ResendVerificationView.as_view(), name='resend_verification'),

    # Password management
    path('auth/password/change/', ChangePasswordView.as_view(), name='change_password'),
    path('auth/password/reset/', PasswordResetRequestView.as_view(), name='password_reset_request'),
    path('auth/password/reset/confirm/', PasswordResetConfirmView.as_view(), name='password_reset_confirm'),

    # User profile
    path('users/me/', MeView.as_view(), name='me'),
    path('users/me/update/', UpdateProfileView.as_view(), name='update_profile'),
    path('users/me/delete/', DeleteAccountView.as_view(), name='delete_account'),
]