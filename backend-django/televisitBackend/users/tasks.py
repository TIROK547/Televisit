from celery import shared_task
from django.core.mail import send_mail
from django.conf import settings
from django.template.loader import render_to_string
from django.utils.html import strip_tags
import logging

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=3)
def send_verification_email(self, user_id, token):
    """
    Send email verification link to user
    """
    try:
        from .models import User

        user = User.objects.get(id=user_id)

        # Build verification URL
        verification_url = f"{settings.FRONTEND_URL}/verify-email/{token}"

        # Render email template
        context = {
            'user': user,
            'verification_url': verification_url,
            'site_name': 'Televisit24'
        }

        html_message = render_to_string('emails/verify_email.html', context)
        plain_message = strip_tags(html_message)

        send_mail(
            subject='Verify your Televisit24 account',
            message=plain_message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            html_message=html_message,
            fail_silently=False,
        )

        logger.info(f"Verification email sent to {user.email}")
        return f"Email sent to {user.email}"

    except User.DoesNotExist:
        logger.error(f"User with id {user_id} not found")
        return "User not found"
    except Exception as exc:
        logger.error(f"Error sending verification email: {exc}")
        # Retry with exponential backoff
        raise self.retry(exc=exc, countdown=60 * (2 ** self.request.retries))


@shared_task(bind=True, max_retries=3)
def send_password_reset_email(self, user_id, token):
    """
    Send password reset link to user
    """
    try:
        from .models import User

        user = User.objects.get(id=user_id)

        # Build reset URL
        reset_url = f"{settings.FRONTEND_URL}/reset-password/{token}"

        # Render email template
        context = {
            'user': user,
            'reset_url': reset_url,
            'site_name': 'Televisit24'
        }

        html_message = render_to_string('emails/password_reset.html', context)
        plain_message = strip_tags(html_message)

        send_mail(
            subject='Reset your Televisit24 password',
            message=plain_message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            html_message=html_message,
            fail_silently=False,
        )

        logger.info(f"Password reset email sent to {user.email}")
        return f"Email sent to {user.email}"

    except User.DoesNotExist:
        logger.error(f"User with id {user_id} not found")
        return "User not found"
    except Exception as exc:
        logger.error(f"Error sending password reset email: {exc}")
        raise self.retry(exc=exc, countdown=60 * (2 ** self.request.retries))


@shared_task(bind=True, max_retries=3)
def send_welcome_email(self, user_id):
    """
    Send welcome email after successful verification
    """
    try:
        from .models import User

        user = User.objects.get(id=user_id)

        context = {
            'user': user,
            'site_name': 'Televisit24',
            'dashboard_url': f"{settings.FRONTEND_URL}/dashboard"
        }

        html_message = render_to_string('emails/welcome.html', context)
        plain_message = strip_tags(html_message)

        send_mail(
            subject='Welcome to Televisit24!',
            message=plain_message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            html_message=html_message,
            fail_silently=False,
        )

        logger.info(f"Welcome email sent to {user.email}")
        return f"Email sent to {user.email}"

    except User.DoesNotExist:
        logger.error(f"User with id {user_id} not found")
        return "User not found"
    except Exception as exc:
        logger.error(f"Error sending welcome email: {exc}")
        raise self.retry(exc=exc, countdown=60 * (2 ** self.request.retries))