/**
 * Countdown Timer Utility for HushRyd Mobile App
 * 
 * Provides useCountdown hook for OTP resend timer functionality.
 * Requirements: 2.7
 */

import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * Default countdown configuration
 */
export const COUNTDOWN_CONFIG = {
  DEFAULT_DURATION: 30, // seconds
  INTERVAL: 1000, // 1 second in milliseconds
};

/**
 * Custom hook for countdown timer
 * 
 * Starts at specified duration (default 30 seconds) and decrements each second.
 * When countdown reaches 0, the timer stops and isComplete becomes true.
 * 
 * @param {number} initialSeconds - Starting countdown value in seconds (default: 30)
 * @returns {Object} Countdown state and controls
 * @returns {number} returns.seconds - Current countdown value
 * @returns {boolean} returns.isComplete - Whether countdown has finished
 * @returns {boolean} returns.isRunning - Whether countdown is currently running
 * @returns {Function} returns.start - Start or restart the countdown
 * @returns {Function} returns.reset - Reset countdown to initial value
 * @returns {Function} returns.pause - Pause the countdown
 * @returns {string} returns.formatted - Formatted time string (e.g., "0:30")
 * 
 * @example
 * const { seconds, isComplete, start, reset, formatted } = useCountdown(30);
 * // seconds: 30, 29, 28, ... 0
 * // isComplete: false -> true when reaches 0
 * // formatted: "0:30", "0:29", ... "0:00"
 */
export const useCountdown = (initialSeconds = COUNTDOWN_CONFIG.DEFAULT_DURATION) => {
  const [seconds, setSeconds] = useState(initialSeconds);
  const [isRunning, setIsRunning] = useState(true);
  const intervalRef = useRef(null);

  /**
   * Clear the interval timer
   */
  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  /**
   * Start or resume the countdown
   */
  const start = useCallback(() => {
    setIsRunning(true);
  }, []);

  /**
   * Pause the countdown
   */
  const pause = useCallback(() => {
    setIsRunning(false);
    clearTimer();
  }, [clearTimer]);

  /**
   * Reset countdown to initial value and start
   * @param {number} [newDuration] - Optional new duration to reset to
   */
  const reset = useCallback((newDuration) => {
    clearTimer();
    setSeconds(newDuration ?? initialSeconds);
    setIsRunning(true);
  }, [initialSeconds, clearTimer]);

  /**
   * Effect to handle countdown decrement
   */
  useEffect(() => {
    // Don't run if paused or already complete
    if (!isRunning || seconds <= 0) {
      clearTimer();
      return;
    }

    // Set up interval to decrement every second
    intervalRef.current = setInterval(() => {
      setSeconds((prev) => {
        if (prev <= 1) {
          clearTimer();
          return 0;
        }
        return prev - 1;
      });
    }, COUNTDOWN_CONFIG.INTERVAL);

    // Cleanup on unmount or when dependencies change
    return () => clearTimer();
  }, [isRunning, seconds, clearTimer]);

  /**
   * Format seconds as "M:SS" string
   * @param {number} secs - Seconds to format
   * @returns {string} Formatted time string
   */
  const formatTime = (secs) => {
    if (secs <= 0) return '0:00';
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins}:${remainingSecs.toString().padStart(2, '0')}`;
  };

  return {
    seconds,
    isComplete: seconds <= 0,
    isRunning: isRunning && seconds > 0,
    start,
    pause,
    reset,
    formatted: formatTime(seconds),
  };
};

/**
 * Pure function to calculate countdown state
 * Useful for testing without React hooks
 * 
 * @param {number} currentSeconds - Current countdown value
 * @returns {Object} Next countdown state
 */
export const calculateNextCountdownState = (currentSeconds) => {
  const nextSeconds = Math.max(0, currentSeconds - 1);
  return {
    seconds: nextSeconds,
    isComplete: nextSeconds <= 0,
  };
};

/**
 * Format countdown seconds to display string
 * 
 * @param {number} seconds - Seconds to format
 * @returns {string} Formatted string "M:SS"
 */
export const formatCountdown = (seconds) => {
  if (typeof seconds !== 'number' || seconds < 0) {
    return '0:00';
  }
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds) % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

/**
 * Validate countdown duration
 * 
 * @param {number} duration - Duration to validate
 * @returns {boolean} True if valid duration
 */
export const isValidCountdownDuration = (duration) => {
  return typeof duration === 'number' && 
         Number.isFinite(duration) && 
         duration >= 0;
};

export default {
  useCountdown,
  calculateNextCountdownState,
  formatCountdown,
  isValidCountdownDuration,
  COUNTDOWN_CONFIG,
};
