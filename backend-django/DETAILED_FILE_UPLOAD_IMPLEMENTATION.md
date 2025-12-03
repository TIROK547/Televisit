# Detailed File Upload Implementation Roadmap
## Backend File Sending for Chat - Step-by-Step Guide

---

## Overview
This guide will walk you through implementing file upload functionality for the chat system, allowing users to send images, videos, audio, and documents.

**Estimated Total Time:** 6-8 hours (minimal working implementation)

---

## Prerequisites Checklist

Before starting, verify:
- [ ] Python 3.8+ installed
- [ ] Django project running successfully
- [ ] PostgreSQL database connected
- [ ] Redis running (for WebSocket)
- [ ] Frontend chat UI already implemented (✅ Complete)

---

## Phase 1: Install Required Dependencies

### Step 1.1: Install Python Packages

```bash
cd /home/tirok547/Code/TeleVisit24/backend-django/televisitBackend
source bin/activate  # Activate your virtual environment

# Install required packages
pip install Pillow==10.1.0  # For image processing
pip install python-magic==0.4.27  # For file type validation
pip install django-cors-headers==4.3.1  # If not already installed
```

### Step 1.2: Update requirements.txt

```bash
# Save installed packages
pip freeze > requirements.txt
```

**Time: 10 minutes**

---

## Phase 2: Configure Django Settings

### Step 2.1: Update settings.py

**File:** `/home/tirok547/Code/TeleVisit24/backend-django/televisitBackend/televisitBackend/settings.py`

**Action:** Add the following configurations at the end of the file (before any existing configurations if they exist):

```python
# ============================================
# MEDIA FILES CONFIGURATION
# ============================================

import os
from pathlib import Path

# Media files (user uploads)
MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

# Create media directory if it doesn't exist
MEDIA_ROOT.mkdir(exist_ok=True)

# File upload settings
FILE_UPLOAD_MAX_MEMORY_SIZE = 10 * 1024 * 1024  # 10MB - files larger than this go to disk
DATA_UPLOAD_MAX_MEMORY_SIZE = 10 * 1024 * 1024  # 10MB - max request size
FILE_UPLOAD_PERMISSIONS = 0o644  # Read/write for owner, read for others

# Allowed file extensions by type
ALLOWED_FILE_TYPES = {
    'image': {
        'extensions': ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'],
        'mime_types': ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp'],
        'max_size': 5 * 1024 * 1024,  # 5MB
    },
    'video': {
        'extensions': ['.mp4', '.webm', '.mov', '.avi'],
        'mime_types': ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo'],
        'max_size': 50 * 1024 * 1024,  # 50MB
    },
    'audio': {
        'extensions': ['.mp3', '.wav', '.ogg', '.m4a', '.webm'],
        'mime_types': ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4', 'audio/webm'],
        'max_size': 10 * 1024 * 1024,  # 10MB
    },
    'document': {
        'extensions': ['.pdf', '.doc', '.docx', '.txt', '.xls', '.xlsx', '.csv'],
        'mime_types': [
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'text/plain',
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'text/csv',
        ],
        'max_size': 10 * 1024 * 1024,  # 10MB
    },
}
```

**Time: 15 minutes**

---

## Phase 3: Create File Upload Utilities

### Step 3.1: Create utils.py for File Validation

**File:** `/home/tirok547/Code/TeleVisit24/backend-django/televisitBackend/chat/utils.py`

**Action:** Create this new file with the following content:

