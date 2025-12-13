# Chat System Bug Report

Generated: 2025-12-06

## 🔴 Critical Issues

### 1. **Missing message validation in WebSocket consumer**
**Location:** `backend-django/televisitBackend/chat/consumers.py:130-156`

The `handle_chat_message` function doesn't validate that the conversation is in a valid state before creating messages. Users could potentially send messages to locked or ended conversations via WebSocket, bypassing frontend checks.

**Fix:** Add conversation status check before creating message:
```python
conversation = await self.get_conversation()
if not await self.can_send_message(conversation):
    await self.send(text_data=json.dumps({
        'type': 'error',
        'message': 'Cannot send messages to this conversation'
    }))
    return
```

### 2. **Race condition in conversation creation**
**Location:** `backend-django/televisitBackend/chat/signals.py:14-21`

The signal creates conversations without proper database-level locking. If two appointments are created simultaneously for the same doctor-patient pair, it could violate the unique constraint or cause race conditions.

**Fix:** Use `get_or_create` with `select_for_update()` or handle IntegrityError properly.

### 3. **Missing transaction in end_chat**
**Location:** `backend-django/televisitBackend/chat/views.py:165-220`

The `end_chat` action creates a system message and updates conversation status without atomic transaction. If message creation fails, the conversation could be in an inconsistent state.

**Fix:** Wrap in `transaction.atomic()`.

---

## 🟡 High Priority Issues

### 4. **Duplicate messages from WebSocket**
**Location:** `frontend/src/pages/Chat.tsx:71-74`

When a message arrives via WebSocket, it's appended without checking if it already exists. If a message arrives both via WebSocket and via a refresh, duplicates will appear.

**Fix:** Check if message ID already exists before adding:
```typescript
onMessage: (message) => {
  setMessages((prev) => {
    if (prev.some(m => m.id === message.id)) return prev;
    return [...prev, message];
  });
  scrollToBottom();
},
```

### 5. **WebSocket dependency loop**
**Location:** `frontend/src/hooks/useChatWebSocket.ts:246-252`

The useEffect includes `connect` and `disconnect` in dependencies, which are recreated on every render, potentially causing reconnection loops.

**Fix:** Remove from dependencies since they use `useCallback` with stable deps.

### 6. **Missing WebSocket broadcast for unlock**
**Location:** `backend-django/televisitBackend/chat/views.py:227-239`

When a conversation is unlocked via `check_unlock`, it doesn't broadcast the status change to connected WebSocket clients. Users must refresh to see the unlock.

**Fix:** Add channel layer broadcast similar to `end_chat`.

### 7. **Inefficient unread count query (N+1)**
**Location:** `backend-django/televisitBackend/chat/views.py:256-258`

The unread count endpoint iterates through conversations and calls `get_unread_count()` on each, causing N+1 database queries.

**Fix:** Use aggregated query:
```python
total_unread = Message.objects.filter(
    conversation__in=conversations,
    is_read=False,
    is_deleted=False
).exclude(sender=user).count()
```

---

## 🟢 Medium Priority Issues

### 8. **Memory leak in file previews**
**Location:** `frontend/src/pages/Chat.tsx:409-422`

FileReader creates data URLs that are never revoked, causing memory leaks with multiple file uploads.

**Fix:** Store URLs in refs and revoke them on component unmount or file removal.

### 9. **Toast notification format inconsistency**
**Location:** `frontend/src/pages/Chat.tsx:109, 285, 292, etc.`

Some toast calls use `{ description: ... }` syntax which doesn't match react-hot-toast API. This might not display properly.

**Fix:** Check react-hot-toast documentation for correct API usage.

### 10. **Typing indicator cleanup exception handling**
**Location:** `backend-django/televisitBackend/chat/consumers.py:324-341`

The code catches `TypingIndicator.DoesNotExist`, but `.filter().update()` never raises DoesNotExist - it just returns 0. The exception handler is unreachable.

**Fix:** Remove the try/except for DoesNotExist or use `.get()` if you need to catch it.

### 11. **Missing cleanup of typing timeout**
**Location:** `frontend/src/pages/Chat.tsx:365-368`

If the component unmounts while typing, `typingTimeoutRef.current` isn't cleaned up, potentially causing warnings.

**Fix:** Add cleanup in useEffect return function.

### 12. **File type validation edge case**
**Location:** `backend-django/televisitBackend/chat/views.py:456-461`

MIME type validation compares main type with file_type parameter. This works for most cases but might fail for edge cases (e.g., 'audio/mpeg' with main='audio').

**Fix:** Create a more robust mapping of file types to allowed MIME types.

---

## 🔵 Low Priority Issues

### 13. **Missing error recovery in WebSocket**
**Location:** `frontend/src/hooks/useChatWebSocket.ts:185-222`

When `sendMessage` returns false (WebSocket not connected), there's no retry mechanism or persistent error notification.

**Fix:** Add message queue for offline messages or more prominent error UI.

### 14. **Scroll position not maintained on new message**
**Location:** `frontend/src/pages/Chat.tsx:264-266`

When a new message arrives while user is scrolled up reading history, auto-scroll to bottom could be disruptive.

**Fix:** Only auto-scroll if user is already at bottom of chat.

### 15. **Missing rate limit feedback**
**Location:** `frontend/src/pages/Chat.tsx` (general)

When backend rate limits are hit (consumers.py:133-140), users only see a WebSocket error message. No visual feedback about rate limiting in UI.

**Fix:** Add visual indicator or disable send button temporarily when rate limited.

### 16. **Attachment name field inconsistency**
**Location:** `backend-django/televisitBackend/chat/consumers.py:148`

Sets `attachment_name` to empty string by default with comment "not None", but the model field is CharField with blank=True, so None is actually acceptable.

**Impact:** Minor - works but comment is misleading.

---

## Summary Statistics

- **Critical:** 3 issues (data integrity, security)
- **High:** 4 issues (user experience, performance)
- **Medium:** 6 issues (memory, consistency)
- **Low:** 3 issues (UX polish)

**Total:** 16 bugs identified

## Recommended Fix Priority

1. Fix #1 (WebSocket validation) - Security issue
2. Fix #3 (Transaction) - Data integrity
3. Fix #4 (Duplicate messages) - User-facing bug
4. Fix #7 (N+1 query) - Performance
5. Fix #6 (Unlock broadcast) - User experience
6. Address medium priority issues as time permits
7. Low priority issues are polish items

## Testing Recommendations

After fixes:
- Test concurrent message sending
- Test WebSocket reconnection scenarios
- Test appointment unlock flow
- Test file upload with various file types
- Load test with multiple simultaneous conversations
