from rest_framework import generics, status, permissions
from rest_framework.decorators import api_view, permission_classes as drf_permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db.models import Q
from django.utils import timezone
from datetime import timedelta

from .models import Appointment, EmergencyBooking
from .serializers import (
    AppointmentSerializer, CreateAppointmentSerializer,
    EmergencyBookingSerializer, EmergencyBookingResponseSerializer,
    CancelAppointmentSerializer, RescheduleAppointmentSerializer
)
from users.permissions import IsPatient, IsDoctor, IsOwnerOrAdmin


class CreateAppointmentView(APIView):
    """Create a new appointment (patient only)"""

    permission_classes = [IsPatient]

    def post(self, request):
        serializer = CreateAppointmentSerializer(
            data=request.data,
            context={'request': request}
        )

        if serializer.is_valid():
            appointment = serializer.save()
            response_serializer = AppointmentSerializer(appointment)
            return Response(
                response_serializer.data,
                status=status.HTTP_201_CREATED
            )

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class MyAppointmentsView(generics.ListAPIView):
    """Get current user's appointments"""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = AppointmentSerializer

    def get_queryset(self):
        user = self.request.user

        # Filter by status
        status_filter = self.request.query_params.get('status')
        time_filter = self.request.query_params.get('time')  # upcoming, past, today

        if user.is_patient:
            queryset = Appointment.objects.filter(patient=user)
        elif user.is_doctor:
            queryset = Appointment.objects.filter(doctor=user)
        else:
            queryset = Appointment.objects.none()

        if status_filter:
            queryset = queryset.filter(status=status_filter)

        if time_filter == 'upcoming':
            queryset = queryset.filter(
                start_datetime__gte=timezone.now(),
                status__in=['pending', 'confirmed']
            )
        elif time_filter == 'past':
            queryset = queryset.filter(
                start_datetime__lt=timezone.now()
            )
        elif time_filter == 'today':
            today_start = timezone.now().replace(hour=0, minute=0, second=0, microsecond=0)
            today_end = today_start + timedelta(days=1)
            queryset = queryset.filter(
                start_datetime__gte=today_start,
                start_datetime__lt=today_end
            )

        return queryset.select_related(
            'patient', 'patient__profile',
            'doctor', 'doctor__profile',
            'slot'
        ).order_by('-start_datetime')


class AppointmentDetailView(generics.RetrieveAPIView):
    """Get single appointment details"""

    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]
    serializer_class = AppointmentSerializer

    def get_queryset(self):
        user = self.request.user
        return Appointment.objects.filter(
            Q(patient=user) | Q(doctor=user)
        ).select_related(
            'patient', 'patient__profile',
            'doctor', 'doctor__profile',
            'slot'
        )


