# File Upload Implementation - Status & TODOs

## 📊 Current Status

**Progress: 85% Complete** ✅

Most of the backend infrastructure is implemented and working. Only a few items remain before testing.

---

## ✅ Completed Items

### 1. **FileUploadView Implementation** ✅
- **File:** `/backend-django/televisitBackend/chat/views.py` (lines 309-363)
- File upload API endpoint created
- Proper authentication (IsAuthenticated)
- MultiPartParser configured for file uploads
- Error handling with try-catch
- Using REST Framework status constants

### 2. **Django Settings Configuration** ✅
- **File:** `/backend-django/televisitBackend/televisitBackend/settings.py`
- `MEDIA_URL = 'media/'` (line 119)
- `MEDIA_ROOT = BASE_DIR / 'media'` (line 120)
- File size limits configured (20MB default)
- Extension lists configured:
  - `ALLOWED_IMAGE_EXTENSIONS` (line 125)
  - `ALLOWED_VIDEO_EXTENSIONS` (line 126)
  - `ALLOWED_AUDIO_EXTENSIONS` (line 127)
  - `ALLOWED_DOCUMENT_EXTENSIONS` (line 128)
- `MAX_FILE_SIZE` dictionary (lines 130-135)

### 3. **URL Configuration** ✅
- **File:** `/backend-django/televisitBackend/chat/urls.py`
- Upload route added: `path('upload/', FileUploadView.as_view(), name='file-upload')` (line 11)
- Full endpoint: `POST /api/v1/chat/upload/`

### 4. **Media URL Serving** ✅
- **File:** `/backend-django/televisitBackend/televisitBackend/urls.py`
- Media serving configured for development (lines 32-33)
- Files will be accessible at `http://localhost:8000/media/...`

### 5. **Code Quality Fixes** ✅
- Fixed `os.path.splitext` typo
- Added file and file_type validation
- Proper validation order (check existence first)
- Using status constants (status.HTTP_400_BAD_REQUEST, etc.)
- Error handling for file save operations

---

## ⚠️ Critical Issue: MIME Type Validation Bug

### **Location:** `chat/views.py` line 329

```python
mime_type, encoding = mimetypes.guess_type(file_obj.name)  # Returns "image/jpeg"

if mime_type != file_type:  # ❌ BUG: Compares "image/jpeg" != "image"
    return Response({'error': 'wrong file type provided'}, status=status.HTTP_400_BAD_REQUEST)
```

### **Problem:**
This validation will **reject ALL files** because:
- `mime_type` returns the full MIME type: `"image/jpeg"`, `"video/mp4"`, etc.
- `file_type` is the category: `"image"`, `"video"`, etc.
- The comparison `"image/jpeg" != "image"` is always `True`
- Result: All file uploads will fail with "wrong file type provided"

### **Solution Options:**

#### **Option 1: Quick Fix (Recommended for now)**
Remove lines 327-330 completely. The extension check on line 332 is sufficient.

```python
# Just delete these 4 lines:
# mime_type, encoding = mimetypes.guess_type(file_obj.name)
#
# if mime_type != file_type:
#     return Response({'error': 'wrong file type provided'}, status=status.HTTP_400_BAD_REQUEST)
```

#### **Option 2: Fix the Comparison**
```python
mime_type, _ = mimetypes.guess_type(file_obj.name)
if mime_type and not mime_type.startswith(file_type + '/'):
    return Response({'error': 'Wrong file type provided'}, status=status.HTTP_400_BAD_REQUEST)
```

#### **Option 3: Proper MIME Validation (Best Practice)**
Add to `settings.py`:
```python
ALLOWED_MIME_TYPES = {
    'image': ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp'],
    'video': ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo'],
    'audio': ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm', 'audio/mp4'],
    'document': [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ],
}
```

