from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone
from doctors.models import DoctorProfile, ScheduleSlot
from users.models import User
from datetime import datetime, timedelta
import random


class Command(BaseCommand):
    help = 'Create schedule slots for all doctors'

    # Working hours configuration
    WORKING_DAYS = [0, 1, 2, 3, 4, 5]  # Monday to Saturday (0=Monday, 6=Sunday)
    MORNING_START = 9  # 9 AM
    MORNING_END = 13   # 1 PM
    AFTERNOON_START = 14  # 2 PM
    AFTERNOON_END = 18   # 6 PM
    EVENING_START = 18   # 6 PM
    EVENING_END = 21     # 9 PM

    SLOT_DURATION_MINUTES = 30  # 30-minute slots

    def get_time_slots(self, start_hour, end_hour):
        """Generate time slots between start and end hours"""
        slots = []
        current_hour = start_hour
        current_minute = 0

        while current_hour < end_hour or (current_hour == end_hour and current_minute == 0):
            slots.append((current_hour, current_minute))
            current_minute += self.SLOT_DURATION_MINUTES
            if current_minute >= 60:
                current_hour += 1
                current_minute = 0

        return slots

    def create_slots_for_doctor(self, doctor_user, days_ahead=14):
        """Create schedule slots for a doctor for the next N days"""
        doctor_profile = doctor_user.doctor_profile
        created_count = 0

        # Determine working patterns (some doctors work mornings, some afternoons, some both)
        work_patterns = random.choice([
            'morning',      # 20% morning only
            'afternoon',    # 20% afternoon only
            'full_day',     # 40% full day
            'full_day',
            'evening',      # 10% evening
            'flexible'      # 10% all times
        ])

        # Some doctors work fewer days
        working_days = self.WORKING_DAYS.copy()
        if random.random() < 0.3:  # 30% work fewer days
            num_days = random.randint(3, 5)
            working_days = random.sample(self.WORKING_DAYS, num_days)

        # Start from tomorrow
        start_date = timezone.now().date() + timedelta(days=1)

        for day_offset in range(days_ahead):
            current_date = start_date + timedelta(days=day_offset)

            # Skip if not a working day for this doctor
            if current_date.weekday() not in working_days:
                continue

            # Determine which time slots to create based on work pattern
            time_slots = []

            if work_patterns == 'morning':
                time_slots = self.get_time_slots(self.MORNING_START, self.MORNING_END)
            elif work_patterns == 'afternoon':
                time_slots = self.get_time_slots(self.AFTERNOON_START, self.AFTERNOON_END)
            elif work_patterns == 'evening':
                time_slots = self.get_time_slots(self.EVENING_START, self.EVENING_END)
            elif work_patterns == 'full_day':
                time_slots = (
                    self.get_time_slots(self.MORNING_START, self.MORNING_END) +
                    self.get_time_slots(self.AFTERNOON_START, self.AFTERNOON_END)
                )
            elif work_patterns == 'flexible':
                time_slots = (
                    self.get_time_slots(self.MORNING_START, self.MORNING_END) +
                    self.get_time_slots(self.AFTERNOON_START, self.AFTERNOON_END) +
                    self.get_time_slots(self.EVENING_START, self.EVENING_END)
                )

            # Create slots for each time
            for hour, minute in time_slots:
                # Random chance to skip a slot (doctors have breaks, meetings, etc.)
                if random.random() < 0.15:  # 15% chance to skip
                    continue

                start_datetime = timezone.make_aware(
                    datetime.combine(current_date, datetime.min.time().replace(hour=hour, minute=minute))
                )
                end_datetime = start_datetime + timedelta(minutes=self.SLOT_DURATION_MINUTES)

                # Randomly determine if online or in-person (or both)
                is_online = doctor_profile.is_available_online
                is_in_person = doctor_profile.is_available_in_person and random.random() < 0.5

                # If doctor only does in-person, force it
                if not is_online and is_in_person:
                    is_in_person = True

                # Determine price based on slot type
                if is_online:
                    price = doctor_profile.price_per_visit_online
                else:
                    price = doctor_profile.price_per_visit_in_person

                # Small chance (10%) that slot is already booked (for realism)
                status = 'booked' if random.random() < 0.10 else 'available'

                try:
                    ScheduleSlot.objects.create(
                        doctor=doctor_user,
                        start_datetime=start_datetime,
                        end_datetime=end_datetime,
                        is_online=is_online,
                        is_in_person=is_in_person,
                        status=status,
                        price=price
                    )
                    created_count += 1
                except Exception as e:
                    # Skip if there's an overlap or other error
                    continue

        return created_count

    def handle(self, *args, **options):
        doctors = User.objects.filter(role='doctor', doctor_profile__isnull=False)

        if not doctors.exists():
            self.stdout.write(self.style.ERROR('No doctors found. Please run populate_doctors first.'))
            return

        days_ahead = options.get('days', 14)

        # Delete existing schedule slots
        delete_existing = input('Delete existing schedule slots? (y/n): ').lower() == 'y'
        if delete_existing:
            deleted_count = ScheduleSlot.objects.all().delete()[0]
            self.stdout.write(self.style.WARNING(f'Deleted {deleted_count} existing slots'))

        total_created = 0
        doctor_count = 0

        self.stdout.write(self.style.SUCCESS(f'Creating schedule slots for {doctors.count()} doctors...'))
        self.stdout.write(f'Generating slots for the next {days_ahead} days')

        for doctor_user in doctors:
            try:
                with transaction.atomic():
                    created = self.create_slots_for_doctor(doctor_user, days_ahead=days_ahead)
                    total_created += created
                    doctor_count += 1

                    doctor_name = doctor_user.profile.get_full_name()
                    self.stdout.write(
                        self.style.SUCCESS(f'  ✓ Created {created} slots for Dr. {doctor_name}')
                    )

            except Exception as e:
                self.stdout.write(
                    self.style.ERROR(f'  ✗ Error creating slots for {doctor_user.email}: {str(e)}')
                )
                continue

        # Statistics
        total_slots = ScheduleSlot.objects.count()
        available_slots = ScheduleSlot.objects.filter(status='available').count()
        booked_slots = ScheduleSlot.objects.filter(status='booked').count()
        online_slots = ScheduleSlot.objects.filter(is_online=True).count()
        in_person_slots = ScheduleSlot.objects.filter(is_in_person=True).count()

        self.stdout.write(self.style.SUCCESS(f'\n✓ Completed!'))
        self.stdout.write(f'Processed {doctor_count} doctors')
        self.stdout.write(f'Created {total_created} new slots')
        self.stdout.write(f'\nDatabase Statistics:')
        self.stdout.write(f'  Total slots: {total_slots}')
        self.stdout.write(f'  Available: {available_slots}')
        self.stdout.write(f'  Booked: {booked_slots}')
        self.stdout.write(f'  Online: {online_slots}')
        self.stdout.write(f'  In-person: {in_person_slots}')

    def add_arguments(self, parser):
        parser.add_argument(
            '--days',
            type=int,
            default=14,
            help='Number of days ahead to create slots (default: 14)'
        )
