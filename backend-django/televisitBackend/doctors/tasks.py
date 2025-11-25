from celery import shared_task
from django.utils import timezone
from datetime import timedelta
import logging

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=3)
def create_bulk_schedule_slots(self, doctor_id, validated_data):
    """
    Create multiple schedule slots asynchronously

    Args:
        doctor_id: UUID of the doctor user
        validated_data: Dict containing:
            - date: Date object as string
            - start_time: Time object as string
            - end_time: Time object as string
            - slot_duration: Integer (minutes)
            - is_online: Boolean
            - is_in_person: Boolean
            - repeat_days: Integer (number of days to repeat)

    Returns:
        Dict with created slot count and details
    """
    try:
        from users.models import User
        from .models import ScheduleSlot
        from datetime import datetime, time

        # Get doctor
        doctor = User.objects.get(id=doctor_id, role='doctor')

        # Parse date and time strings
        date = datetime.strptime(validated_data['date'], '%Y-%m-%d').date()
        start_time = datetime.strptime(validated_data['start_time'], '%H:%M:%S').time()
        end_time = datetime.strptime(validated_data['end_time'], '%H:%M:%S').time()
        slot_duration = validated_data['slot_duration']
        repeat_days = validated_data.get('repeat_days', 0)
        is_online = validated_data['is_online']
        is_in_person = validated_data['is_in_person']

        # Determine price
        if is_online:
            price = doctor.doctor_profile.price_per_visit_online
        else:
            price = doctor.doctor_profile.price_per_visit_in_person

        slots_created = []
        slots_skipped = 0

        # Generate slots for each day
        for day_offset in range(repeat_days + 1):
            current_date = date + timedelta(days=day_offset)

            # Skip if date is in the past
            if current_date < timezone.now().date():
                continue

            # Create slots for this day
            current_time = start_time
            while True:
                slot_start = timezone.make_aware(
                    datetime.combine(current_date, current_time)
                )
                slot_end = slot_start + timedelta(minutes=slot_duration)

                # Check if we've exceeded the end time
                if slot_end.time() > end_time:
                    break

                # Skip if slot is in the past
                if slot_start < timezone.now():
                    current_time = (
                        datetime.combine(current_date, current_time) +
                        timedelta(minutes=slot_duration)
                    ).time()
                    slots_skipped += 1
                    continue

                # Check for overlapping slots
                overlapping = ScheduleSlot.objects.filter(
                    doctor=doctor,
                    status='available',
                    start_datetime__lt=slot_end,
                    end_datetime__gt=slot_start
                ).exists()

                if overlapping:
                    logger.warning(
                        f"Skipping overlapping slot for doctor {doctor_id} "
                        f"at {slot_start}"
                    )
                    current_time = (
                        datetime.combine(current_date, current_time) +
                        timedelta(minutes=slot_duration)
                    ).time()
                    slots_skipped += 1
                    continue

                # Create the slot
                try:
                    slot = ScheduleSlot.objects.create(
                        doctor=doctor,
                        start_datetime=slot_start,
                        end_datetime=slot_end,
                        is_online=is_online,
                        is_in_person=is_in_person,
                        price=price,
                        status='available'
                    )
                    slots_created.append({
                        'id': str(slot.id),
                        'start_datetime': slot.start_datetime.isoformat(),
                        'end_datetime': slot.end_datetime.isoformat(),
                    })
                except Exception as e:
                    logger.error(
                        f"Error creating slot for doctor {doctor_id} "
                        f"at {slot_start}: {e}"
                    )
                    slots_skipped += 1

                # Move to next slot
                current_time = (
                    datetime.combine(current_date, current_time) +
                    timedelta(minutes=slot_duration)
                ).time()

        result = {
            'success': True,
            'slots_created': len(slots_created),
            'slots_skipped': slots_skipped,
            'doctor_id': str(doctor_id),
            'slots': slots_created[:100]  # Limit to first 100 for response size
        }

        logger.info(
            f"Successfully created {len(slots_created)} slots for doctor {doctor_id}"
        )

        return result

    except User.DoesNotExist:
        logger.error(f"Doctor with id {doctor_id} not found")
        return {
            'success': False,
            'error': 'Doctor not found',
            'slots_created': 0
        }
    except Exception as exc:
        logger.error(f"Error creating bulk schedule slots: {exc}")
        # Retry with exponential backoff
        if self.request.retries < self.max_retries:
            raise self.retry(exc=exc, countdown=60 * (2 ** self.request.retries))
        return {
            'success': False,
            'error': str(exc),
            'slots_created': 0
        }
