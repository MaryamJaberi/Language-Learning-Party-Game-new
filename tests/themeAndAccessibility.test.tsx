import React from 'react';
import { describe, test, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  ACCESSIBILITY_THEMES,
  THEME_STORAGE_KEY,
  getThemePreferences,
  saveThemePreferences,
  toggleLightDarkMode,
  resetThemePreferences,
  initThemeSystem,
} from '../themeManager';
import { UserProfileModal } from '../components/UserProfileModal';
import IntroScreen from '../screens/IntroScreen';

describe('Theme & Accessibility Modes (Light/Dark, Dyslexia, ADHD, Colorblindness)', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-theme-mode');
    document.documentElement.removeAttribute('data-a11y-theme');
    document.documentElement.classList.remove('dark');
    vi.clearAllMocks();
  });

  test('1. themeManager persists light/dark/system and updates DOM attributes & dark class', () => {
    initThemeSystem();
    expect(getThemePreferences()).toEqual({ mode: 'system', a11yTheme: 'default', largeText: false });

    saveThemePreferences({ mode: 'dark' });
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme-mode')).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    const savedRaw = localStorage.getItem(THEME_STORAGE_KEY);
    expect(savedRaw).toBeTruthy();
    expect(JSON.parse(savedRaw!).mode).toBe('dark');

    toggleLightDarkMode();
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  test('2. UserProfileModal renders Appearance tab with all 7 accessibility & colorblind themes', () => {
    render(
      <UserProfileModal
        language="fa"
        isOpen={true}
        onClose={vi.fn()}
        currentUser={null}
        initialTab="appearance"
      />
    );

    expect(screen.getByTestId('appearance-settings-panel')).toBeInTheDocument();
    expect(screen.getByTestId('theme-mode-light')).toBeInTheDocument();
    expect(screen.getByTestId('theme-mode-dark')).toBeInTheDocument();
    expect(screen.getByTestId('theme-mode-system')).toBeInTheDocument();

    // Select dark mode
    fireEvent.click(screen.getByTestId('theme-mode-dark'));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    // Cycle through every accessibility theme (default, dyslexia, adhd, protanopia, deuteranopia, tritanopia, achromatopsia)
    for (const theme of ACCESSIBILITY_THEMES) {
      const btn = screen.getByTestId(`a11y-theme-${theme.id}`);
      fireEvent.click(btn);
      expect(document.documentElement.getAttribute('data-a11y-theme')).toBe(theme.id);
      expect(getThemePreferences().a11yTheme).toBe(theme.id);
    }

    // Reset button restores defaults
    const resetBtn = screen.getByTestId('theme-reset-btn');
    fireEvent.click(resetBtn);
    expect(getThemePreferences()).toEqual({ mode: 'system', a11yTheme: 'default', largeText: false });
    expect(document.documentElement.getAttribute('data-a11y-theme')).toBe('default');
  });

  test('3. IntroScreen quick Display & Accessibility menu switches Light/Dark and modes cleanly', () => {
    saveThemePreferences({ mode: 'light' });
    render(
      <IntroScreen
        language="fa"
        onLanguageChange={vi.fn()}
        onNext={vi.fn()}
        onOpenSinglePlayer={vi.fn()}
        onOpenOnline={vi.fn()}
        onOpenHistory={vi.fn()}
      />
    );

    const toggleBtn = screen.getByTestId('header-theme-btn');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');

    fireEvent.click(toggleBtn);
    const menu = screen.getByTestId('a11y-theme-menu');
    expect(menu).toBeInTheDocument();

    const darkBtn = screen.getByRole('button', { name: /حالت شب|Dark/i });
    fireEvent.click(darkBtn);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    const lightBtn = screen.getByRole('button', { name: /حالت روز|Light/i });
    fireEvent.click(lightBtn);
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  test('4. resetThemePreferences resets mode, a11yTheme and largeText', () => {
    saveThemePreferences({ mode: 'dark', a11yTheme: 'dyslexia', largeText: true });
    expect(document.documentElement.getAttribute('data-a11y-theme')).toBe('dyslexia');

    resetThemePreferences();
    expect(getThemePreferences()).toEqual({ mode: 'system', a11yTheme: 'default', largeText: false });
    expect(document.documentElement.getAttribute('data-a11y-theme')).toBe('default');
  });
});
