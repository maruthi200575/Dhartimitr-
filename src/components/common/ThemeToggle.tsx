import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext.tsx';

export function ThemeToggle({ className = '' }: { className?: string }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Light mode' : 'Dark mode'}
      aria-pressed={isDark}
      className={`group inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-colors duration-150 shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#218C52] dark:focus-visible:ring-[#E2B664] ${
        isDark
          ? 'bg-[#20271E] hover:bg-[#293226] border-[#3A4435] text-[#E2B664]'
          : 'bg-[#F7FAF7] hover:bg-[#EAF6EE] border-[#DCE6DE] text-[#1E3323]'
      } ${className}`}
    >
      {isDark ? (
        <Sun
          className="w-4 h-4 transition-transform duration-150 group-hover:rotate-12"
          aria-hidden="true"
        />
      ) : (
        <Moon
          className="w-4 h-4 transition-transform duration-150 group-hover:-rotate-12"
          aria-hidden="true"
        />
      )}
    </button>
  );
}
