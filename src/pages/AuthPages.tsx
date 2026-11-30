import React, { useState } from 'react';
import { ArrowLeft, KeyRound, Mail, ShieldCheck, UserPlus } from 'lucide-react';
import { BrandWordmark, OFFICIAL_LOGO_URL } from '../components/BrandLogo';
import { apiFetch, setAuthToken } from '../lib/api';
import { useToast } from '../components/ToastContext';
import type { PageId, User, UserRole } from '../types';

export function LoginPage({
  onSuccess,
  onNavigate,
}: {
  onSuccess: (user: User) => void;
  onNavigate: (page: PageId) => void;
}) {
  const { showToast } = useToast();
  const [mode, setMode] = useState<'login' | 'forgot' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [previewTokenHint, setPreviewTokenHint] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAuthToken(res.token);
      showToast(`Welcome back, ${res.user.fullName}!`, 'success');
      onSuccess(res.user);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string; previewResetToken?: string }>(
        '/api/auth/forgot-password',
        {
          method: 'POST',
          body: JSON.stringify({ email }),
        }
      );
      showToast(res.message, 'info');
      if (res.previewResetToken) {
        setPreviewTokenHint(res.previewResetToken);
        setResetToken(res.previewResetToken);
      }
      setMode('reset');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, token: resetToken, newPassword }),
      });
      showToast(res.message, 'success');
      setMode('login');
      setPassword('');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = async (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Nexhood@2026');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: demoEmail, password: 'Nexhood@2026' }),
      });
      setAuthToken(res.token);
      showToast(`Signed in as ${res.user.fullName}`, 'success');
      onSuccess(res.user);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFAF7] flex flex-col justify-center py-10 px-4">
      <div className="max-w-md w-full mx-auto">
        <div className="flex items-center justify-between mb-6">
          <BrandWordmark onClick={() => onNavigate('landing')} />
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#858585] hover:text-[#F15A24]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-[#EDE4DD] p-7">
          <div className="flex items-center gap-3 mb-5 pb-4 border-b border-[#EDE4DD]">
            <img
              src={OFFICIAL_LOGO_URL}
              alt="NEXHOOD"
              referrerPolicy="no-referrer"
              className="w-16 h-11 object-contain rounded-lg"
            />
              <div>
                <h1 className="font-display font-bold text-xl text-[#252525]">
                  {mode === 'login' ? 'Sign in to NEXHOOD' : mode === 'forgot' ? 'Forgot Password' : 'Reset Password'}
                </h1>
                <p className="text-xs text-[#858585]">Pehle Padosi, Phir Duniya.</p>
              </div>
            </div>

            <div className="mb-4 p-3 rounded-lg bg-[#FFF0E8] border border-[#F15A24]/25 text-xs text-[#252525]">
              <strong>Local Demo Authentication:</strong> Accounts, bcryptjs password hashes, and login sessions are stored locally in browser IndexedDB (not production-grade server authentication).
            </div>

            {mode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#252525] mb-1">Email address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="resident@nexhood.in"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm focus:outline-none focus:border-[#F15A24]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-[#252525]">Password</label>
                    <button
                      type="button"
                      onClick={() => setMode('forgot')}
                      className="text-xs font-medium text-[#F15A24] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm focus:outline-none focus:border-[#F15A24]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                >
                  {loading ? 'Signing in...' : 'Sign In'}
                </button>

                <div className="pt-4 border-t border-[#EDE4DD]">
                  <p className="text-xs font-semibold text-[#858585] mb-2">Demo seeded accounts (password: Nexhood@2026):</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => fillDemo('rohan.verma@nexhood.in')}
                      className="text-left px-2.5 py-2 rounded-lg border border-[#EDE4DD] hover:border-[#F15A24] text-xs"
                    >
                      <span className="font-semibold block text-[#252525]">Rohan Verma</span>
                      <span className="text-[#858585]">Verified Resident</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fillDemo('ananya.sharma@nexhood.in')}
                      className="text-left px-2.5 py-2 rounded-lg border border-[#EDE4DD] hover:border-[#F15A24] text-xs"
                    >
                      <span className="font-semibold block text-[#252525]">Ananya Sharma</span>
                      <span className="text-[#858585]">Society Admin</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fillDemo('priya.nair@nexhood.in')}
                      className="text-left px-2.5 py-2 rounded-lg border border-[#EDE4DD] hover:border-[#F15A24] text-xs"
                    >
                      <span className="font-semibold block text-[#252525]">Priya Nair</span>
                      <span className="text-[#858585]">Local Business</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fillDemo('vikram.electric@nexhood.in')}
                      className="text-left px-2.5 py-2 rounded-lg border border-[#EDE4DD] hover:border-[#F15A24] text-xs"
                    >
                      <span className="font-semibold block text-[#252525]">Vikram Kulkarni</span>
                      <span className="text-[#858585]">Service Provider</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fillDemo('admin@nexhood.in')}
                      className="col-span-2 text-left px-2.5 py-2 rounded-lg border border-[#EDE4DD] hover:border-[#F15A24] bg-[#FFFAF7] text-xs"
                    >
                      <span className="font-semibold block text-[#252525]">Arjun Deshpande</span>
                      <span className="text-[#F15A24] font-medium">Demo Platform Administrator</span>
                    </button>
                  </div>
                </div>
              </form>
            )}

          {mode === 'forgot' && (
            <form onSubmit={handleForgot} className="space-y-4">
              <p className="text-xs text-[#858585]">
                Enter your registered email to generate a secure time-limited password reset code.
              </p>
              <div>
                <label className="block text-xs font-semibold text-[#252525] mb-1">Email address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#858585] absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm focus:outline-none focus:border-[#F15A24]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] text-white text-sm font-semibold"
              >
                {loading ? 'Generating...' : 'Send Reset Code'}
              </button>
              <button
                type="button"
                onClick={() => setMode('login')}
                className="w-full text-xs font-medium text-[#858585] hover:text-[#252525]"
              >
                Return to Sign In
              </button>
            </form>
          )}

          {mode === 'reset' && (
            <form onSubmit={handleReset} className="space-y-4">
              {previewTokenHint && (
                <div className="p-3 rounded-lg bg-[#FFF0E8] border border-[#F15A24]/30 text-xs text-[#252525]">
                  <span className="font-semibold">Preview Reset Token:</span>{' '}
                  <code className="font-mono break-all">{previewTokenHint}</code>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-[#252525] mb-1">Reset Code</label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#858585] absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm font-mono focus:outline-none focus:border-[#F15A24]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#252525] mb-1">New Password (min 8 chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm focus:outline-none focus:border-[#F15A24]"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] text-white text-sm font-semibold"
              >
                {loading ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}

          <p className="mt-5 text-center text-xs text-[#858585]">
            New to your neighbourhood?{' '}
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="font-semibold text-[#F15A24] hover:underline"
            >
              Create an account
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage({
  onSuccess,
  onNavigate,
}: {
  onSuccess: (user: User) => void;
  onNavigate: (page: PageId) => void;
}) {
  const { showToast } = useToast();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('Resident');
  const [neighbourhood, setNeighbourhood] = useState('Indiranagar Sector 4');
  const [flatNumber, setFlatNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: User }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, password, role, neighbourhood, flatNumber, phone }),
      });
      setAuthToken(res.token);
      showToast('Account created! Submit address verification anytime from your Profile.', 'success');
      onSuccess(res.user);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFAF7] flex flex-col justify-center py-10 px-4">
      <div className="max-w-lg w-full mx-auto">
        <div className="flex items-center justify-between mb-6">
          <BrandWordmark onClick={() => onNavigate('landing')} />
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#858585] hover:text-[#F15A24]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-[#EDE4DD] p-7">
          <div className="flex items-center gap-3 pb-4 mb-5 border-b border-[#EDE4DD]">
            <div className="w-10 h-10 rounded-xl bg-[#FFF0E8] text-[#F15A24] flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display font-bold text-xl text-[#252525]">Join Your Neighbourhood</h1>
              <p className="text-xs text-[#858585]">New accounts begin unverified until society/admin confirmation.</p>
            </div>
          </div>

          <form onSubmit={handleRegister} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#252525] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aditi Rao"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm focus:outline-none focus:border-[#F15A24]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#252525] mb-1">Account Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] bg-white text-sm focus:outline-none focus:border-[#F15A24]"
                >
                  <option value="Resident">Resident</option>
                  <option value="Local Business">Local Business</option>
                  <option value="Service Provider">Service Provider</option>
                  <option value="Society Administrator">Society Administrator</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#252525] mb-1">Email address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm focus:outline-none focus:border-[#F15A24]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#252525] mb-1">Neighbourhood</label>
                <input
                  type="text"
                  required
                  value={neighbourhood}
                  onChange={(e) => setNeighbourhood(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm focus:outline-none focus:border-[#F15A24]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#252525] mb-1">Flat / Shop / House No.</label>
                <input
                  type="text"
                  value={flatNumber}
                  onChange={(e) => setFlatNumber(e.target.value)}
                  placeholder="e.g., B-302"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm focus:outline-none focus:border-[#F15A24]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#252525] mb-1">Phone (optional)</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm focus:outline-none focus:border-[#F15A24]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#252525] mb-1">Password (min 8 chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create strong password"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm focus:outline-none focus:border-[#F15A24]"
                />
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[#FFF0E8] text-xs text-[#252525] flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#F15A24] shrink-0 mt-0.5" />
              <span>
                Resident Verification Policy: New accounts are marked <strong>Unverified</strong> until an administrator reviews your address note.
              </span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
            >
              {loading ? 'Creating account...' : 'Create NEXHOOD Account'}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-[#858585]">
            Already registered?{' '}
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="font-semibold text-[#F15A24] hover:underline"
            >
              Sign in here
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
