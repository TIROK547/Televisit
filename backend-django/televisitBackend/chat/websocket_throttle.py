"""
WebSocket-specific rate limiting
Uses Redis for distributed rate limiting across multiple server instances
"""
from django.core.cache import cache
from django.utils import timezone
from datetime import timedelta
from typing import Optional


class WebSocketRateLimiter:
    """
    Rate limiter for WebSocket connections and messages
    Uses sliding window algorithm with Redis
    """

    def __init__(self, scope: str, rate: str, key_prefix: str = 'ws_throttle'):
        """
        Initialize rate limiter

        Args:
            scope: Rate limit scope (e.g., 'ws_connect', 'ws_message')
            rate: Rate limit in format 'num/period' (e.g., '5/min', '60/hour')
            key_prefix: Redis key prefix
        """
        self.scope = scope
        self.key_prefix = key_prefix
        self.num_requests, self.duration = self._parse_rate(rate)

    def _parse_rate(self, rate: str) -> tuple[int, int]:
        """
        Parse rate string into (num_requests, duration_seconds)

        Examples:
            '5/sec' -> (5, 1)
            '60/min' -> (60, 60)
            '100/hour' -> (100, 3600)
            '1000/day' -> (1000, 86400)
        """
        num, period = rate.split('/')
        num = int(num)

        duration_map = {
            'sec': 1,
            'second': 1,
            'min': 60,
            'minute': 60,
            'hour': 3600,
            'day': 86400,
        }

        duration = duration_map.get(period.lower())
        if not duration:
            raise ValueError(f"Invalid rate period: {period}")

        return num, duration

    def _get_cache_key(self, identifier: str) -> str:
        """Generate Redis cache key for rate limiting"""
        return f"{self.key_prefix}:{self.scope}:{identifier}"

    def allow_request(self, user_id: str) -> bool:
        """
        Check if request is allowed under rate limit

        Args:
            user_id: User identifier (usually user.id)

        Returns:
            True if request is allowed, False if rate limited
        """
        cache_key = self._get_cache_key(user_id)
        now = timezone.now().timestamp()

        # Get current request history (list of timestamps)
        history = cache.get(cache_key, [])

        # Remove timestamps outside the sliding window
        cutoff = now - self.duration
        history = [ts for ts in history if ts > cutoff]

        # Check if under rate limit
        if len(history) >= self.num_requests:
            return False

        # Add current request timestamp
        history.append(now)

        # Save back to cache with expiry
        cache.set(cache_key, history, timeout=self.duration + 10)

        return True

    def get_wait_time(self, user_id: str) -> Optional[int]:
        """
        Get time in seconds until next request is allowed

        Args:
            user_id: User identifier

        Returns:
            Seconds to wait, or None if request is currently allowed
        """
        cache_key = self._get_cache_key(user_id)
        now = timezone.now().timestamp()

        history = cache.get(cache_key, [])
        cutoff = now - self.duration
        history = [ts for ts in history if ts > cutoff]

        if len(history) < self.num_requests:
            return None

        # Calculate when oldest request will expire
        oldest = min(history)
        wait_time = int((oldest + self.duration) - now)

        return max(wait_time, 0)


# Pre-configured rate limiters for different WebSocket actions
ws_connection_limiter = WebSocketRateLimiter(
    scope='ws_connect',
    rate='10/min',  # Max 10 connections per minute per user
)

ws_message_limiter = WebSocketRateLimiter(
    scope='ws_message',
    rate='30/min',  # Max 30 messages per minute per user via WebSocket
)

ws_typing_limiter = WebSocketRateLimiter(
    scope='ws_typing',
    rate='20/min',  # Max 20 typing indicator updates per minute
)

ws_read_receipt_limiter = WebSocketRateLimiter(
    scope='ws_read_receipt',
    rate='50/min',  # Max 50 read receipt updates per minute
)