class CancelAppointmentView(APIView):
    """Cancel an appointment"""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            appointment = Appointment.objects.get(
                Q(id=pk) & (Q(patient=request.user) | Q(doctor=request.user))
            )
        except Appointment.DoesNotExist:
            return Response(
                {'detail': 'Appointment not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        if not appointment.can_cancel:
            return Response(
                {'detail': 'This appointment cannot be cancelled'},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = CancelAppointmentSerializer(
            appointment,
            data=request.data,
            context={'request': request}
        )

        if serializer.is_valid():
            serializer.save()
            response_serializer = AppointmentSerializer(appointment)
            return Response(response_serializer.data)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class RescheduleAppointmentView(APIView):
    """Reschedule an appointment"""

    permission_classes = [IsPatient]

    def post(self, request, pk):
        try:
            appointment = Appointment.objects.get(id=pk, patient=request.user)
        except Appointment.DoesNotExist:
            return Response(
                {'detail': 'Appointment not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        if not appointment.can_reschedule:
            return Response(
                {'detail': 'This appointment cannot be rescheduled'},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = RescheduleAppointmentSerializer(
            appointment,
            data=request.data
        )

        if serializer.is_valid():
            serializer.save()
            response_serializer = AppointmentSerializer(appointment)
            return Response(response_serializer.data)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ConfirmAppointmentView(APIView):
    """Confirm appointment (doctor only)"""

    permission_classes = [IsDoctor]

    def post(self, request, pk):
        try:
            appointment = Appointment.objects.get(id=pk, doctor=request.user)
        except Appointment.DoesNotExist:
            return Response(
                {'detail': 'Appointment not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        if appointment.status != 'pending':
            return Response(
                {'detail': 'Only pending appointments can be confirmed'},
                status=status.HTTP_400_BAD_REQUEST
            )

        appointment.confirm()
        serializer = AppointmentSerializer(appointment)
        return Response(serializer.data)


class CompleteAppointmentView(APIView):
    """Mark appointment as completed (doctor only)"""

    permission_classes = [IsDoctor]

    def post(self, request, pk):
        try:
            appointment = Appointment.objects.get(id=pk, doctor=request.user)
        except Appointment.DoesNotExist:
            return Response(
                {'detail': 'Appointment not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        if appointment.status not in ['confirmed', 'in_progress']:
            return Response(
                {'detail': 'Can only complete confirmed or in-progress appointments'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Optional: save diagnosis, prescription, etc.
        appointment.diagnosis = request.data.get('diagnosis', '')
        appointment.prescription = request.data.get('prescription', '')
        appointment.follow_up_required = request.data.get('follow_up_required', False)

        appointment.complete()
        serializer = AppointmentSerializer(appointment)
        return Response(serializer.data)


class EmergencyBookingView(APIView):
    """Emergency booking with AI triage"""

    permission_classes = [IsPatient]

    def post(self, request):
        serializer = EmergencyBookingSerializer(
            data=request.data,
            context={'request': request}
        )

        if serializer.is_valid():
            emergency_booking = serializer.save()
            response_serializer = EmergencyBookingResponseSerializer(emergency_booking)
            return Response(response_serializer.data, status=status.HTTP_201_CREATED)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class EmergencyBookingDetailView(generics.RetrieveAPIView):
    """Get emergency booking details"""

    permission_classes = [IsPatient]
    serializer_class = EmergencyBookingResponseSerializer

    def get_queryset(self):
        return EmergencyBooking.objects.filter(
            patient=self.request.user,
            is_active=True
        )


class BookEmergencySlotView(APIView):
    """Book one of the locked emergency slots"""

    permission_classes = [IsPatient]

    def post(self, request, emergency_id):
        try:
            emergency_booking = EmergencyBooking.objects.get(
                id=emergency_id,
                patient=request.user,
                is_active=True
            )
        except EmergencyBooking.DoesNotExist:
            return Response(
                {'detail': 'Emergency booking not found or expired'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Check if lock expired
        if timezone.now() > emergency_booking.lock_expires_at:
            emergency_booking.release_locks()
            return Response(
                {'detail': 'Emergency booking has expired. Please start again.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Get selected slot
        slot_id = request.data.get('slot_id')
        if not slot_id:
            return Response(
                {'detail': 'slot_id is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Verify slot is in locked slots
        if not emergency_booking.locked_slots.filter(id=slot_id).exists():
            return Response(
                {'detail': 'Invalid slot_id'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Create appointment
        from doctors.models import ScheduleSlot
        slot = ScheduleSlot.objects.get(id=slot_id)

        appointment = Appointment.objects.create(
            patient=request.user,
            doctor=slot.doctor,
            slot=slot,
            start_datetime=slot.start_datetime,
            end_datetime=slot.end_datetime,
            patient_timezone=request.data.get('patient_timezone', 'UTC'),
            appointment_type='online',
            urgency='emergency',
            is_emergency_booking=True,
            booking_method='emergency_ai',
            chief_complaint=emergency_booking.symptoms_text,
            ai_urgency_score=emergency_booking.urgency_score,
            price_paid=slot.price,
            status='confirmed'  # Auto-confirm emergency bookings
        )

        # Mark slot as booked
        slot.status = 'booked'
        slot.notes = ''  # Clear emergency lock
        slot.save()

        # Complete emergency booking
        emergency_booking.appointment = appointment
        emergency_booking.is_completed = True
        emergency_booking.is_active = False
        emergency_booking.save()

        # Release other locks
        for locked_slot in emergency_booking.locked_slots.exclude(id=slot_id):
            locked_slot.notes = ''
            locked_slot.save()

        serializer = AppointmentSerializer(appointment)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


@api_view(['GET'])
@drf_permission_classes([permissions.IsAuthenticated])
def appointment_stats(request):
    """Get appointment statistics for current user"""

    user = request.user

    if user.is_patient:
        total = Appointment.objects.filter(patient=user).count()
        upcoming = Appointment.objects.filter(
            patient=user,
            start_datetime__gte=timezone.now(),
            status__in=['pending', 'confirmed']
        ).count()
        completed = Appointment.objects.filter(
            patient=user,
            status='completed'
        ).count()
        cancelled = Appointment.objects.filter(
            patient=user,
            status__in=['cancelled_by_patient', 'cancelled_by_doctor']
        ).count()
    elif user.is_doctor:
        total = Appointment.objects.filter(doctor=user).count()
        upcoming = Appointment.objects.filter(
            doctor=user,
            start_datetime__gte=timezone.now(),
            status__in=['pending', 'confirmed']
        ).count()
        completed = Appointment.objects.filter(
            doctor=user,
            status='completed'
        ).count()
        pending = Appointment.objects.filter(
            doctor=user,
            status='pending'
        ).count()

        return Response({
            'total_appointments': total,
            'upcoming': upcoming,
            'completed': completed,
            'pending_confirmation': pending
        })
    else:
        return Response({}, status=status.HTTP_403_FORBIDDEN)

    return Response({
        'total_appointments': total,
        'upcoming': upcoming,
        'completed': completed,
        'cancelled': cancelled
    })


class SymptomSearchView(APIView):
    """
    Search for symptoms - autocomplete endpoint
    """
    permission_classes = [IsPatient]

    def post(self, request):
        query = request.data.get('query', '').strip()
        limit = request.data.get('limit', 5)

        if not query:
            return Response({'symptoms': []})

        if len(query) < 2:
            return Response(
                {'error': 'Query must be at least 2 characters'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            import requests
            from django.conf import settings

            # Call Disease AI symptom search
            response = requests.post(
                f"{settings.AI_DISEASE_SERVICE_URL}/search-symptoms",
                json={'query': query, 'limit': limit},
                timeout=5
            )

            if response.status_code != 200:
                return Response(
                    {'error': 'Symptom search service unavailable'},
                    status=status.HTTP_503_SERVICE_UNAVAILABLE
                )

            return Response(response.json(), status=status.HTTP_200_OK)

        except requests.Timeout:
            return Response(
                {'error': 'Service timed out'},
                status=status.HTTP_504_GATEWAY_TIMEOUT
            )
        except requests.RequestException as e:
            return Response(
                {'error': f'Service connection error: {str(e)}'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )


class AIDiseasePredictionView(APIView):
    """
    NEW: Disease prediction + Emergency Detection
    Returns top 3 diseases with medical fields and emergency status
    """
    permission_classes = [IsPatient]

    def post(self, request):
        symptoms = request.data.get('symptoms', [])
        patient_timezone = request.data.get('timezone', 'UTC')

        if not symptoms or not isinstance(symptoms, list):
            return Response(
                {'error': 'Symptoms list is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if len(symptoms) == 0:
            return Response(
                {'error': 'At least one symptom is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            import requests
            from django.conf import settings
            from doctors.models import Category, DoctorProfile

            # 1. Call Disease Prediction AI
            disease_response = requests.post(
                f"{settings.AI_DISEASE_SERVICE_URL}/predict",
                json={'symptoms': symptoms},
                timeout=10
            )

            if disease_response.status_code != 200:
                return Response(
                    {'error': 'Disease prediction service unavailable'},
                    status=status.HTTP_503_SERVICE_UNAVAILABLE
                )

            disease_data = disease_response.json()

            # 2. Call Emergency AI (using symptoms text)
            symptoms_text = ', '.join(symptoms)
            emergency_response = requests.post(
                f"{settings.AI_EMERGENCY_SERVICE_URL}/predict",
                json={'symptoms': symptoms_text},
                timeout=10
            )

            emergency_data = {}
            is_emergency = False
            emergency_confidence = 0.0

            if emergency_response.status_code == 200:
                emergency_data = emergency_response.json()
                is_emergency = emergency_data.get('is_emergency', False)
                emergency_confidence = emergency_data.get('accuracy', 0.0)

            # Process top predictions
            top_predictions = disease_data.get('top_predictions', [])
            processed_predictions = []

            # Check if any predicted disease is critical
            disease_is_critical = any(pred.get('is_critical', False) for pred in top_predictions)

            # Override emergency status if disease is critical
            if disease_is_critical and not is_emergency:
                is_emergency = True
                emergency_confidence = 0.9  # High confidence from disease criticality

            for pred in top_predictions:
                field_slug = pred.get('field_slug')
                field_confidence = pred.get('field_confidence', 50)

                # Get matching category from database
                try:
                    category = Category.objects.get(slug=field_slug, is_active=True)

                    # Get doctors count
                    doctors_count = DoctorProfile.objects.filter(
                        categories=category,
                        is_accepting_patients=True,
                        license_verified=True
                    ).count()

                    category_data = {
                        'id': str(category.id),
                        'name': category.name,
                        'name_fa': category.name_fa,
                        'slug': category.slug,
                        'icon': category.icon,
                        'doctors_count': doctors_count
                    }
                except Category.DoesNotExist:
                    category_data = None

                processed_predictions.append({
                    'disease': pred.get('disease'),
                    'confidence': pred.get('confidence'),
                    'field_name': pred.get('field_name'),
                    'field_slug': field_slug,
                    'field_confidence': field_confidence,
                    'is_critical': pred.get('is_critical', False),
                    'category': category_data
                })

            # Determine urgency score
            if is_emergency or disease_is_critical:
                urgency_score = 5
            elif processed_predictions and processed_predictions[0]['confidence'] >= 0.8:
                urgency_score = 4
            elif processed_predictions and processed_predictions[0]['confidence'] >= 0.6:
                urgency_score = 3
            else:
                urgency_score = 2

            response_data = {
                'symptoms_analyzed': symptoms,
                'top_predictions': processed_predictions,
                'primary_recommendation': processed_predictions[0] if processed_predictions else None,
                'emergency_assessment': {
                    'is_emergency': is_emergency,
                    'confidence': emergency_confidence,
                    'urgency_score': urgency_score,
                    'message': 'These symptoms may require urgent attention' if is_emergency else 'These symptoms do not appear to be an emergency',
                    'reason': 'Critical disease detected' if disease_is_critical else 'Based on symptom analysis'
                },
                'recommendations': {
                    'should_use_emergency_booking': is_emergency,
                    'show_warning': is_emergency,
                    'allow_regular_booking': True
                }
            }

            return Response(response_data, status=status.HTTP_200_OK)

        except requests.Timeout:
            return Response(
                {'error': 'AI service timed out. Please try again.'},
                status=status.HTTP_504_GATEWAY_TIMEOUT
            )
        except requests.RequestException as e:
            return Response(
                {'error': f'AI service connection error: {str(e)}'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )
        except Exception as e:
            return Response(
                {'error': f'Unexpected error: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class AITriageView(APIView):
    """
    NEW v3.0: Safe AI Triage with Follow-up Questions
    Returns conditions with likelihood categories, follow-up questions, and emergency screening
    """
    permission_classes = [IsPatient]

    def post(self, request):
        symptoms = request.data.get('symptoms', [])
        age = request.data.get('age')
        duration = request.data.get('duration')
        context = request.data.get('context', {})

        if not symptoms or not isinstance(symptoms, list):
            return Response(
                {'error': 'Symptoms list is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if len(symptoms) == 0:
            return Response(
                {'error': 'At least one symptom is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            import requests
            from django.conf import settings
            from doctors.models import Category, DoctorProfile

            # Call Disease AI triage endpoint
            triage_response = requests.post(
                f"{settings.AI_DISEASE_SERVICE_URL}/triage",
                json={
                    'symptoms': symptoms,
                    'age': age,
                    'duration': duration,
                    'context': context
                },
                timeout=10
            )

            if triage_response.status_code != 200:
                return Response(
                    {'error': 'AI triage service unavailable'},
                    status=status.HTTP_503_SERVICE_UNAVAILABLE
                )

            triage_data = triage_response.json()

            # Enrich conditions with category information
            for condition in triage_data.get('possible_conditions', []):
                field_slug = condition.get('field_slug')

                try:
                    category = Category.objects.get(slug=field_slug, is_active=True)

                    doctors_count = DoctorProfile.objects.filter(
                        categories=category,
                        is_accepting_patients=True,
                        license_verified=True
                    ).count()

                    condition['category'] = {
                        'id': str(category.id),
                        'name': category.name,
                        'name_fa': category.name_fa,
                        'slug': category.slug,
                        'icon': category.icon,
                        'doctors_count': doctors_count
                    }
                except Category.DoesNotExist:
                    condition['category'] = None

            return Response(triage_data, status=status.HTTP_200_OK)

        except requests.Timeout:
            return Response(
                {'error': 'AI service timed out. Please try again.'},
                status=status.HTTP_504_GATEWAY_TIMEOUT
            )
        except requests.RequestException as e:
            return Response(
                {'error': f'AI service connection error: {str(e)}'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )
        except Exception as e:
            return Response(
                {'error': f'Unexpected error: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )