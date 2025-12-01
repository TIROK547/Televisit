from django.db.models.signals import post_save
from django.dispatch import receiver
from appointments.models import Appointment
from .models import Conversation, Message


@receiver(post_save, sender=Appointment)
def create_conversation_for_appointment(sender, instance, created, **kwargs):
    """
    Automatically create a conversation and send initial message when appointment is booked
    """
    if created and instance.status == 'pending':
        # Create or get conversation for this doctor-patient pair
        conversation, conv_created = Conversation.objects.get_or_create(
            doctor=instance.doctor,
            patient=instance.patient,
            defaults={
                'appointment': instance,
                'status': 'locked',
            }
        )

        # If conversation already exists, update it with the appointment
        if not conv_created and not conversation.appointment:
            conversation.appointment = instance
            conversation.status = 'locked'
            conversation.save(update_fields=['appointment', 'status'])

        # Create initial system message with patient symptoms
        symptoms_text = ""
        if instance.chief_complaint:
            symptoms_text = f"**Chief Complaint:** {instance.chief_complaint}\n\n"

        if instance.symptoms:
            symptoms_list = "\n".join([f"- {symptom}" for symptom in instance.symptoms])
            symptoms_text += f"**Symptoms:**\n{symptoms_list}\n\n"

        # Include AI triage info if available
        if instance.ai_recommended_category:
            symptoms_text += f"**AI Assessment:** {instance.ai_recommended_category}\n"
            if instance.ai_urgency_score:
                symptoms_text += f"**Urgency Score:** {instance.ai_urgency_score}/5\n"

        if not symptoms_text:
            symptoms_text = "Patient has booked an appointment."

        # Create initial message from patient
        initial_message = (
            f"New Appointment Scheduled\n\n"
            f"{symptoms_text}\n"
            f"**Appointment Time:** {instance.start_datetime.strftime('%B %d, %Y at %I:%M %p')}\n"
            f"**Type:** {instance.get_appointment_type_display()}\n\n"
            f"This chat will be unlocked 5 minutes before the appointment time."
        )

        Message.objects.create(
            conversation=conversation,
            sender=instance.patient,
            content=initial_message,
            message_type='system',
            is_read=False
        )


@receiver(post_save, sender=Appointment)
def update_conversation_on_appointment_status(sender, instance, **kwargs):
    """
    Update conversation status when appointment status changes
    """
    try:
        conversations = Conversation.objects.filter(
            doctor=instance.doctor,
            patient=instance.patient,
            appointment=instance
        )

        for conversation in conversations:
            # If appointment is confirmed and time has arrived, unlock chat
            if instance.status == 'confirmed' and conversation.status == 'locked':
                conversation.unlock_chat()

            # If appointment is completed, create a system message
            elif instance.status == 'completed' and conversation.status != 'ended':
                Message.objects.create(
                    conversation=conversation,
                    sender=instance.doctor,
                    content="**Appointment Completed**\n\nThank you for your visit. The doctor will now provide the diagnosis.",
                    message_type='system',
                    is_read=False
                )

            # If appointment is cancelled, notify in chat
            elif instance.status in ['cancelled_by_patient', 'cancelled_by_doctor']:
                cancelled_by = 'patient' if 'patient' in instance.status else 'doctor'
                Message.objects.create(
                    conversation=conversation,
                    sender=instance.patient if cancelled_by == 'patient' else instance.doctor,
                    content=f"**Appointment Cancelled**\n\nThis appointment was cancelled by the {cancelled_by}.\n\nReason: {instance.cancellation_reason or 'Not specified'}",
                    message_type='system',
                    is_read=False
                )
                conversation.status = 'archived'
                conversation.save(update_fields=['status'])

    except Conversation.DoesNotExist:
        pass
