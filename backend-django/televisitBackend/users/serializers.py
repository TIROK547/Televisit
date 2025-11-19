from rest_framework import serializers
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from .models import User, Profile


class ProfileSerializer(serializers.ModelSerializer):
    """Serializer for user profile"""

    age = serializers.ReadOnlyField()
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = [
            'first_name', 'last_name', 'full_name', 'phone', 'avatar', 'bio',
            'date_of_birth', 'age', 'gender',
            'address_line1', 'address_line2', 'city', 'state', 'country', 'postal_code',
            'latitude', 'longitude',
            'language_preference', 'time_zone',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['created_at', 'updated_at', 'age', 'full_name']

    def get_full_name(self, obj):
        return obj.get_full_name()


class UserSerializer(serializers.ModelSerializer):
    """Serializer for user details (read)"""

    profile = ProfileSerializer(read_only=True)

    class Meta:
        model = User
        fields = [
            'id', 'email', 'role', 'is_active', 'is_verified',
            'created_at', 'updated_at', 'last_login', 'profile'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'last_login']


class RegisterSerializer(serializers.Serializer):
    """Serializer for user registration"""

    email = serializers.EmailField(required=True)
    password = serializers.CharField(write_only=True, required=True, style={'input_type': 'password'})
    password_confirm = serializers.CharField(write_only=True, required=True, style={'input_type': 'password'})
    role = serializers.ChoiceField(choices=['patient', 'doctor'], default='patient')

    # Profile fields (optional during registration)
    first_name = serializers.CharField(max_length=100, required=False, allow_blank=True)
    last_name = serializers.CharField(max_length=100, required=False, allow_blank=True)
    phone = serializers.CharField(max_length=17, required=False, allow_blank=True)

    class Meta:
        fields = ['email', 'password', 'password_confirm', 'role', 'first_name', 'last_name', 'phone']

    def validate_email(self, value):
        """Check if email already exists"""
        if User.objects.filter(email=value.lower()).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value.lower()

    def validate_password(self, value):
        """Validate password strength"""
        try:
            validate_password(value)
        except ValidationError as e:
            raise serializers.ValidationError(list(e.messages))
        return value

    def validate(self, attrs):
        """Check passwords match"""
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({"password_confirm": "Passwords do not match."})
        return attrs

    def create(self, validated_data):
        """Create user and profile"""
        # Remove password_confirm and profile fields
        validated_data.pop('password_confirm')
        first_name = validated_data.pop('first_name', '')
        last_name = validated_data.pop('last_name', '')
        phone = validated_data.pop('phone', '')

        # Create user
        user = User.objects.create_user(**validated_data)

        # Create profile
        Profile.objects.create(
            user=user,
            first_name=first_name,
            last_name=last_name,
            phone=phone
        )

        return user


class LoginSerializer(serializers.Serializer):
    """Serializer for user login"""

    email = serializers.EmailField(required=True)
    password = serializers.CharField(write_only=True, required=True, style={'input_type': 'password'})

    class Meta:
        fields = ['email', 'password']


class ChangePasswordSerializer(serializers.Serializer):
    """Serializer for password change"""

    old_password = serializers.CharField(write_only=True, required=True, style={'input_type': 'password'})
    new_password = serializers.CharField(write_only=True, required=True, style={'input_type': 'password'})
    new_password_confirm = serializers.CharField(write_only=True, required=True, style={'input_type': 'password'})

    def validate_new_password(self, value):
        """Validate new password strength"""
        try:
            validate_password(value)
        except ValidationError as e:
            raise serializers.ValidationError(list(e.messages))
        return value

    def validate(self, attrs):
        """Check new passwords match"""
        if attrs['new_password'] != attrs['new_password_confirm']:
            raise serializers.ValidationError({"new_password_confirm": "Passwords do not match."})
        return attrs


class PasswordResetRequestSerializer(serializers.Serializer):
    """Serializer for requesting password reset"""

    email = serializers.EmailField(required=True)


class PasswordResetConfirmSerializer(serializers.Serializer):
    """Serializer for confirming password reset"""

    token = serializers.UUIDField(required=True)
    new_password = serializers.CharField(write_only=True, required=True, style={'input_type': 'password'})
    new_password_confirm = serializers.CharField(write_only=True, required=True, style={'input_type': 'password'})

    def validate_new_password(self, value):
        """Validate new password strength"""
        try:
            validate_password(value)
        except ValidationError as e:
            raise serializers.ValidationError(list(e.messages))
        return value

    def validate(self, attrs):
        """Check new passwords match"""
        if attrs['new_password'] != attrs['new_password_confirm']:
            raise serializers.ValidationError({"new_password_confirm": "Passwords do not match."})
        return attrs


class ProfileUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating user profile"""

    class Meta:
        model = Profile
        fields = [
            'first_name', 'last_name', 'phone', 'avatar', 'bio',
            'date_of_birth', 'gender',
            'address_line1', 'address_line2', 'city', 'state', 'country', 'postal_code',
            'latitude', 'longitude',
            'language_preference', 'timezone'
        ]

    def validate_phone(self, value):
        """Ensure phone is unique if provided"""
        if value:
            user = self.context['request'].user
            if Profile.objects.filter(phone=value).exclude(user=user).exists():
                raise serializers.ValidationError("This phone number is already in use.")
        return value