```python
"""
Utility functions for file handling in chat
"""
import os
import uuid
import magic
from django.conf import settings
from django.core.exceptions import ValidationError


def validate_file_type(file_obj, expected_type):
    """
    Validate file type matches expected type

    Args:
        file_obj: Django UploadedFile object
        expected_type: str ('image', 'video', 'audio', 'document')

    Returns:
        tuple: (is_valid: bool, error_message: str or None)
    """
    if expected_type not in settings.ALLOWED_FILE_TYPES:
        return False, f"Invalid file type: {expected_type}"

    allowed_config = settings.ALLOWED_FILE_TYPES[expected_type]

    # Check file extension
    file_ext = os.path.splitext(file_obj.name)[1].lower()
    if file_ext not in allowed_config['extensions']:
        return False, f"File extension {file_ext} not allowed for {expected_type}. Allowed: {', '.join(allowed_config['extensions'])}"

    # Check file size
    if file_obj.size > allowed_config['max_size']:
        max_size_mb = allowed_config['max_size'] / (1024 * 1024)
        return False, f"File too large. Maximum size for {expected_type}: {max_size_mb}MB"

    # Validate MIME type (magic bytes check)
    try:
        # Read first 2048 bytes for magic number check
        file_obj.seek(0)
        file_header = file_obj.read(2048)
        file_obj.seek(0)  # Reset file pointer

        mime = magic.from_buffer(file_header, mime=True)

        if mime not in allowed_config['mime_types']:
            return False, f"File content type {mime} not allowed for {expected_type}"
    except Exception as e:
        return False, f"Error validating file content: {str(e)}"

    return True, None


def generate_unique_filename(original_filename):
    """
    Generate a unique filename to prevent collisions

    Args:
        original_filename: str - Original uploaded filename

    Returns:
        str: Unique filename with original extension
    """
    ext = os.path.splitext(original_filename)[1].lower()
    unique_name = f"{uuid.uuid4()}{ext}"
    return unique_name


def get_file_upload_path(file_type, filename):
    """
    Generate upload path based on file type

    Args:
        file_type: str ('image', 'video', 'audio', 'document')
        filename: str - Unique filename

    Returns:
        str: Relative path for file storage
    """
    # Organize by type and date
    from datetime import datetime
    date_path = datetime.now().strftime('%Y/%m/%d')
    return f"chat/{file_type}s/{date_path}/{filename}"


def format_file_size(size_bytes):
    """
    Format file size in human-readable format

    Args:
        size_bytes: int - File size in bytes

    Returns:
        str: Formatted size (e.g., "1.5 MB")
    """
    for unit in ['B', 'KB', 'MB', 'GB']:
        if size_bytes < 1024.0:
            return f"{size_bytes:.2f} {unit}"
        size_bytes /= 1024.0
    return f"{size_bytes:.2f} TB"
```

**Time: 20 minutes**

---

## Phase 4: Create File Upload API Endpoint

### Step 4.1: Create FileUploadView in views.py

**File:** `/home/tirok547/Code/TeleVisit24/backend-django/televisitBackend/chat/views.py`

**Action:** Add the following import statements at the top of the file:

```python
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions
from rest_framework.parsers import MultiPartParser, FormParser
from django.core.files.storage import default_storage
from django.conf import settings
import os

from .utils import validate_file_type, generate_unique_filename, get_file_upload_path
```

**Then add this class at the end of the file:**

```python
class FileUploadView(APIView):
    """
    API endpoint for uploading files to chat

    POST /api/v1/chat/upload/

    Request:
        - file: File object (multipart/form-data)
        - type: string ('image', 'video', 'audio', 'document')

    Response:
        {
            "url": "https://example.com/media/chat/images/2025/01/15/abc123.jpg",
            "filename": "original_photo.jpg",
            "size": 245678,
            "type": "image"
        }
    """

    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        # Extract file and type from request
        file_obj = request.FILES.get('file')
        file_type = request.data.get('type', '').lower()

        # Validate inputs
        if not file_obj:
            return Response(
                {'error': 'No file provided'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not file_type:
            return Response(
                {'error': 'File type not specified'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if file_type not in settings.ALLOWED_FILE_TYPES:
            return Response(
                {'error': f'Invalid file type. Allowed types: {", ".join(settings.ALLOWED_FILE_TYPES.keys())}'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate file type and size
        is_valid, error_message = validate_file_type(file_obj, file_type)
        if not is_valid:
            return Response(
                {'error': error_message},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Generate unique filename
        unique_filename = generate_unique_filename(file_obj.name)

        # Get upload path
        file_path = get_file_upload_path(file_type, unique_filename)

        # Save file to storage
        try:
            saved_path = default_storage.save(file_path, file_obj)
            file_url = request.build_absolute_uri(default_storage.url(saved_path))

            return Response({
                'url': file_url,
                'filename': file_obj.name,
                'size': file_obj.size,
                'type': file_type,
            }, status=status.HTTP_201_CREATED)

        except Exception as e:
            return Response(
                {'error': f'Failed to save file: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
```

