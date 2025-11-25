from rest_framework import generics, status, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db.models import Q, Count
from django.utils import timezone
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter

from .models import Category, DoctorProfile, ScheduleSlot
from .serializers import (
    CategorySerializer, DoctorProfileSerializer, DoctorListSerializer,
    ScheduleSlotSerializer, BulkScheduleSlotSerializer
)
from .filters import DoctorProfileFilter
from users.permissions import IsDoctor, IsPatient


class CategoryListView(generics.ListAPIView):
    """List all active categories"""

    permission_classes = [permissions.AllowAny]
    serializer_class = CategorySerializer
    queryset = Category.objects.filter(is_active=True)
    pagination_class = None  # Return all categories


class CategoryDetailView(generics.RetrieveAPIView):
    """Get single category details"""

    permission_classes = [permissions.AllowAny]
    serializer_class = CategorySerializer
    queryset = Category.objects.filter(is_active=True)
    lookup_field = 'slug'


class DoctorListView(generics.ListAPIView):
    """
    List doctors with filtering and search

    Filters:
    - category: UUID or slug
    - min_price: minimum price for online consultation
    - max_price: maximum price for online consultation
    - min_rating: minimum rating (0-5)
    - online: true/false for online availability
    - in_person: true/false for in-person availability
    - city: clinic city
    - country: clinic country
    - accepting: true/false for accepting patients
    - featured: true/false for featured doctors

    Search: name, bio, qualifications
    Ordering: rating, price, created_at
    """

    permission_classes = [permissions.AllowAny]
    serializer_class = DoctorListSerializer
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_class = DoctorProfileFilter
    search_fields = ['user__profile__first_name', 'user__profile__last_name', 'bio', 'qualifications']
    ordering_fields = ['rating_average', 'price_per_visit_online', 'created_at']
    ordering = ['-rating_average', '-created_at']

    def get_queryset(self):
        queryset = DoctorProfile.objects.filter(
            license_verified=True,
            user__is_active=True
        ).select_related(
            'user', 'user__profile'
        ).prefetch_related(
            'categories'
        )

        return queryset


class DoctorDetailView(generics.RetrieveAPIView):
    """Get detailed doctor profile"""

    permission_classes = [permissions.AllowAny]
    serializer_class = DoctorProfileSerializer

    def get_queryset(self):
        return DoctorProfile.objects.filter(
            license_verified=True,
            user__is_active=True
        ).select_related(
            'user', 'user__profile'
        ).prefetch_related(
            'categories'
        )

    def get_object(self):
        # Support lookup by doctor user ID or profile ID
        lookup = self.kwargs.get('pk')
        try:
            if lookup:
                return self.get_queryset().get(
                    Q(id=lookup) | Q(user__id=lookup)
                )
        except DoctorProfile.DoesNotExist:
            pass
        return super().get_object()


class MyDoctorProfileView(generics.RetrieveUpdateAPIView):
    """Get and update own doctor profile"""

    permission_classes = [IsDoctor]
    serializer_class = DoctorProfileSerializer

    def get_object(self):
        # Get or create doctor profile
        profile, created = DoctorProfile.objects.get_or_create(
            user=self.request.user,
            defaults={
                'is_accepting_patients': False,  # Don't accept patients until profile is complete
            }
        )
        return profile

    def perform_update(self, serializer):
        # When updating, if profile is complete, enable accepting patients
        instance = serializer.save()

        # Check if profile is complete
        if (instance.categories.exists() and
                instance.medical_license_number and
                instance.qualifications and
                instance.bio and
                (instance.is_available_online or instance.is_available_in_person)):
            instance.is_accepting_patients = True
            instance.save()


class DoctorAvailabilityView(APIView):
    """
    Get doctor's available slots
    Query params:
    - start_date: YYYY-MM-DD
    - end_date: YYYY-MM-DD
    - online: true/false
    - in_person: true/false
    """

    permission_classes = [permissions.AllowAny]

    def get(self, request, pk):
        try:
            doctor_profile = DoctorProfile.objects.get(
                Q(id=pk) | Q(user__id=pk),
                license_verified=True
            )
        except DoctorProfile.DoesNotExist:
            return Response(
                {'detail': 'Doctor not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Parse query params
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')
        online = request.query_params.get('online')
        in_person = request.query_params.get('in_person')

        # Build query
        slots = ScheduleSlot.objects.filter(
            doctor=doctor_profile.user,
            status='available',
            start_datetime__gte=timezone.now()
        )

        if start_date:
            slots = slots.filter(start_datetime__date__gte=start_date)
        if end_date:
            slots = slots.filter(start_datetime__date__lte=end_date)
        if online == 'true':
            slots = slots.filter(is_online=True)
        if in_person == 'true':
            slots = slots.filter(is_in_person=True)

        slots = slots.order_by('start_datetime')[:50]  # Limit results

        serializer = ScheduleSlotSerializer(slots, many=True)
        return Response(serializer.data)


class CreateScheduleSlotsView(APIView):
    """Create schedule slots (doctor only)"""

    permission_classes = [IsDoctor]

    def post(self, request):
        # Check if user has doctor profile
        try:
            doctor_profile = request.user.doctor_profile
        except DoctorProfile.DoesNotExist:
            return Response(
                {'detail': 'Doctor profile not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Check if bulk or single slot
        if 'date' in request.data and 'start_time' in request.data:
            # Bulk creation
            serializer = BulkScheduleSlotSerializer(data=request.data)
            if serializer.is_valid():
                use_async = serializer.validated_data.get('use_async', True)

                if use_async:
                    # Use Celery for asynchronous creation
                    from .tasks import create_bulk_schedule_slots

                    task_data = serializer.get_task_data()
                    task = create_bulk_schedule_slots.delay(
                        str(request.user.id),
                        task_data
                    )

                    return Response({
                        'message': 'Bulk slot creation started',
                        'task_id': task.id,
                        'status': 'processing',
                        'detail': 'Your slots are being created in the background. This may take a few moments.',
                    }, status=status.HTTP_202_ACCEPTED)
                else:
                    # Synchronous creation (legacy support)
                    # This is kept for backwards compatibility but not recommended
                    from datetime import timedelta
                    from .models import ScheduleSlot

                    slots_created = []
                    date = serializer.validated_data['date']
                    start_time = serializer.validated_data['start_time']
                    end_time = serializer.validated_data['end_time']
                    slot_duration = serializer.validated_data['slot_duration']
                    repeat_days = serializer.validated_data.get('repeat_days', 0)

                    # Determine price
                    if serializer.validated_data['is_online']:
                        price = request.user.doctor_profile.price_per_visit_online
                    else:
                        price = request.user.doctor_profile.price_per_visit_in_person

                    # Generate slots for each day
                    for day_offset in range(repeat_days + 1):
                        current_date = date + timedelta(days=day_offset)

                        if current_date < timezone.now().date():
                            continue

                        current_time = start_time
                        while True:
                            slot_start = timezone.make_aware(
                                timezone.datetime.combine(current_date, current_time)
                            )
                            slot_end = slot_start + timedelta(minutes=slot_duration)

                            if slot_end.time() > end_time:
                                break

                            if slot_start < timezone.now():
                                current_time = (
                                    timezone.datetime.combine(current_date, current_time) +
                                    timedelta(minutes=slot_duration)
                                ).time()
                                continue

                            slot = ScheduleSlot.objects.create(
                                doctor=request.user,
                                start_datetime=slot_start,
                                end_datetime=slot_end,
                                is_online=serializer.validated_data['is_online'],
                                is_in_person=serializer.validated_data['is_in_person'],
                                price=price,
                                status='available'
                            )
                            slots_created.append(slot)

                            current_time = (
                                timezone.datetime.combine(current_date, current_time) +
                                timedelta(minutes=slot_duration)
                            ).time()

                    response_serializer = ScheduleSlotSerializer(slots_created, many=True)
                    return Response({
                        'message': f'{len(slots_created)} slots created successfully',
                        'slots': response_serializer.data
                    }, status=status.HTTP_201_CREATED)

            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        else:
            # Single slot creation
            serializer = ScheduleSlotSerializer(data=request.data)
            if serializer.is_valid():
                serializer.save(doctor=request.user)
                return Response(serializer.data, status=status.HTTP_201_CREATED)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class MyScheduleSlotsView(generics.ListAPIView):
    """Get own schedule slots (doctor only)"""

    permission_classes = [IsDoctor]
    serializer_class = ScheduleSlotSerializer

    def get_queryset(self):
        status_filter = self.request.query_params.get('status')
        queryset = ScheduleSlot.objects.filter(doctor=self.request.user)

        if status_filter:
            queryset = queryset.filter(status=status_filter)

        return queryset.order_by('start_datetime')


class UpdateScheduleSlotView(generics.RetrieveUpdateDestroyAPIView):
    """Update or delete schedule slot (doctor only)"""

    permission_classes = [IsDoctor]
    serializer_class = ScheduleSlotSerializer

    def get_queryset(self):
        return ScheduleSlot.objects.filter(doctor=self.request.user)

    def perform_destroy(self, instance):
        """Soft delete by marking as cancelled"""
        if instance.status == 'booked':
            return Response(
                {'detail': 'Cannot delete booked slots'},
                status=status.HTTP_400_BAD_REQUEST
            )
        instance.status = 'cancelled'
        instance.save()


class FeaturedDoctorsView(generics.ListAPIView):
    """Get featured doctors"""

    permission_classes = [permissions.AllowAny]
    serializer_class = DoctorListSerializer
    pagination_class = None

    def get_queryset(self):
        return DoctorProfile.objects.filter(
            is_featured=True,
            license_verified=True,
            is_accepting_patients=True,
            user__is_active=True
        ).select_related(
            'user', 'user__profile'
        ).prefetch_related(
            'categories'
        ).order_by('-rating_average')[:10]


class DoctorsByCategoryView(generics.ListAPIView):
    """Get doctors by category slug"""

    permission_classes = [permissions.AllowAny]
    serializer_class = DoctorListSerializer

    def get_queryset(self):
        category_slug = self.kwargs.get('category_slug')
        return DoctorProfile.objects.filter(
            categories__slug=category_slug,
            license_verified=True,
            is_accepting_patients=True,
            user__is_active=True
        ).select_related(
            'user', 'user__profile'
        ).prefetch_related(
            'categories'
        ).distinct().order_by('-rating_average')


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def doctor_stats(request):
    """Get overall doctor statistics"""

    total_doctors = DoctorProfile.objects.filter(
        license_verified=True,
        user__is_active=True
    ).count()

    accepting_patients = DoctorProfile.objects.filter(
        license_verified=True,
        is_accepting_patients=True,
        user__is_active=True
    ).count()

    online_available = DoctorProfile.objects.filter(
        license_verified=True,
        is_available_online=True,
        is_accepting_patients=True,
        user__is_active=True
    ).count()

    categories_with_doctors = Category.objects.annotate(
        doctor_count=Count('doctors', filter=Q(
            doctors__license_verified=True,
            doctors__user__is_active=True
        ))
    ).filter(doctor_count__gt=0).count()

    return Response({
        'total_doctors': total_doctors,
        'accepting_patients': accepting_patients,
        'online_available': online_available,
        'categories_count': categories_with_doctors
    })


@api_view(['GET'])
@permission_classes([IsDoctor])
def check_slot_creation_task(request, task_id):
    """
    Check the status of a bulk slot creation task

    Returns task status and results if completed
    """
    from celery.result import AsyncResult

    task = AsyncResult(task_id)

    if task.state == 'PENDING':
        response = {
            'task_id': task_id,
            'status': 'pending',
            'message': 'Task is waiting to be processed'
        }
    elif task.state == 'STARTED':
        response = {
            'task_id': task_id,
            'status': 'started',
            'message': 'Task is currently being processed'
        }
    elif task.state == 'SUCCESS':
        result = task.result
        response = {
            'task_id': task_id,
            'status': 'completed',
            'message': 'Slots created successfully',
            'result': result
        }
    elif task.state == 'FAILURE':
        response = {
            'task_id': task_id,
            'status': 'failed',
            'message': 'Task failed',
            'error': str(task.info)
        }
    else:
        response = {
            'task_id': task_id,
            'status': task.state.lower(),
            'message': f'Task is in {task.state} state'
        }

    return Response(response)