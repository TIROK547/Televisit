/**
 * Logger utility for development-only logging
 * Only logs messages in development mode to avoid cluttering production console
 */

const isDevelopment = process.env.NODE_ENV === 'development';

export const logger = {
  log: (...args: any[]) => {
    if (isDevelopment) console.log(...args);
  },

  error: (...args: any[]) => {
    if (isDevelopment) console.error(...args);
  },

  warn: (...args: any[]) => {
    if (isDevelopment) console.warn(...args);
  },

  debug: (...args: any[]) => {
    if (isDevelopment) console.debug(...args);
  },

  info: (...args: any[]) => {
    if (isDevelopment) console.info(...args);
  },
};

export default logger;