Then in `views.py`:
```python
mime_type, _ = mimetypes.guess_type(file_obj.name)
allowed_mimes = settings.ALLOWED_MIME_TYPES.get(file_type, [])
if mime_type and mime_type not in allowed_mimes:
    return Response(
        {'error': f'Invalid MIME type. Allowed: {", ".join(allowed_mimes)}'},
        status=status.HTTP_400_BAD_REQUEST
    )
```

---

## 📋 Remaining TODOs

### **Priority 1: Critical (Must Do)**

#### ✅ **TODO 1: Fix MIME Type Validation Bug**
- **File:** `chat/views.py` line 329
- **Action:** Use one of the three solution options above
- **Time:** 5 minutes
- **Why Critical:** Upload endpoint will reject all files until fixed

#### ✅ **TODO 2: Create Media Directory Structure**
```bash
cd /home/tirok547/Code/TeleVisit24/backend-django/televisitBackend

# Create directories
mkdir -p media/chat/images
mkdir -p media/chat/videos
mkdir -p media/chat/audios
mkdir -p media/chat/documents

# Set permissions
chmod -R 755 media/
```
- **Time:** 2 minutes
- **Why Critical:** File uploads will fail without these directories

---

### **Priority 2: High (Before Testing)**

#### ✅ **TODO 3: Verify Message Model Has All Types**
- **File:** `chat/models.py`
- **Action:** Check that `MESSAGE_TYPE_CHOICES` includes:
  ```python
  ('image', 'Image'),
  ('video', 'Video'),
  ('audio', 'Audio/Voice'),
  ('document', 'Document'),
  ```
- **If missing:** Add them and run migration:
  ```bash
  python manage.py makemigrations chat
  python manage.py migrate chat
  ```
- **Time:** 5-10 minutes

#### ✅ **TODO 4: Install Optional Dependencies**
```bash
# Activate virtual environment
cd /home/tirok547/Code/TeleVisit24/backend-django/televisitBackend
source bin/activate

# Install Pillow (for image processing)
pip install Pillow

# Optional: python-magic (for better file validation)
pip install python-magic
```
- **Time:** 5 minutes
- **Note:** Not strictly required for basic upload, but useful for production

---

### **Priority 3: Testing**

#### ✅ **TODO 5: Test Backend Upload Endpoint**

**Step 1:** Start the Django server
```bash
cd /home/tirok547/Code/TeleVisit24/backend-django/televisitBackend
source bin/activate
daphne -b 0.0.0.0 -p 8000 televisitBackend.asgi:application
```

**Step 2:** Get your access token
- Login via frontend, or
- Check browser localStorage for `access_token`, or
- Use Django admin to get token

**Step 3:** Test with cURL
```bash
# Test image upload
curl -X POST http://localhost:8000/api/v1/chat/upload/ \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN_HERE" \
  -F "file=@/path/to/test/image.jpg" \
  -F "type=image"

# Expected success response:
# {
#   "url": "http://localhost:8000/media/chat/images/abc-123-xyz.jpg",
#   "filename": "image.jpg",
#   "size": 123456,
#   "type": "image"
# }
```

**Step 4:** Test error cases
```bash
# Test without file (should fail)
curl -X POST http://localhost:8000/api/v1/chat/upload/ \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "type=image"
# Expected: {"error": "No file provided"}

# Test without type (should fail)
curl -X POST http://localhost:8000/api/v1/chat/upload/ \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@test.jpg"
# Expected: {"error": "No file type provided"}

# Test wrong extension (should fail)
curl -X POST http://localhost:8000/api/v1/chat/upload/ \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@file.exe" \
  -F "type=image"
# Expected: {"error": "Invalid file type"}
```

**Alternative: Test with Postman**
1. Create POST request to `http://localhost:8000/api/v1/chat/upload/`
2. Add header: `Authorization: Bearer YOUR_TOKEN`
3. Body → form-data:
   - Key: `file` (type: File) → Select a test image
   - Key: `type` (type: Text) → Value: `image`
4. Send request
5. Verify you get back URL, filename, size, type

