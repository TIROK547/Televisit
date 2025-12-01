# Bilingual & Theme Features

## Overview
The TeleVisit24 frontend now fully supports both **English** and **Farsi (Persian)** languages with automatic browser language detection, RTL (Right-to-Left) support, and dark/light theme switching.

## Features Implemented

### 1. **Internationalization (i18n)**
- ✅ React-i18next integration
- ✅ English and Farsi translations
- ✅ Browser language detection
- ✅ Default language: Farsi
- ✅ Language persistence in localStorage

### 2. **RTL Support**
- ✅ Automatic RTL layout for Farsi
- ✅ LTR layout for English
- ✅ Direction attribute on `<html>` tag
- ✅ CSS adjustments for RTL compatibility
- ✅ Farsi-specific font (Vazir/Tahoma fallback)

### 3. **Theme System**
- ✅ Light mode
- ✅ Dark mode
- ✅ System preference detection
- ✅ Theme persistence in localStorage
- ✅ Smooth transitions between themes
- ✅ Tailwind dark mode integration

### 4. **Settings Page**
- ✅ Language switcher (English/Farsi)
- ✅ Theme selector (Light/Dark/System)
- ✅ Visual feedback for current selection
- ✅ Accessible via `/settings` route
- ✅ Settings icon in DashboardHeader

## File Structure

```
frontend/
├── src/
│   ├── i18n/
│   │   ├── config.ts              # i18n configuration
│   │   └── locales/
│   │       ├── en.json            # English translations
│   │       └── fa.json            # Farsi translations
│   ├── contexts/
│   │   └── ThemeContext.tsx       # Theme management context
│   ├── components/
│   │   ├── LanguageProvider.tsx   # RTL/LTR direction handler
│   │   └── DashboardHeader.tsx    # Updated with translations
│   └── pages/
│       └── Settings.tsx           # Settings page component
```

## Usage

### Changing Language
Users can change the language in two ways:
1. **Automatic Detection**: The app detects browser language on first visit
2. **Manual Selection**: Go to Settings page (`/settings`) and select language

### Changing Theme
Users can change the theme:
1. Go to Settings page (`/settings`)
2. Select from three options:
   - **Light**: Always light mode
   - **Dark**: Always dark mode
   - **System**: Follow system preferences

### Using Translations in Components

```typescript
import { useTranslation } from 'react-i18next';

function MyComponent() {
  const { t } = useTranslation();

  return (
    <div>
      <h1>{t('common.welcome')}</h1>
      <button>{t('common.submit')}</button>
    </div>
  );
}
```

### Checking Current Language

```typescript
import { useTranslation } from 'react-i18next';

function MyComponent() {
  const { i18n } = useTranslation();
  const isRTL = i18n.language === 'fa';

  // Use isRTL for conditional styling or logic
}
```

### Using Theme

```typescript
import { useTheme } from '../contexts/ThemeContext';

function MyComponent() {
  const { theme, setTheme, actualTheme } = useTheme();

  // theme: 'light' | 'dark' | 'system' (user preference)
  // actualTheme: 'light' | 'dark' (computed theme)
}
```

## Translation Keys

All translation keys are organized into namespaces:
- `common.*` - Common UI elements
- `auth.*` - Authentication
- `navigation.*` - Navigation menus
- `home.*` - Home page content
- `doctors.*` - Doctor-related pages
- `appointments.*` - Appointment management
- `profile.*` - User profile
- `settings.*` - Settings page
- `doctor.*` - Doctor-specific features
- `emergency.*` - Emergency booking
- `footer.*` - Footer content

## Dark Mode Classes

All components support dark mode using Tailwind's `dark:` variant:

```tsx
<div className="bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100">
  Content
</div>
```

## RTL Considerations

When using directional properties in CSS, consider RTL:
- Use `start`/`end` instead of `left`/`right` when possible
- Margins and paddings are automatically mirrored
- Text alignment is handled by the browser
- Icons and visual elements may need manual RTL adjustment

## Browser Support

- ✅ All modern browsers (Chrome, Firefox, Safari, Edge)
- ✅ RTL support in all major browsers
- ✅ Dark mode support in all major browsers
- ✅ System preference detection

## Future Enhancements

Potential improvements for the future:
- [ ] Add more languages (Arabic, Spanish, etc.)
- [ ] Add language-specific date/time formatting
- [ ] Add number formatting based on locale
- [ ] Translate all remaining components
- [ ] Add translation management system
- [ ] Add high contrast theme
- [ ] Add custom color themes

## Testing

To test the bilingual features:

1. **Test Language Switching**:
   - Go to `/settings`
   - Switch between English and Farsi
   - Verify layout changes to RTL for Farsi
   - Verify translations are correct

2. **Test Theme Switching**:
   - Go to `/settings`
   - Try all three theme options
   - Verify colors change appropriately
   - Check that theme persists after reload

3. **Test Browser Detection**:
   - Clear localStorage
   - Set browser language to English
   - Reload app → should default to Farsi (as specified)
   - Change browser language to Farsi
   - Reload app → should use Farsi

## Troubleshooting

### Language not changing
- Clear browser localStorage
- Check browser console for errors
- Verify translation files are loaded

### Theme not applying
- Check if `darkMode: 'class'` is set in tailwind.config.js
- Verify ThemeProvider is wrapping the app
- Check browser console for errors

### RTL not working
- Verify LanguageProvider is wrapping the app
- Check `<html dir="rtl">` in browser inspector
- Verify CSS doesn't override direction
