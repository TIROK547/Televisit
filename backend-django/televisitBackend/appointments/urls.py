from django.urls import path
from .views import (
    CreateAppointmentView, MyAppointmentsView, AppointmentDetailView,
    CancelAppointmentView, RescheduleAppointmentView,
    ConfirmAppointmentView, CompleteAppointmentView,
    EmergencyBookingView, EmergencyBookingDetailView, BookEmergencySlotView,
    SymptomSearchView, AIDiseasePredictionView,
    appointment_stats
)

app_name = 'appointments'

urlpatterns = [
    # Regular Appointments
    path('appointments/', CreateAppointmentView.as_view(), name='create_appointment'),
    path('appointments/my/', MyAppointmentsView.as_view(), name='my_appointments'),
    path('appointments/stats/', appointment_stats, name='appointment_stats'),
    path('appointments/<uuid:pk>/', AppointmentDetailView.as_view(), name='appointment_detail'),
    path('appointments/<uuid:pk>/cancel/', CancelAppointmentView.as_view(), name='cancel_appointment'),
    path('appointments/<uuid:pk>/reschedule/', RescheduleAppointmentView.as_view(), name='reschedule_appointment'),
    path('appointments/<uuid:pk>/confirm/', ConfirmAppointmentView.as_view(), name='confirm_appointment'),
    path('appointments/<uuid:pk>/complete/', CompleteAppointmentView.as_view(), name='complete_appointment'),

    # Emergency Booking
    path('appointments/emergency/', EmergencyBookingView.as_view(), name='emergency_booking'),
    path('appointments/emergency/<uuid:pk>/', EmergencyBookingDetailView.as_view(), name='emergency_booking_detail'),
    path('appointments/emergency/<uuid:emergency_id>/book/', BookEmergencySlotView.as_view(),
         name='book_emergency_slot'),

    # AI-Assisted Booking
    path('appointments/symptoms/search/', SymptomSearchView.as_view(), name='symptom_search'),
    path('appointments/ai-predict/', AIDiseasePredictionView.as_view(), name='ai_disease_prediction'),
]