- **Time:** 15-20 minutes

---

### **Priority 4: Frontend Integration**

#### ✅ **TODO 6: Update Frontend Upload Logic**

**File:** `/frontend/src/pages/Chat.tsx` (around line 257-285)

**Current code has TODO:**
```typescript
// TODO: Upload files to server
console.log('Files selected:', files.length, fileType);
alert(`File upload will be implemented in backend.\nSelected: ${files.length} file(s)`);
```

**Replace with actual upload:**
```typescript
const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>, fileType: string) => {
  const files = Array.from(event.target.files || []);
  if (files.length === 0) return;

  setSelectedFiles(prev => [...prev, ...files]);
  setShowAttachmentMenu(false);
  setUploadingFile(true);

  // Upload each file to backend
  const uploadedFiles: Array<{url: string, name: string, type: string}> = [];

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
      uploadedFiles.push({
        url: data.url,
        name: data.filename,
        type: data.type,
      });

      // Update progress
      setUploadProgress(((i + 1) / files.length) * 100);

      // Create preview for images
      if (fileType === 'image') {
        const reader = new FileReader();
        reader.onloadend = () => {
          setFilePreviews(prev => [...prev, reader.result as string]);
        };
        reader.readAsDataURL(file);
      }

    } catch (error: any) {
      console.error('Upload error:', error);
      alert(`Failed to upload ${file.name}: ${error.message}`);
      setUploadingFile(false);
      setUploadProgress(0);
      return;
    }
  }

  setUploadingFile(false);
  setUploadProgress(0);

  // Store uploaded files info for sending
  // TODO: Store uploadedFiles in state to send via WebSocket when user clicks send
  console.log('Uploaded files:', uploadedFiles);
};
```

**Also update `handleSendMessage`:**
```typescript
// When sending, include attachment info in WebSocket message
if (uploadedFiles.length > 0) {
  uploadedFiles.forEach(file => {
    sendWSMessage(content, file.type, file.url, file.name);
  });
}
```

- **Time:** 30-45 minutes

---

#### ✅ **TODO 7: Test End-to-End File Sending**

**Complete workflow test:**

1. **Start Backend:**
   ```bash
   cd backend-django/televisitBackend
   source bin/activate
   daphne -b 0.0.0.0 -p 8000 televisitBackend.asgi:application
   ```

2. **Start Frontend:**
   ```bash
   cd frontend
   npm run dev
   ```

3. **Test Flow:**
   - Login as a user
   - Open an active chat conversation
   - Click attachment button (📎)
   - Select "Image"
   - Choose an image file
   - Verify file preview appears
   - Type optional message text
   - Click Send button
   - **Expected Result:**
     - File uploads to backend (check network tab)
     - Message appears in chat with image
     - Other user can see the image
     - Clicking image opens it in new tab

4. **Test All File Types:**
   - ✅ Image (.jpg, .png, .gif)
   - ✅ Video (.mp4)
   - ✅ Document (.pdf, .txt)
   - ✅ Voice message (when implemented)

5. **Test Error Cases:**
   - ✅ File too large (>15MB for image)
   - ✅ Wrong file type (.exe, .zip)
   - ✅ No internet connection
   - ✅ Invalid auth token

- **Time:** 30-45 minutes

---

## 🔧 Quick Start Commands

### **Fix & Setup (Run these in order)**

```bash
# 1. Navigate to backend
cd /home/tirok547/Code/TeleVisit24/backend-django/televisitBackend

# 2. Activate virtual environment
source bin/activate

# 3. Create media directories
mkdir -p media/chat/images media/chat/videos media/chat/audios media/chat/documents
chmod -R 755 media/

# 4. Install dependencies (optional but recommended)
pip install Pillow

# 5. Check migrations (if Message model updated)
python manage.py makemigrations chat
python manage.py migrate chat

# 6. Start server
daphne -b 0.0.0.0 -p 8000 televisitBackend.asgi:application
```

