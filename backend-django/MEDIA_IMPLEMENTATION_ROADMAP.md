# Media Support Implementation Roadmap

## Overview
Add support for voice, video, images, and documents in the chat system.

## Phase 1: File Storage Setup

### 1.1 Choose Storage Backend
**Options:**
- **Local Storage** (Development/Small scale)
  - Use Django's `MEDIA_ROOT` and `MEDIA_URL`
  - Pros: Simple, no external dependencies
  - Cons: Not scalable, no CDN support

- **AWS S3** (Production - Recommended)
  - Use `django-storages` + `boto3`
  - Pros: Scalable, CDN support, reliable
  - Cons: Costs money, requires AWS setup

- **MinIO** (Self-hosted S3-compatible)
  - Open source, S3-compatible API
  - Pros: Free, self-hosted, S3-compatible
  - Cons: Requires server setup

**Recommendation:** Start with local storage, migrate to S3/MinIO for production.

### 1.2 Install Dependencies
```bash
# For local storage (already included in Django)
# No additional packages needed

# For AWS S3
pip install django-storages boto3

# For image processing
pip install Pillow

# For video thumbnails (optional)
pip install ffmpeg-python
```

### 1.3 Configure Settings
```python
# settings.py

# Media files
MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

# For S3 (when ready)
# AWS_ACCESS_KEY_ID = env('AWS_ACCESS_KEY_ID')
# AWS_SECRET_ACCESS_KEY = env('AWS_SECRET_ACCESS_KEY')
# AWS_STORAGE_BUCKET_NAME = env('AWS_STORAGE_BUCKET_NAME')
# AWS_S3_REGION_NAME = 'us-east-1'
# DEFAULT_FILE_STORAGE = 'storages.backends.s3boto3.S3Boto3Storage'

# File upload limits
DATA_UPLOAD_MAX_MEMORY_SIZE = 10 * 1024 * 1024  # 10MB
FILE_UPLOAD_MAX_MEMORY_SIZE = 10 * 1024 * 1024  # 10MB

# Allowed file types
ALLOWED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp']
ALLOWED_VIDEO_EXTENSIONS = ['.mp4', '.webm', '.mov']
ALLOWED_AUDIO_EXTENSIONS = ['.mp3', '.wav', '.ogg', '.m4a', '.webm']
ALLOWED_DOCUMENT_EXTENSIONS = ['.pdf', '.doc', '.docx', '.txt', '.xls', '.xlsx']

MAX_FILE_SIZE = {
    'image': 5 * 1024 * 1024,      # 5MB
    'video': 50 * 1024 * 1024,     # 50MB
    'audio': 10 * 1024 * 1024,     # 10MB
    'document': 10 * 1024 * 1024,  # 10MB
}
```

---

## Phase 2: Backend API Endpoints

### 2.1 Create File Upload Endpoint
**File:** `chat/views.py`

```python
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions
from rest_framework.parsers import MultiPartParser, FormParser
from django.core.files.storage import default_storage
from django.conf import settings
import os
import uuid

class FileUploadView(APIView):
    """Upload files for chat messages"""

    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        file_obj = request.FILES.get('file')
        file_type = request.data.get('type')  # 'image', 'video', 'audio', 'document'

        if not file_obj:
            return Response({'error': 'No file provided'}, status=400)

        # Validate file type
        ext = os.path.splitext(file_obj.name)[1].lower()
        if not self.is_valid_file(ext, file_type):
            return Response({'error': 'Invalid file type'}, status=400)

        # Validate file size
        if file_obj.size > settings.MAX_FILE_SIZE.get(file_type, 10 * 1024 * 1024):
            return Response({'error': 'File too large'}, status=400)

        # Generate unique filename
        filename = f"{uuid.uuid4()}{ext}"
        file_path = f"chat/{file_type}s/{filename}"

        # Save file
        saved_path = default_storage.save(file_path, file_obj)
        file_url = request.build_absolute_uri(default_storage.url(saved_path))

        return Response({
            'url': file_url,
            'filename': file_obj.name,
            'size': file_obj.size,
            'type': file_type
        })

    def is_valid_file(self, ext, file_type):
        valid_extensions = {
            'image': settings.ALLOWED_IMAGE_EXTENSIONS,
            'video': settings.ALLOWED_VIDEO_EXTENSIONS,
            'audio': settings.ALLOWED_AUDIO_EXTENSIONS,
            'document': settings.ALLOWED_DOCUMENT_EXTENSIONS,
        }
        return ext in valid_extensions.get(file_type, [])
```

### 2.2 Add URL Route
**File:** `chat/urls.py`

```python
from django.urls import path
from .views import FileUploadView

urlpatterns = [
    # ... existing patterns
    path('upload/', FileUploadView.as_view(), name='file-upload'),
]
```

### 2.3 Serve Media Files (Development)
**File:** `televisitBackend/urls.py`

```python
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    # ... your patterns
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
```

---

## Phase 3: Update Message Model

The Message model already supports attachments! Just need to update usage:

**Current fields (already exist):**
- `message_type`: 'text', 'image', 'file', 'system'
- `attachment_url`: URL to the file
- `attachment_name`: Original filename
- `attachment_size`: File size in bytes

