import { useEffect, useState } from 'react';
import { Lock, LogOut, X } from 'lucide-react';
import type { AuthResponse, UserAccount } from '../types/store';

interface AuthModalProps {
  open: boolean;
  user: UserAccount | null;
  contextMessage?: string;
  onClose: () => void;
  onLogin: (payload: { email: string; password: string }) => Promise<AuthResponse>;
  onRegister: (payload: { name: string; email: string; password: string }) => Promise<AuthResponse>;
  onLogout: () => void;
}

export function AuthModal({
  open,
  user,
  contextMessage,
  onClose,
  onLogin,
  onRegister,
  onLogout,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) {
      setError('');
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      if (mode === 'login') {
        await onLogin({ email, password });
      } else {
        await onRegister({ name, email, password });
      }
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#282C3F]/55 backdrop-blur-xs p-4 sm:p-6 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div
        className="w-full max-w-md bg-white border border-[#EAEAEC] shadow-2xl my-auto rounded-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-[#EAEAEC] flex items-center justify-between">
          <div>
            <h2 id="auth-modal-title" className="font-display text-2xl font-bold text-[#282C3F]">
              {user ? 'My Profile' : mode === 'login' ? 'Login' : 'Create Account'}
            </h2>
            <p className="text-xs text-[#696B79] mt-0.5">
              {user
                ? 'Signed in for shopping bag & gateway checkout'
                : contextMessage || 'Login or Signup to access your shopping bag'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="w-10 h-10 flex items-center justify-center border border-[#D4D5D9] text-[#282C3F] hover:border-[#282C3F] transition-colors cursor-pointer rounded-full"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {user ? (
          <div className="p-6 space-y-5">
            <div className="p-4 bg-[#F5F5F6] border border-[#EAEAEC]">
              <p className="text-xs font-bold uppercase tracking-wider text-[#696B79]">Member Account</p>
              <p className="mt-1 text-base font-bold text-[#282C3F]">{user.name}</p>
              <p className="text-xs font-mono text-[#FF3F6C] mt-0.5">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                onLogout();
                onClose();
              }}
              className="w-full py-3 px-4 min-h-[44px] border border-[#282C3F] bg-white text-[#282C3F] text-xs font-bold uppercase tracking-wider hover:bg-[#282C3F] hover:text-white transition-colors flex items-center justify-center gap-2 cursor-pointer rounded-sm"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        ) : (
          <div className="p-6">
            <div className="grid grid-cols-2 border border-[#D4D5D9] bg-[#F5F5F6] p-1 rounded-sm">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`py-2 min-h-[38px] text-xs font-bold uppercase tracking-wide transition-colors cursor-pointer rounded-xs ${
                  mode === 'login'
                    ? 'bg-[#FF3F6C] text-white'
                    : 'text-[#535766] hover:text-[#282C3F]'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`py-2 min-h-[38px] text-xs font-bold uppercase tracking-wide transition-colors cursor-pointer rounded-xs ${
                  mode === 'register'
                    ? 'bg-[#FF3F6C] text-white'
                    : 'text-[#535766] hover:text-[#282C3F]'
                }`}
              >
                Signup
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-bold text-[#282C3F] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aria Lindholm"
                    className="w-full px-3.5 py-2.5 min-h-[42px] bg-white border border-[#D4D5D9] text-sm text-[#282C3F] placeholder:text-[#94969F] focus:outline-none focus:border-[#282C3F] rounded-sm"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-bold text-[#282C3F] mb-1.5">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@studio.com"
                  className="w-full px-3.5 py-2.5 min-h-[42px] bg-white border border-[#D4D5D9] text-sm text-[#282C3F] placeholder:text-[#94969F] focus:outline-none focus:border-[#282C3F] rounded-sm"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-bold text-[#282C3F] mb-1.5">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3.5 py-2.5 min-h-[42px] bg-white border border-[#D4D5D9] text-sm text-[#282C3F] placeholder:text-[#94969F] focus:outline-none focus:border-[#282C3F] rounded-sm"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs text-red-700 font-medium">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-5 min-h-[46px] bg-[#FF3F6C] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#E72756] transition-colors disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 rounded-sm"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isSubmitting
                    ? 'Verifying...'
                    : mode === 'login'
                      ? 'Continue to Bag'
                      : 'Create Account & Continue'}
                </span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