### **Test Upload (In new terminal)**

```bash
# Replace YOUR_TOKEN with actual token from localStorage
curl -X POST http://localhost:8000/api/v1/chat/upload/ \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@/path/to/test.jpg" \
  -F "type=image"
```

---

## 📁 Files Summary

### **Backend Files Modified/Created:**

1. ✅ `chat/views.py` - FileUploadView implementation
2. ✅ `chat/urls.py` - Upload route added
3. ✅ `televisitBackend/settings.py` - Media & file configuration
4. ✅ `televisitBackend/urls.py` - Media URL serving
5. ⏳ `media/` directory - Needs to be created

### **Frontend Files to Update:**

1. ⏳ `frontend/src/pages/Chat.tsx` - Update handleFileSelect with actual upload logic

---

## 🎯 API Endpoint Documentation

### **POST /api/v1/chat/upload/**

Upload a file for chat messages.

**Authentication:** Required (Bearer token)

**Content-Type:** `multipart/form-data`

**Request Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `file` | File | Yes | The file to upload |
| `type` | String | Yes | File type: `image`, `video`, `audio`, or `document` |

**Response (Success - 200 OK):**
```json
{
  "url": "http://localhost:8000/media/chat/images/abc-123.jpg",
  "filename": "my-photo.jpg",
  "size": 245678,
  "type": "image"
}
```

**Response (Error - 400 Bad Request):**
```json
{
  "error": "No file provided"
}
```

```json
{
  "error": "File too large"
}
```

```json
{
  "error": "Invalid file type"
}
```

**File Size Limits:**
- Image: 15MB
- Video: 50MB
- Audio: 20MB
- Document: 30MB

**Allowed Extensions:**
- Image: `.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`
- Video: `.mp4`, `.webm`, `.mov`
- Audio: `.mp3`, `.wav`, `.ogg`, `.m4a`, `.webm`
- Document: `.pdf`, `.doc`, `.docx`, `.txt`, `.xls`, `.xlsx`

---

## ⚡ Troubleshooting

### **Issue: "No such file or directory: media/chat/images"**
**Solution:** Run `mkdir -p media/chat/{images,videos,audios,documents}`

### **Issue: "Permission denied"**
**Solution:** Run `chmod -R 755 media/`

### **Issue: "ModuleNotFoundError: No module named 'PIL'"**
**Solution:** Run `pip install Pillow`

### **Issue: All files rejected with "wrong file type provided"**
**Solution:** This is the MIME validation bug. Fix line 329 in views.py (see Critical Issue section)

### **Issue: "401 Unauthorized"**
**Solution:** Check that:
- Access token is valid
- Token is sent in header: `Authorization: Bearer YOUR_TOKEN`
- User is authenticated

### **Issue: CORS error in browser**
**Solution:** Verify `settings.py` has frontend URL in CORS_ALLOWED_ORIGINS

---

## 📊 Progress Tracker

- [x] Backend API endpoint implemented
- [x] Django settings configured
- [x] URL routes configured
- [x] Error handling added
- [ ] MIME validation bug fixed (CRITICAL)
- [ ] Media directories created
- [ ] Backend endpoint tested
- [ ] Frontend upload logic implemented
- [ ] End-to-end workflow tested

**Estimated time to complete: 2-3 hours**

---

## 🚀 Next Steps

1. **Fix the MIME validation bug** (5 min) - CRITICAL
2. **Create media directories** (2 min)
3. **Test backend with cURL** (15 min)
4. **Update frontend upload** (30 min)
5. **Test end-to-end** (30 min)

**After completion, the chat system will support:**
- ✅ Image uploads and display
- ✅ Video uploads with player
- ✅ Audio/voice messages with player
- ✅ Document uploads with download links
- ✅ Multiple file selection
- ✅ File preview before sending
- ✅ Secure file validation
- ✅ Proper error handling

---

**Last Updated:** 2025-12-03

**Status:** Ready for final fixes and testing 🎉