**Add new message types:**

```python
# chat/models.py - Update MESSAGE_TYPE_CHOICES

MESSAGE_TYPE_CHOICES = [
    ('text', 'Text'),
    ('image', 'Image'),
    ('video', 'Video'),
    ('audio', 'Audio/Voice'),
    ('document', 'Document'),
    ('file', 'File'),  # Generic file
    ('system', 'System'),
]
```

---

## Phase 4: WebSocket Message Handling

The WebSocket consumer already handles attachments! Just ensure frontend sends:

```python
# consumers.py - handle_chat_message already works!
# Frontend should send:
{
    "type": "chat_message",
    "content": "Check out this image!",  # Can be empty for media-only
    "message_type": "image",  # or 'video', 'audio', 'document'
    "attachment_url": "https://...",
    "attachment_name": "photo.jpg"
}
```

---

## Phase 5: Security & Validation

### 5.1 File Validation
- ✅ Check file extension
- ✅ Check file size
- ✅ Verify file content (magic bytes)
- ✅ Scan for malware (optional, use ClamAV)

### 5.2 Access Control
- Only conversation participants can upload
- Generate signed URLs for downloads (S3)
- Set appropriate CORS headers

### 5.3 Create File Validator Utility
**File:** `chat/utils.py`

```python
import magic
from django.conf import settings

def validate_file_content(file_obj, expected_type):
    """Validate file content matches expected type"""
    mime = magic.from_buffer(file_obj.read(1024), mime=True)
    file_obj.seek(0)  # Reset file pointer

    type_map = {
        'image': ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
        'video': ['video/mp4', 'video/webm', 'video/quicktime'],
        'audio': ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm'],
        'document': ['application/pdf', 'application/msword', 'text/plain'],
    }

    return mime in type_map.get(expected_type, [])
```

---

## Phase 6: Optimization (Future)

### 6.1 Image Processing
```python
# Generate thumbnails for images
from PIL import Image

def create_thumbnail(image_path, size=(300, 300)):
    img = Image.open(image_path)
    img.thumbnail(size)
    thumb_path = f"{image_path}_thumb.jpg"
    img.save(thumb_path, "JPEG")
    return thumb_path
```

### 6.2 Video Processing
```python
# Generate video thumbnails
import ffmpeg

def generate_video_thumbnail(video_path):
    thumb_path = f"{video_path}_thumb.jpg"
    ffmpeg.input(video_path, ss=1).output(thumb_path, vframes=1).run()
    return thumb_path
```

### 6.3 Audio Processing
```python
# Convert audio to web-friendly format
def convert_audio_to_web(audio_path):
    output = f"{audio_path}.webm"
    ffmpeg.input(audio_path).output(output, codec='libopus').run()
    return output
```

---

## Phase 7: Database Migrations

If you added new message types, run migration:

```bash
python manage.py makemigrations chat
python manage.py migrate chat
```

---

## Testing Checklist

### Backend Tests
- [ ] File upload endpoint works
- [ ] File validation (type, size)
- [ ] Files are saved correctly
- [ ] URLs are generated correctly
- [ ] WebSocket receives file messages
- [ ] Messages are saved with attachments
- [ ] Only participants can access files

### Integration Tests
- [ ] Upload image → Send in chat → Appears correctly
- [ ] Upload video → Send in chat → Playable
- [ ] Upload audio → Send in chat → Playable
- [ ] Upload document → Send in chat → Downloadable
- [ ] Large files are rejected
- [ ] Invalid file types are rejected

---

## Production Considerations

### 1. Storage
- Migrate to S3/MinIO for scalability
- Set up CDN (CloudFront) for faster delivery
- Implement file expiration policies

### 2. Security
- Implement virus scanning
- Rate limiting on uploads
- Signed URLs for private files

### 3. Performance
- Generate thumbnails asynchronously (Celery)
- Compress images/videos before upload
- Lazy load media in chat

### 4. Monitoring
- Track storage usage
- Monitor upload failures
- Log file access patterns

---

## Estimated Timeline

| Phase | Estimated Time |
|-------|---------------|
| Phase 1: Storage Setup | 2-4 hours |
| Phase 2: API Endpoints | 3-5 hours |
| Phase 3: Model Updates | 1 hour |
| Phase 4: WebSocket | 1-2 hours |
| Phase 5: Security | 4-6 hours |
| Phase 6: Optimization | 6-10 hours |
| Testing | 4-6 hours |
| **Total** | **21-34 hours** |

---

## Quick Start (Minimal Implementation)

For a basic working version (images only):

1. Add file upload endpoint (Phase 2.1)
2. Configure MEDIA_ROOT/MEDIA_URL (Phase 1.3)
3. Update frontend to upload files
4. Send attachment_url via WebSocket
5. Display images in chat

**Time: ~4-6 hours**

---

## Resources

- Django File Uploads: https://docs.djangoproject.com/en/5.0/topics/http/file-uploads/
- django-storages (S3): https://django-storages.readthedocs.io/
- Pillow (Image Processing): https://pillow.readthedocs.io/
- FFmpeg Python: https://github.com/kkroening/ffmpeg-python