**Time: 25 minutes**

---

## Phase 5: Configure URL Routes

### Step 5.1: Add Upload URL to chat/urls.py

**File:** `/home/tirok547/Code/TeleVisit24/backend-django/televisitBackend/chat/urls.py`

**Action:** Find the existing `urlpatterns` list and add the upload route:

```python
from django.urls import path
from .views import (
    # ... existing imports
    FileUploadView,  # Add this import
)

urlpatterns = [
    # ... existing patterns
    path('upload/', FileUploadView.as_view(), name='chat-file-upload'),
]
```

**Time: 5 minutes**

### Step 5.2: Configure Media URL Serving (Development Only)

**File:** `/home/tirok547/Code/TeleVisit24/backend-django/televisitBackend/televisitBackend/urls.py`

**Action:** Add media URL configuration at the end of the file:

```python
from django.conf import settings
from django.conf.urls.static import static

# ... existing urlpatterns

# Serve media files in development
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
```

**Time: 5 minutes**

---

## Phase 6: Update Message Model (If Needed)

### Step 6.1: Check Current Message Model

**File:** `/home/tirok547/Code/TeleVisit24/backend-django/televisitBackend/chat/models.py`

**Action:** Find the `Message` model and verify it has these fields:

```python
class Message(models.Model):
    # ... existing fields

    MESSAGE_TYPE_CHOICES = [
        ('text', 'Text'),
        ('image', 'Image'),
        ('video', 'Video'),        # Add if missing
        ('audio', 'Audio/Voice'),  # Add if missing
        ('document', 'Document'),  # Add if missing
        ('file', 'File'),
        ('system', 'System'),
    ]

    message_type = models.CharField(max_length=20, choices=MESSAGE_TYPE_CHOICES, default='text')
    attachment_url = models.URLField(max_length=500, blank=True, null=True)
    attachment_name = models.CharField(max_length=255, blank=True)
    attachment_size = models.IntegerField(null=True, blank=True, help_text="File size in bytes")
```

**If you added new message types, run migration:**

```bash
python manage.py makemigrations chat
python manage.py migrate chat
```

**Time: 10 minutes (including migration)**

---

## Phase 7: Update WebSocket Consumer (Already Done!)

The WebSocket consumer in `/backend-django/televisitBackend/chat/consumers.py` already handles attachments correctly. No changes needed here.

**Verify lines 95-111 look like this:**

```python
async def handle_chat_message(self, data):
    """Handle chat message"""
    content = data.get('content', '').strip()

    message_type = data.get('message_type', 'text')
    attachment_url = data.get('attachment_url') or None
    attachment_name = data.get('attachment_name') or ''  # Important: default to empty string

    # Save message to database
    message = await self.create_message(
        content=content,
        message_type=message_type,
        attachment_url=attachment_url,
        attachment_name=attachment_name
    )
```

✅ This is already correct from previous fixes.

**Time: 5 minutes (verification only)**

---

## Phase 8: Create Media Directory Structure

### Step 8.1: Create Directory Structure

```bash
cd /home/tirok547/Code/TeleVisit24/backend-django/televisitBackend

# Create media directories
mkdir -p media/chat/images
mkdir -p media/chat/videos
mkdir -p media/chat/audios
mkdir -p media/chat/documents

# Set proper permissions
chmod -R 755 media/
```

### Step 8.2: Add .gitignore for Media Files

**File:** `/home/tirok547/Code/TeleVisit24/backend-django/televisitBackend/.gitignore`

**Action:** Add or append:

```
# Media files (user uploads)
media/
!media/.gitkeep
```

**Time: 5 minutes**

---

## Phase 9: Testing the Upload Endpoint

### Step 9.1: Test with cURL

First, make sure your Django server is running:

```bash
# Terminal 1: Start Daphne server
cd /home/tirok547/Code/TeleVisit24/backend-django/televisitBackend
source bin/activate
daphne -b 0.0.0.0 -p 8000 televisitBackend.asgi:application
```

Then test the upload endpoint:

