from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APITestCase, APIClient
from rest_framework import status
from django.utils import timezone
from datetime import timedelta

from .models import User, Profile, EmailVerificationToken, PasswordResetToken


class UserModelTest(TestCase):
    """Test User model"""

    def test_create_user(self):
        """Test creating a user"""
        user = User.objects.create_user(
            email='test@example.com',
            password='testpass123',
            role='patient'
        )
        self.assertEqual(user.email, 'test@example.com')
        self.assertTrue(user.check_password('testpass123'))
        self.assertEqual(user.role, 'patient')
        self.assertFalse(user.is_verified)
        self.assertTrue(user.is_active)

    def test_create_superuser(self):
        """Test creating a superuser"""
        admin = User.objects.create_superuser(
            email='admin@example.com',
            password='admin123'
        )
        self.assertTrue(admin.is_staff)
        self.assertTrue(admin.is_superuser)
        self.assertEqual(admin.role, 'admin')

    def test_user_role_properties(self):
        """Test user role property methods"""
        patient = User.objects.create_user(email='patient@test.com', password='pass', role='patient')
        doctor = User.objects.create_user(email='doctor@test.com', password='pass', role='doctor')

        self.assertTrue(patient.is_patient)
        self.assertFalse(patient.is_doctor)
        self.assertTrue(doctor.is_doctor)
        self.assertFalse(doctor.is_patient)


class ProfileModelTest(TestCase):
    """Test Profile model"""

    def setUp(self):
        self.user = User.objects.create_user(
            email='test@example.com',
            password='testpass123'
        )
        self.profile = Profile.objects.create(
            user=self.user,
            first_name='John',
            last_name='Doe',
            date_of_birth=timezone.now().date() - timedelta(days=365 * 30)
        )

    def test_profile_creation(self):
        """Test profile is created"""
        self.assertEqual(self.profile.user, self.user)
        self.assertEqual(self.profile.first_name, 'John')

    def test_get_full_name(self):
        """Test full name method"""
        self.assertEqual(self.profile.get_full_name(), 'John Doe')

    def test_age_calculation(self):
        """Test age property"""
        self.assertEqual(self.profile.age, 30)


class RegisterViewTest(APITestCase):
    """Test user registration"""

    def setUp(self):
        self.client = APIClient()
        self.url = reverse('users:register')

    def test_register_patient(self):
        """Test registering as patient"""
        data = {
            'email': 'patient@test.com',
            'password': 'StrongPass123!',
            'password_confirm': 'StrongPass123!',
            'role': 'patient',
            'first_name': 'Alice',
            'last_name': 'Smith'
        }
        response = self.client.post(self.url, data, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn('user', response.data)
        self.assertIn('tokens', response.data)
        self.assertEqual(response.data['user']['email'], 'patient@test.com')

        # Check user was created in DB
        user = User.objects.get(email='patient@test.com')
        self.assertEqual(user.role, 'patient')
        self.assertFalse(user.is_verified)

    def test_register_duplicate_email(self):
        """Test registering with existing email fails"""
        User.objects.create_user(email='existing@test.com', password='pass')

        data = {
            'email': 'existing@test.com',
            'password': 'NewPass123!',
            'password_confirm': 'NewPass123!',
            'role': 'patient'
        }
        response = self.client.post(self.url, data, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_register_password_mismatch(self):
        """Test password mismatch validation"""
        data = {
            'email': 'test@test.com',
            'password': 'Pass123!',
            'password_confirm': 'DifferentPass123!',
            'role': 'patient'
        }
        response = self.client.post(self.url, data, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class LoginViewTest(APITestCase):
    """Test user login"""

    def setUp(self):
        self.client = APIClient()
        self.url = reverse('users:login')
        self.user = User.objects.create_user(
            email='test@example.com',
            password='testpass123',
            role='patient'
        )
        Profile.objects.create(user=self.user)

    def test_login_success(self):
        """Test successful login"""
        data = {
            'email': 'test@example.com',
            'password': 'testpass123'
        }
        response = self.client.post(self.url, data, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('tokens', response.data)
        self.assertIn('access', response.data['tokens'])
        self.assertIn('refresh', response.data['tokens'])

    def test_login_invalid_credentials(self):
        """Test login with wrong password"""
        data = {
            'email': 'test@example.com',
            'password': 'wrongpassword'
        }
        response = self.client.post(self.url, data, format='json')

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_login_inactive_user(self):
        """Test login with inactive account"""
        self.user.is_active = False
        self.user.save()

        data = {
            'email': 'test@example.com',
            'password': 'testpass123'
        }
        response = self.client.post(self.url, data, format='json')

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)


class MeViewTest(APITestCase):
    """Test current user endpoint"""

    def setUp(self):
        self.client = APIClient()
        self.url = reverse('users:me')
        self.user = User.objects.create_user(
            email='test@example.com',
            password='testpass123'
        )
        self.profile = Profile.objects.create(
            user=self.user,
            first_name='Test',
            last_name='User'
        )

    def test_get_me_authenticated(self):
        """Test getting current user when authenticated"""
        self.client.force_authenticate(user=self.user)
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['email'], 'test@example.com')
        self.assertIn('profile', response.data)

    def test_get_me_unauthenticated(self):
        """Test getting current user when not authenticated"""
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


class UpdateProfileViewTest(APITestCase):
    """Test profile update"""

    def setUp(self):
        self.client = APIClient()
        self.url = reverse('users:update_profile')
        self.user = User.objects.create_user(
            email='test@example.com',
            password='testpass123'
        )
        self.profile = Profile.objects.create(user=self.user)
        self.client.force_authenticate(user=self.user)

    def test_update_profile(self):
        """Test updating profile fields"""
        data = {
            'first_name': 'Updated',
            'last_name': 'Name',
            'bio': 'New bio'
        }
        response = self.client.patch(self.url, data, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.profile.refresh_from_db()
        self.assertEqual(self.profile.first_name, 'Updated')
        self.assertEqual(self.profile.last_name, 'Name')
        self.assertEqual(self.profile.bio, 'New bio')


class EmailVerificationTest(APITestCase):
    """Test email verification"""

    def setUp(self):
        self.user = User.objects.create_user(
            email='test@example.com',
            password='testpass123'
        )
        self.token = EmailVerificationToken.objects.create(user=self.user)

    def test_verify_email_success(self):
        """Test successful email verification"""
        url = reverse('users:verify_email', kwargs={'token': self.token.token})
        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.user.refresh_from_db()
        self.assertTrue(self.user.is_verified)

        self.token.refresh_from_db()
        self.assertTrue(self.token.is_used)

    def test_verify_email_invalid_token(self):
        """Test verification with invalid token"""
        url = reverse('users:verify_email', kwargs={'token': '00000000-0000-0000-0000-000000000000'})
        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_verify_email_expired_token(self):
        """Test verification with expired token"""
        self.token.expires_at = timezone.now() - timedelta(hours=1)
        self.token.save()

        url = reverse('users:verify_email', kwargs={'token': self.token.token})
        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)