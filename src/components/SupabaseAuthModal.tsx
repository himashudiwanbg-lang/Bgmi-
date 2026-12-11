import React, { useState, useEffect } from 'react';
import {
  X,
  Mail,
  Lock,
  User,
  Store,
  Phone,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Database,
  ExternalLink,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { SupabaseAuthService } from '../services/supabaseAuth.ts';
import {
  getSupabaseCredentials,
  getSupabaseConnectionError,
  saveManualSupabaseCredentials,
  clearManualSupabaseCredentials,
  testSupabaseConnection,
  isSupabaseConfigured,
} from '../lib/supabase.ts';
import { SUPER_ADMIN_EMAIL, MarketplaceStore } from '../services/marketplaceStore.ts';

interface SupabaseAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (email: string) => void;
  initialTab?: 'signin' | 'signup' | 'forgot' | 'reset' | 'config';
}

export const SupabaseAuthModal: React.FC<SupabaseAuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialTab = 'signin',
}) => {
  // Tabs: 'signin' | 'signup' | 'forgot' | 'reset' | 'config'
  const [activeTab, setActiveTab] = useState<'signin' | 'signup' | 'forgot' | 'reset' | 'config'>(initialTab);

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [phone, setPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // Manual Supabase Config Fields
  const creds = getSupabaseCredentials();
  const [manualUrl, setManualUrl] = useState(creds.url);
  const [manualKey, setManualKey] = useState(creds.anonKey);
  const [configSavedToast, setConfigSavedToast] = useState(false);

  // States
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setSuccessMsg(null);
      if (
        typeof window !== 'undefined' &&
        (window.location.hash.includes('reset-password') || window.location.hash.includes('type=recovery'))
      ) {
        setActiveTab('reset');
      } else {
        setActiveTab(initialTab);
      }
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  // Sign In Handler
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      const res = await SupabaseAuthService.signIn(email, password);
      setSuccessMsg('Signed in successfully!');
      setTimeout(() => {
        onSuccess(email);
        onClose();
      }, 700);
    } catch (err: any) {
      setErrorMsg(err.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  // Sign Up Handler (Enforces role: 'user', never admin)
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please re-enter.');
      return;
    }

    setLoading(true);

    try {
      const res = await SupabaseAuthService.signUp(email, password, {
        fullName: fullName.trim() || undefined,
        storeName: storeName.trim() || undefined,
        phone: phone.trim() || undefined,
      });

      if (res.isMock) {
        setSuccessMsg('Account registered in preview mode. Logging you in...');
        setTimeout(() => {
          onSuccess(email);
          onClose();
        }, 1000);
      } else if ((res as any).requiresEmailVerification) {
        setSuccessMsg(
          'Registration successful! Please click the verification link sent to your email inbox, then sign in.'
        );
      } else {
        setSuccessMsg('Registration successful! Your Gaming Store profile is ready.');
        setTimeout(() => {
          onSuccess(email);
          onClose();
        }, 1200);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Registration failed. Please try a different email.');
    } finally {
      setLoading(false);
    }
  };

  // Google OAuth Handler
  const handleGoogleAuth = async () => {
    setErrorMsg(null);
    try {
      await SupabaseAuthService.signInWithGoogle();
    } catch (err: any) {
      setErrorMsg(err.message || 'Google sign-in could not be completed.');
    }
  };

  // Forgot Password Handler
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      const res = await SupabaseAuthService.resetPasswordForEmail(email);
      setSuccessMsg(
        'Password reset link dispatched! Please check your email to continue.'
      );
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to dispatch reset email.');
    } finally {
      setLoading(false);
    }
  };

  // Update Password Handler
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (newPassword.length < 6) {
      setErrorMsg('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setErrorMsg('New passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await SupabaseAuthService.updatePassword(newPassword);
      setSuccessMsg('Password updated successfully! You can now sign in with your new password.');
      setNewPassword('');
      setConfirmNewPassword('');
      if (typeof window !== 'undefined' && window.location.hash.includes('reset-password')) {
        window.history.replaceState(null, '', window.location.pathname);
      }
      setTimeout(() => {
        setActiveTab('signin');
      }, 1500);
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not update password.');
    } finally {
      setLoading(false);
    }
  };

  // Save manual Supabase Credentials (with live reachability test & URL normalization)
  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!manualUrl.trim() || !manualKey.trim()) {
      setErrorMsg('Please enter both Supabase Project URL and public Anon Key.');
      return;
    }

    setLoading(true);
    try {
      const result = await testSupabaseConnection(manualUrl, manualKey);
      if (!result.ok) {
        setErrorMsg(result.message);
        return;
      }

      setManualUrl(result.normalizedUrl);
      saveManualSupabaseCredentials(result.normalizedUrl, manualKey);
      setConfigSavedToast(true);
      setSuccessMsg(result.message);
      setTimeout(() => {
        setConfigSavedToast(false);
        setActiveTab('signin');
      }, 1200);
    } finally {
      setLoading(false);
    }
  };

  // Quick Switch for testing
  const handleQuickDemoLogin = (demoEmail: string, roleName: string) => {
    MarketplaceStore.loginAsEmail(demoEmail);
    onSuccess(demoEmail);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto animate-in fade-in">
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-700 bg-[#0d0f18] text-slate-100 shadow-2xl overflow-hidden my-4">
        {/* Header Bar */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#08090f] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border border-emerald-500/40 text-emerald-400">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-black text-white tracking-wide">
                GAMING STORE ACCOUNT
              </h3>
              <p className="text-[11px] text-slate-400 font-mono">
                {isSupabaseConfigured() ? 'Supabase PostgreSQL Connected' : 'Local Preview Auth Ready'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Selectors */}
        <div className="flex border-b border-slate-800 bg-[#07080d] px-4 text-xs font-bold">
          <button
            onClick={() => {
              setActiveTab('signin');
              setErrorMsg(null);
            }}
            className={`px-4 py-3 border-b-2 transition-colors ${
              activeTab === 'signin'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => {
              setActiveTab('signup');
              setErrorMsg(null);
            }}
            className={`px-4 py-3 border-b-2 transition-colors ${
              activeTab === 'signup'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Register (New User)
          </button>
          <button
            onClick={() => {
              setActiveTab('forgot');
              setErrorMsg(null);
            }}
            className={`px-4 py-3 border-b-2 transition-colors ${
              activeTab === 'forgot'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Reset Password
          </button>
          <button
            onClick={() => {
              setActiveTab('config');
              setErrorMsg(null);
            }}
            className={`ml-auto px-3 py-3 border-b-2 transition-colors flex items-center gap-1 ${
              activeTab === 'config'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-500 hover:text-slate-300'
            }`}
            title="Configure Supabase Credentials"
          >
            <Database className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4">
          {/* Error Message */}
          {errorMsg && (
            <div className="rounded-xl border border-rose-900/50 bg-rose-950/40 p-3 text-xs text-rose-300 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Success Message */}
          {successMsg && (
            <div className="rounded-xl border border-emerald-900/50 bg-emerald-950/40 p-3 text-xs text-emerald-300 flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* TAB 1: SIGN IN */}
          {activeTab === 'signin' && (
            <form onSubmit={handleSignIn} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-300 mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    type="email"
                    required
                    placeholder="e.g. gamer@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-[#07090f] pl-10 pr-4 py-2.5 text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-300">Password</label>
                  <button
                    type="button"
                    onClick={() => setActiveTab('forgot')}
                    className="text-[11px] text-emerald-400 hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    type="password"
                    required
                    placeholder="Enter account password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-[#07090f] pl-10 pr-4 py-2.5 text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 py-3 font-bold text-black hover:from-emerald-400 hover:to-emerald-500 cursor-pointer shadow-lg shadow-emerald-500/20 disabled:opacity-50"
              >
                {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                <span>Sign In to Account</span>
              </button>

              <div className="relative flex items-center justify-center my-4">
                <div className="border-t border-slate-800 w-full" />
                <span className="absolute bg-[#0d0f18] px-3 text-[11px] text-slate-500 uppercase">
                  or OAuth Sign In
                </span>
              </div>

              <button
                type="button"
                onClick={handleGoogleAuth}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 py-2.5 font-bold text-white hover:bg-slate-800 cursor-pointer transition-colors"
              >
                <Mail className="h-4 w-4 text-emerald-400" />
                <span>Continue with Google</span>
              </button>
            </form>
          )}

          {/* TAB 2: REGISTER (NEW USER) */}
          {activeTab === 'signup' && (
            <form onSubmit={handleSignUp} className="space-y-3.5 text-xs">
              <div className="rounded-xl border border-emerald-950/40 bg-emerald-950/20 p-2.5 text-[11px] text-emerald-300 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>
                  New accounts are created as verified buyers. You can list accounts anytime from the Sell portal.
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">Email Address *</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    type="email"
                    required
                    placeholder="e.g. gamer@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-[#07090f] pl-10 pr-4 py-2 text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                    <input
                      type="text"
                      placeholder="e.g. Samir Khan"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full rounded-xl border border-slate-800 bg-[#07090f] pl-9 pr-3 py-2 text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Phone / WhatsApp</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                    <input
                      type="tel"
                      placeholder="+91 98200..."
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full rounded-xl border border-slate-800 bg-[#07090f] pl-9 pr-3 py-2 text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">Optional Store Name (for sellers)</label>
                <div className="relative">
                  <Store className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                  <input
                    type="text"
                    placeholder="e.g. Apex ID Vault"
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-[#07090f] pl-9 pr-3 py-2 text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Password *</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                    <input
                      type="password"
                      required
                      placeholder="Min 6 chars"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl border border-slate-800 bg-[#07090f] pl-9 pr-3 py-2 text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Confirm Password *</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                    <input
                      type="password"
                      required
                      placeholder="Confirm password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full rounded-xl border border-slate-800 bg-[#07090f] pl-9 pr-3 py-2 text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 py-3 font-bold text-black hover:from-emerald-400 hover:to-emerald-500 cursor-pointer shadow-lg shadow-emerald-500/20 disabled:opacity-50 mt-2"
              >
                {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                <span>Create Verified Account</span>
              </button>
            </form>
          )}

          {/* TAB 3: FORGOT PASSWORD */}
          {activeTab === 'forgot' && (
            <form onSubmit={handleForgotPassword} className="space-y-4 text-xs">
              <p className="text-slate-300 leading-relaxed">
                Enter your registered email address below. We will send you an official Supabase password recovery link.
              </p>

              <div>
                <label className="block font-bold text-slate-300 mb-1">Your Email</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    type="email"
                    required
                    placeholder="e.g. gamer@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-[#07090f] pl-10 pr-4 py-2.5 text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 font-bold text-black hover:bg-emerald-400 cursor-pointer"
              >
                {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                <span>Send Password Reset Link</span>
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setActiveTab('signin')}
                  className="text-slate-400 hover:text-white text-xs underline"
                >
                  Return to Sign In
                </button>
              </div>
            </form>
          )}

          {/* TAB 3B: SET NEW PASSWORD (RECOVERY COMPLETION) */}
          {activeTab === 'reset' && (
            <form onSubmit={handleUpdatePassword} className="space-y-4 text-xs">
              <p className="text-slate-300 leading-relaxed">
                Enter your new password below to complete your Supabase password recovery.
              </p>

              <div>
                <label className="block font-bold text-slate-300 mb-1">New Password *</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Minimum 6 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-[#07090f] pl-10 pr-4 py-2.5 text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">Confirm New Password *</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Re-enter new password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-[#07090f] pl-10 pr-4 py-2.5 text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 font-bold text-black hover:bg-emerald-400 cursor-pointer disabled:opacity-50"
              >
                {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                <span>Update Password</span>
              </button>
            </form>
          )}

          {/* TAB 4: SETTINGS / SUPABASE CONFIG */}
          {activeTab === 'config' && (
            <div className="space-y-4 text-xs">
              <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3 text-slate-300 leading-relaxed">
                <div className="font-bold text-white mb-1 flex items-center gap-1.5">
                  <Database className="h-4 w-4 text-emerald-400" />
                  Supabase Backend Status
                </div>
                <div>
                  Current Source: <strong className="text-emerald-400">{creds.source}</strong>
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Status: {creds.isConfigured ? '🟢 Connected to Live Project' : '🟡 Standby / Local Preview'}
                </div>
                {getSupabaseConnectionError() && (
                  <div className="mt-2 rounded-lg border border-amber-800/70 bg-amber-950/40 px-2.5 py-1.5 text-[11px] text-amber-200">
                    {getSupabaseConnectionError()}
                  </div>
                )}
              </div>

              {configSavedToast && (
                <div className="rounded-xl border border-emerald-900 bg-emerald-950/40 p-2.5 text-emerald-300">
                  Supabase settings verified and saved! Client connected.
                </div>
              )}

              <form onSubmit={handleSaveConfig} className="space-y-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">VITE_SUPABASE_URL</label>
                  <input
                    type="text"
                    required
                    placeholder="https://your-project.supabase.co"
                    value={manualUrl}
                    onChange={(e) => setManualUrl(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-[#07090f] px-3.5 py-2 text-white font-mono placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">VITE_SUPABASE_ANON_KEY</label>
                  <textarea
                    rows={2}
                    required
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                    value={manualKey}
                    onChange={(e) => setManualKey(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-[#07090f] px-3.5 py-2 text-white font-mono placeholder-slate-600 focus:border-emerald-500 focus:outline-none resize-none"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 font-bold text-black hover:bg-emerald-400 disabled:opacity-50"
                  >
                    {loading && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                    <span>{loading ? 'Testing Connection...' : 'Test & Connect Supabase'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearManualSupabaseCredentials();
                      setManualUrl('');
                      setManualKey('');
                    }}
                    className="rounded-xl border border-slate-800 px-3 py-2 text-slate-400 hover:text-white"
                  >
                    Reset
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Quick Demo Switcher (Preview Mode Only — disabled when live Supabase is connected) */}
          {!isSupabaseConfigured() && (
            <div className="border-t border-slate-800/80 pt-4">
              <span className="text-[11px] font-bold text-slate-500 uppercase block mb-2">
                Preview Test Switcher (Connect Supabase in Settings for Live Auth):
              </span>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => handleQuickDemoLogin(SUPER_ADMIN_EMAIL, 'admin')}
                  className="rounded-lg border border-amber-500/40 bg-amber-950/20 px-2.5 py-1.5 text-amber-300 font-bold hover:bg-amber-950/40 text-left truncate cursor-pointer"
                >
                  ⚡ Super Admin ({SUPER_ADMIN_EMAIL.split('@')[0]})
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDemoLogin('alpha.esports@gmail.com', 'seller')}
                  className="rounded-lg border border-slate-800 bg-slate-900/60 px-2.5 py-1.5 text-slate-300 hover:text-white text-left truncate cursor-pointer"
                >
                  🎮 Verified Seller (Alpha Esports)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
