import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { TranslationBundle } from '../i18n/translations';
import type { UserProfile } from '../types/math';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  user: UserProfile;
  onSaveProfile: (name: string, email?: string) => void;
  onContinueGuest: () => void;
  t: TranslationBundle;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  onClose,
  user,
  onSaveProfile,
  onContinueGuest,
  t,
}) => {
  const [name, setName] = useState(user.isGuest ? '' : user.name);
  const [email, setEmail] = useState(user.email || '');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim().slice(0, 60);
    if (!trimmed) return;
    const cleanEmail = email.trim().slice(0, 120);
    onSaveProfile(trimmed, cleanEmail || undefined);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t.modalTitle}</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t.modalSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={t.cancelBtn}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.usernameLabel}
            </label>
            <input
              type="text"
              required
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="أحمد / Alex"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.emailLabel}
            </label>
            <input
              type="email"
              maxLength={120}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              dir="ltr"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="pt-2 flex flex-col gap-2.5">
            <button
              type="submit"
              className="w-full rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 transition-colors"
            >
              {t.saveProfileBtn}
            </button>
            <button
              type="button"
              onClick={() => {
                onContinueGuest();
                onClose();
              }}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {t.continueGuestBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
