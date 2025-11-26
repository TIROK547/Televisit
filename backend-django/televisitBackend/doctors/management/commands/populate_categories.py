from django.core.management.base import BaseCommand
from django.utils.text import slugify
from doctors.models import Category


class Command(BaseCommand):
    help = 'Populate medical categories/specialties'

    MEDICAL_FIELDS = [
        ("آلرژی و ایمنولوژی", "Allergy & Immunology", "🤧"),
        ("قلب و عروق", "Cardiology", "❤️"),
        ("پوست و مو", "Dermatology", "🧴"),
        ("غدد درون ریز", "Endocrinology", "⚡"),
        ("گوش و حلق و بینی", "ENT (Otolaryngology)", "👂"),
        ("گوارش", "Gastroenterology", "🫃"),
        ("زنان و زایمان", "Gynecology", "👶"),
        ("خون شناسی", "Hematology", "🩸"),
        ("بیماری های عفونی", "Infectious Diseases", "🦠"),
        ("نفرولوژی", "Nephrology", "🫘"),
        ("مغز و اعصاب", "Neurology", "🧠"),
        ("انکولوژی", "Oncology", "🎗️"),
        ("چشم پزشکی", "Ophthalmology", "👁️"),
        ("ارتوپدی", "Orthopedics", "🦴"),
        ("اطفال", "Pediatrics", "👶"),
        ("روانپزشکی", "Psychiatry", "🧘"),
        ("ریه", "Pulmonology", "🫁"),
        ("روماتولوژی", "Rheumatology", "🦴"),
        ("اورولوژی", "Urology", "💧"),
        ("داخلی", "Internal Medicine", "🏥"),
        ("جراحی عمومی", "General Surgery", "🔪"),
        ("کودکان", "Pediatrics", "👶"),
        ("زنان و زایمان", "Obstetrics & Gynecology", "🤰"),
        ("رادیولوژی", "Radiology", "📷"),
        ("بیهوشی", "Anesthesiology", "💉"),
        ("کلیه و فشار خون (نفرولوژی)", "Nephrology", "🫘"),
        ("خون و سرطان (هماتولوژی و انکولوژی)", "Hematology & Oncology", "🎗️"),
        ("عفونی", "Infectious Diseases", "🦠"),
        ("طب اورژانس", "Emergency Medicine", "🚑"),
        ("طب فیزیکی و توانبخشی", "Physical Medicine & Rehabilitation", "🏃"),
        ("پزشکی قانونی", "Forensic Medicine", "⚖️"),
        ("پزشکی ورزشی", "Sports Medicine", "⚽"),
        ("طب کار", "Occupational Medicine", "👷"),
        ("طب سنتی", "Traditional Medicine", "🌿"),
        ("ایمونولوژی بالینی", "Clinical Immunology", "🛡️"),
        ("جراحی مغز و اعصاب", "Neurosurgery", "🧠"),
        ("جراحی پلاستیک و ترمیمی", "Plastic & Reconstructive Surgery", "✨"),
        ("جراحی قلب", "Cardiac Surgery", "❤️"),
        ("جراحی قفسه سینه", "Thoracic Surgery", "🫁"),
        ("جراحی عروق", "Vascular Surgery", "🩸"),
        ("جراحی اطفال", "Pediatric Surgery", "👶"),
        ("جراحی دست", "Hand Surgery", "✋"),
        ("جراحی فک و صورت", "Oral & Maxillofacial Surgery", "😁"),
        ("جراحی کلیه و مجاری ادراری (اورولوژی)", "Urologic Surgery", "💧"),
        ("پرتودرمانی (رادیوتراپی)", "Radiation Therapy", "☢️"),
        ("پزشکی هسته‌ای", "Nuclear Medicine", "☢️"),
        ("پاتولوژی", "Pathology", "🔬"),
        ("میکروبیولوژی پزشکی", "Medical Microbiology", "🦠"),
        ("ژنتیک پزشکی", "Medical Genetics", "🧬"),
        ("طب سالمندان (گرونتولوژی)", "Geriatrics", "👴"),
        ("مراقبت‌های ویژه (ICU)", "Critical Care Medicine", "🏥"),
        ("آلرژی و ایمونولوژی", "Allergy & Immunology", "🤧"),
        ("کاردیولوژی مداخله‌ای", "Interventional Cardiology", "❤️"),
        ("نورولوژی کودکان", "Pediatric Neurology", "🧠"),
        ("گوارش کودکان", "Pediatric Gastroenterology", "🫃"),
        ("نوزادان (نئوناتولوژی)", "Neonatology", "👶"),
        ("درد (Pain Medicine)", "Pain Medicine", "💊"),
        ("آناتومی پاتولوژی", "Anatomic Pathology", "🔬"),
        ("پزشکی بازتوانی قلب", "Cardiac Rehabilitation", "❤️"),
        ("پزشکی خانواده", "Family Medicine", "👨‍👩‍👧‍👦"),
        ("پزشکی اجتماعی", "Social Medicine", "🏘️"),
        ("پزشکی خواب", "Sleep Medicine", "😴"),
        ("فولمونولوژی مداخله‌ای", "Interventional Pulmonology", "🫁"),
        ("اندوکرینولوژی کودکان", "Pediatric Endocrinology", "⚡"),
        ("جراحی چاقی و متابولیک", "Bariatric & Metabolic Surgery", "⚖️"),
        ("رادیولوژی مداخله‌ای", "Interventional Radiology", "📷"),
        ("آنکولوژی کودکان", "Pediatric Oncology", "🎗️"),
    ]

    def handle(self, *args, **options):
        created_count = 0
        updated_count = 0
        skipped_count = 0

        self.stdout.write(self.style.SUCCESS('Starting to populate medical categories...'))

        for order, (name_fa, name_en, icon) in enumerate(self.MEDICAL_FIELDS, start=1):
            slug = slugify(name_en)

            # Check if category already exists by slug
            try:
                category = Category.objects.get(slug=slug)
                # Update existing category
                category.name = name_en
                category.name_fa = name_fa
                category.icon = icon
                category.order = order
                category.is_active = True
                category.save()
                updated_count += 1
                self.stdout.write(self.style.WARNING(f'Updated: {name_en} ({name_fa})'))
            except Category.DoesNotExist:
                # Create new category
                Category.objects.create(
                    slug=slug,
                    name=name_en,
                    name_fa=name_fa,
                    icon=icon,
                    order=order,
                    is_active=True,
                    description=f'{name_en} specialist'
                )
                created_count += 1
                self.stdout.write(self.style.SUCCESS(f'Created: {name_en} ({name_fa})'))

        self.stdout.write(self.style.SUCCESS(
            f'\nCompleted! Created: {created_count}, Updated: {updated_count}, Total: {created_count + updated_count}'
        ))