```bash
# Terminal 2: Test upload
# Get your auth token first (replace with actual token)
TOKEN="your_access_token_here"

# Test image upload
curl -X POST http://localhost:8000/api/v1/chat/upload/ \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/path/to/test/image.jpg" \
  -F "type=image"

# Expected response:
# {
#   "url": "http://localhost:8000/media/chat/images/2025/01/15/abc-123.jpg",
#   "filename": "image.jpg",
#   "size": 123456,
#   "type": "image"
# }
```

### Step 9.2: Test Error Cases

```bash
# Test without file (should fail)
curl -X POST http://localhost:8000/api/v1/chat/upload/ \
  -H "Authorization: Bearer $TOKEN" \
  -F "type=image"
# Expected: {"error": "No file provided"}

# Test with wrong file type (e.g., .exe for image)
curl -X POST http://localhost:8000/api/v1/chat/upload/ \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/path/to/file.exe" \
  -F "type=image"
# Expected: {"error": "File extension .exe not allowed for image..."}

# Test file too large (create a 10MB+ file for image)
curl -X POST http://localhost:8000/api/v1/chat/upload/ \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/path/to/large_image.jpg" \
  -F "type=image"
# Expected: {"error": "File too large. Maximum size for image: 5.0MB"}
```

### Step 9.3: Test with Postman (Alternative)

1. **Open Postman**
2. **Create new POST request** to `http://localhost:8000/api/v1/chat/upload/`
3. **Add Authorization header:** `Bearer YOUR_TOKEN`
4. **Go to Body tab** → Select `form-data`
5. **Add fields:**
   - `file` (type: File) → Select a test image
   - `type` (type: Text) → Enter `image`
6. **Click Send**
7. **Verify response** contains `url`, `filename`, `size`, `type`

**Time: 20 minutes**

---

## Phase 10: Frontend Integration

### Step 10.1: Update Chat.tsx to Upload Files

**File:** `/home/tirok547/Code/TeleVisit24/frontend/src/pages/Chat.tsx`

**Action:** Replace the TODO in `handleFileSelect` (around line 282-284) with actual upload logic:

```typescript
// Replace this:
// TODO: Upload files to server
console.log('Files selected:', files.length, fileType);
alert(`File upload will be implemented in backend.\nSelected: ${files.length} file(s)`);

// With this:
const uploadFiles = async () => {
  setUploadingFile(true);
  const uploadedUrls: Array<{url: string, name: string, type: string}> = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', fileType);

    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('http://localhost:8000/api/v1/chat/upload/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Upload failed');
      }

      const data = await response.json();
      uploadedUrls.push({
        url: data.url,
        name: data.filename,
        type: data.type,
      });

      // Update progress
      setUploadProgress(((i + 1) / files.length) * 100);
    } catch (error) {
      console.error('Upload error:', error);
      alert(`Failed to upload ${file.name}: ${error.message}`);
      setUploadingFile(false);
      return;
    }
  }

  setUploadingFile(false);
  setUploadProgress(0);

  // Store uploaded files info for sending
  // You'll need to add state for this
  console.log('Uploaded files:', uploadedUrls);
};

uploadFiles();
```

### Step 10.2: Update handleSendMessage to Send Attachments

**Action:** Update the send handler (around line 202-207) to send attachment info via WebSocket:

```typescript
// TODO: If files are selected, upload them first, then send with attachment URLs
if (selectedFiles.length > 0) {
  console.log('Would upload files:', selectedFiles);
  // For now, just send text
  handleCancelAllFiles();
}

// Replace with:
// Files should already be uploaded in handleFileSelect
// Now send message with attachment info via WebSocket
// For each uploaded file, send a separate message
// (or modify to send multiple URLs - requires backend changes)
```

**Time: 30 minutes**

---

## Phase 11: Security Enhancements (Optional but Recommended)

### Step 11.1: Add Rate Limiting

**File:** `/home/tirok547/Code/TeleVisit24/backend-django/televisitBackend/chat/views.py`

**Action:** Add throttling to FileUploadView:

```python
from rest_framework.throttling import UserRateThrottle

class FileUploadRateThrottle(UserRateThrottle):
    rate = '10/minute'  # 10 uploads per minute per user

class FileUploadView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]
    throttle_classes = [FileUploadRateThrottle]  # Add this

    # ... rest of the code
```

### Step 11.2: Add File Virus Scanning (Production)

For production, consider integrating ClamAV:

```bash
# Install ClamAV
sudo apt-get install clamav clamav-daemon

# Install Python wrapper
pip install pyclamd
```

**Time: 15 minutes (optional)**

---

## Phase 12: Verification Checklist

### Before Marking Complete:

- [ ] Django settings.py has MEDIA_URL and MEDIA_ROOT configured
- [ ] utils.py created with validation functions
- [ ] FileUploadView created in views.py
- [ ] URL route added to chat/urls.py
- [ ] Media URL serving configured in main urls.py
- [ ] Media directories created with proper permissions
- [ ] Message model has all message types (video, audio, document)
- [ ] Tested upload endpoint with cURL or Postman
- [ ] Received successful response with file URL
- [ ] Can access uploaded file via browser (http://localhost:8000/media/...)
- [ ] Error handling works (wrong file type, too large, etc.)
- [ ] Frontend can upload files successfully
- [ ] WebSocket sends messages with attachments
- [ ] Messages display correctly in chat UI

---

## Phase 13: Production Deployment (Future)

When deploying to production:

1. **Use S3/MinIO for file storage** (not local filesystem)
2. **Configure CORS properly** for cross-origin uploads
3. **Use CDN** for media file delivery
4. **Implement virus scanning** (ClamAV)
5. **Set up backup** for media files
6. **Monitor storage usage** and set up alerts
7. **Implement file cleanup** for deleted conversations

---

## Common Issues and Solutions

### Issue 1: "ModuleNotFoundError: No module named 'magic'"

**Solution:**
```bash
# Install system library first
sudo apt-get install libmagic1

# Then install Python package
pip install python-magic
```

### Issue 2: "Permission denied" when saving files

**Solution:**
```bash
# Fix media directory permissions
chmod -R 755 media/
chown -R $USER:$USER media/
```

### Issue 3: 413 Request Entity Too Large (Nginx)

**Solution:** If using Nginx, update config:
```nginx
client_max_body_size 50M;
```

### Issue 4: Files not accessible via URL

**Solution:** Verify `urls.py` includes media static configuration for development.

---

## Summary

**Total Implementation Time:** 6-8 hours

**Key Files Created/Modified:**
1. ✅ `televisitBackend/settings.py` - Media configuration
2. ✅ `chat/utils.py` - File validation utilities (NEW)
3. ✅ `chat/views.py` - FileUploadView endpoint (NEW)
4. ✅ `chat/urls.py` - Upload route
5. ✅ `televisitBackend/urls.py` - Media serving
6. ✅ `frontend/src/pages/Chat.tsx` - Upload integration

**API Endpoint:**
```
POST /api/v1/chat/upload/
Authorization: Bearer <token>
Content-Type: multipart/form-data

Body:
  - file: <binary>
  - type: 'image' | 'video' | 'audio' | 'document'

Response:
{
  "url": "http://localhost:8000/media/chat/images/2025/01/15/abc123.jpg",
  "filename": "photo.jpg",
  "size": 245678,
  "type": "image"
}
```

**Next Steps After Implementation:**
1. Test thoroughly with different file types
2. Implement proper error handling in frontend
3. Add loading indicators during upload
4. Consider implementing thumbnail generation
5. Plan for production storage (S3/MinIO)

---

## Quick Start Command Summary

```bash
# 1. Install dependencies
pip install Pillow python-magic django-cors-headers

# 2. Create directories
mkdir -p media/chat/{images,videos,audios,documents}
chmod -R 755 media/

# 3. Create files (as detailed in phases above)
touch chat/utils.py

# 4. Run migrations if needed
python manage.py makemigrations chat
python manage.py migrate chat

# 5. Start server
daphne -b 0.0.0.0 -p 8000 televisitBackend.asgi:application

# 6. Test upload
curl -X POST http://localhost:8000/api/v1/chat/upload/ \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@test.jpg" \
  -F "type=image"
```

**Good luck with implementation! 🚀**
