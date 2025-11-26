from django.urls import path
from .views import (
    CategoryListView, CategoryDetailView,
    DoctorListView, DoctorDetailView, MyDoctorProfileView,
    DoctorAvailabilityView, CreateScheduleSlotsView, MyScheduleSlotsView,
    UpdateScheduleSlotView, FeaturedDoctorsView, DoctorsByCategoryView,
    doctor_stats
)

app_name = 'doctors'

urlpatterns = [
    # Categories
    path('categories/', CategoryListView.as_view(), name='category_list'),
    path('categories/<slug:slug>/', CategoryDetailView.as_view(), name='category_detail'),

    # Doctors
    path('doctors/', DoctorListView.as_view(), name='doctor_list'),
    path('doctors/featured/', FeaturedDoctorsView.as_view(), name='featured_doctors'),
    path('doctors/stats/', doctor_stats, name='doctor_stats'),
    path('doctors/me/', MyDoctorProfileView.as_view(), name='my_doctor_profile'),
    path('doctors/category/<slug:category_slug>/', DoctorsByCategoryView.as_view(), name='doctors_by_category'),
    path('doctors/<uuid:pk>/', DoctorDetailView.as_view(), name='doctor_detail'),
    path('doctors/<uuid:pk>/availability/', DoctorAvailabilityView.as_view(), name='doctor_availability'),

    # Schedule Slots
    path('doctors/schedule/create/', CreateScheduleSlotsView.as_view(), name='create_schedule'),
    path('doctors/schedule/my-slots/', MyScheduleSlotsView.as_view(), name='my_schedule_slots'),
    path('doctors/schedule/<uuid:pk>/', UpdateScheduleSlotView.as_view(), name='update_schedule_slot'),
]