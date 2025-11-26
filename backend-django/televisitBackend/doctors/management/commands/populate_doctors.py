from django.core.management.base import BaseCommand
from django.db import transaction
from doctors.models import Category, DoctorProfile
from users.models import User, Profile
import random


class Command(BaseCommand):
    help = 'Create 5 doctors for each medical category'

    # Sample doctor data
    FIRST_NAMES = [
        "Sarah", "Michael", "Emily", "James", "Jessica", "David", "Lisa", "Robert",
        "Jennifer", "William", "Amanda", "John", "Michelle", "Daniel", "Nicole",
        "Matthew", "Ashley", "Christopher", "Melissa", "Andrew", "Stephanie", "Joshua",
        "Elizabeth", "Kevin", "Rebecca", "Brian", "Laura", "Ryan", "Rachel", "Jason"
    ]

    LAST_NAMES = [
        "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez",
        "Martinez", "Hernandez", "Lopez", "Gonzalez", "Wilson", "Anderson", "Thomas",
        "Taylor", "Moore", "Jackson", "Martin", "Lee", "Thompson", "White", "Harris",
        "Sanchez", "Clark", "Ramirez", "Lewis", "Robinson", "Walker", "Young", "Allen"
    ]

    QUALIFICATIONS = [
        "MD, Board Certified",
        "MD, PhD, FACP",
        "MD, FACC, Board Certified",
        "DO, Board Certified",
        "MBBS, FRCS",
        "MD, Fellowship in Advanced Medicine",
        "MD, Board Certified, Clinical Excellence Award",
        "MD, Residency Training at Johns Hopkins",
        "MD, Fellowship at Mayo Clinic",
        "DO, Board Certified Specialist"
    ]

    EXPERIENCE_LEVELS = ['3-5', '6-10', '10+']

    LANGUAGES_OPTIONS = [
        ['en'],
        ['en', 'es'],
        ['en', 'fr'],
        ['en', 'de'],
        ['en', 'ar'],
        ['en', 'fa'],
        ['en', 'es', 'fr'],
    ]

    CITIES = [
        "New York", "Los Angeles", "Chicago", "Houston", "Phoenix",
        "Philadelphia", "San Antonio", "San Diego", "Dallas", "San Jose"
    ]

    def generate_bio(self, specialty_name, experience):
        templates = [
            f"Experienced {specialty_name} specialist with a focus on patient-centered care and evidence-based medicine. Committed to providing comprehensive treatment plans.",
            f"Board-certified physician specializing in {specialty_name}. Dedicated to helping patients achieve optimal health through personalized care.",
            f"Compassionate {specialty_name} doctor with extensive experience in diagnosis and treatment. Passionate about medical education and patient empowerment.",
            f"Skilled {specialty_name} practitioner focused on innovative treatment approaches and holistic patient care.",
            f"Expert in {specialty_name} with a strong commitment to staying current with the latest medical advances and providing exceptional patient care."
        ]
        return random.choice(templates)

    def handle(self, *args, **options):
        categories = Category.objects.filter(is_active=True)

        if not categories.exists():
            self.stdout.write(self.style.ERROR('No categories found. Please run populate_categories first.'))
            return

        created_count = 0
        skipped_count = 0

        self.stdout.write(self.style.SUCCESS(f'Creating 5 doctors for each of {categories.count()} categories...'))

        for category in categories:
            self.stdout.write(f'\nProcessing category: {category.name}')

            for i in range(5):
                try:
                    with transaction.atomic():
                        # Generate unique email
                        first_name = random.choice(self.FIRST_NAMES)
                        last_name = random.choice(self.LAST_NAMES)
                        email = f"{first_name.lower()}.{last_name.lower()}.{category.slug[:10]}.{i}@televisit.com"

                        # Check if user already exists
                        if User.objects.filter(email=email).exists():
                            self.stdout.write(self.style.WARNING(f'  Skipped: {email} (already exists)'))
                            skipped_count += 1
                            continue

                        # Create user
                        user = User.objects.create_user(
                            email=email,
                            password='Doctor123!',  # Default password
                            role='doctor',
                            is_active=True,
                            is_verified=True
                        )

                        # Create user profile
                        Profile.objects.create(
                            user=user,
                            first_name=first_name,
                            last_name=last_name,
                            phone=f"+1555{random.randint(1000000, 9999999)}"
                        )

                        # Create doctor profile
                        experience = random.choice(self.EXPERIENCE_LEVELS)
                        city = random.choice(self.CITIES)

                        doctor_profile = DoctorProfile.objects.create(
                            user=user,
                            medical_license_number=f"MED{random.randint(100000, 999999)}",
                            license_verified=random.choice([True, True, True, False]),  # 75% verified
                            qualifications=random.choice(self.QUALIFICATIONS),
                            experience_years=experience,
                            bio=self.generate_bio(category.name, experience),
                            languages=random.choice(self.LANGUAGES_OPTIONS),
                            is_available_online=True,
                            is_available_in_person=random.choice([True, False]),
                            price_per_visit_online=random.randint(50, 200) * 100,  # $50-$200 in cents
                            price_per_visit_in_person=random.randint(75, 250) * 100,  # $75-$250 in cents
                            currency='USD',
                            clinic_name=f"{last_name} Medical Center",
                            clinic_address=f"{random.randint(100, 9999)} Medical Plaza",
                            clinic_city=city,
                            clinic_state="CA",
                            clinic_country="USA",
                            clinic_postal_code=f"{random.randint(10000, 99999)}",
                            rating_average=round(random.uniform(4.0, 5.0), 2),
                            rating_count=random.randint(10, 150),
                            total_appointments=random.randint(50, 500),
                            is_accepting_patients=random.choice([True, True, True, False]),  # 75% accepting
                            is_featured=random.choice([True, False, False, False])  # 25% featured
                        )

                        # Add category to doctor
                        doctor_profile.categories.add(category)

                        # Randomly add 1-2 more related categories (30% chance)
                        if random.random() < 0.3:
                            other_categories = categories.exclude(id=category.id).order_by('?')[:random.randint(1, 2)]
                            for other_cat in other_categories:
                                doctor_profile.categories.add(other_cat)

                        created_count += 1
                        self.stdout.write(self.style.SUCCESS(f'  ✓ Created: Dr. {first_name} {last_name} ({email})'))

                except Exception as e:
                    self.stdout.write(self.style.ERROR(f'  ✗ Error creating doctor: {str(e)}'))
                    continue

        self.stdout.write(self.style.SUCCESS(
            f'\n✓ Completed! Created: {created_count} doctors, Skipped: {skipped_count}'
        ))
        self.stdout.write(self.style.SUCCESS(
            f'Total doctors in database: {DoctorProfile.objects.count()}'
        ))
