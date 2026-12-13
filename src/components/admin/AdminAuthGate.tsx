import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  getSupabaseClient,
  verifySupabaseAdminAccess,
} from '../../lib/supabaseClient';

type GateStage = 'checking' | 'unconfigured' | 'signin' | 'forbidden';
type FormMode = 'signin' | 'signup';

interface AuthenticatedAdmin {
  token: string;
  email: string;
}

interface AdminAuthGateProps {
  onAuthenticated: (admin: AuthenticatedAdmin) => void;
}

interface PendingUser {
  id: string;
  email: string;
}

export function AdminAuthGate({ onAuthenticated }: AdminAuthGateProps) {
  const [stage, setStage] = useState<GateStage>('checking');
  const [formMode, setFormMode] = useState<FormMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pendingUser, setPendingUser] = useState<PendingUser | null>(null);

  const checkExistingSession = useCallback(async () => {
    setStage('checking');
    setError('');
    setNotice('');

    try {
      const result = await verifySupabaseAdminAccess();
      if (result.status === 'unconfigured') {
        setStage('unconfigured');
        return;
      }
      if (result.status === 'ok') {
        onAuthenticated({ token: result.token, email: result.email });
        return;
      }
      if (result.status === 'forbidden') {
        setPendingUser({
          id: result.user.id,
          email: result.user.email,
        });
        setStage('forbidden');
        return;
      }
      setStage('signin');
      if (result.error) {
        setError(result.error);
      }
    } catch {
      setStage('signin');
      setError('Unable to verify administrator permissions. Please try again.');
    }
  }, [onAuthenticated]);

  useEffect(() => {
    void checkExistingSession();
  }, [checkExistingSession]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setNotice('');

    const client = getSupabaseClient();
    if (!client) {
      setStage('unconfigured');
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Enter your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      if (formMode === 'signup') {
        const { data, error: signUpErr } = await client.auth.signUp({
          email: cleanEmail,
          password,
        });
        if (signUpErr) {
          setError(signUpErr.message);
          return;
        }
        if (data.session?.access_token) {
          setPassword('');
          await checkExistingSession();
          return;
        }
        setNotice(
          'Account created. Verify your email if prompted, then sign in once administrator access is enabled.'
        );
        setFormMode('signin');
        setPassword('');
        return;
      }

      const { data, error: signInErr } = await client.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (signInErr) {
        setError(signInErr.message);
        return;
      }
      if (!data.session?.access_token) {
        setError('Sign-in succeeded without an active session. Please try again.');
        return;
      }
      setPassword('');
      await checkExistingSession();
    } catch {
      setError('Network error while signing in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignOutPending() {
    const client = getSupabaseClient();
    await client?.auth.signOut();
    setPendingUser(null);
    setError('');
    setNotice('');
    setStage('signin');
  }

  return (
    <div className="min-h-[calc(100vh-72px)] bg-[#F9F9F9] flex items-center justify-center px-5 py-12">
      <section
        className="w-full max-w-md rounded-2xl bg-white border border-black/10 shadow-xl overflow-hidden"
        aria-labelledby="admin-auth-title"
      >
        <div className="bg-[#191919] text-white px-7 py-6 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <img
              src="/assets/webflow/media/72818e6dc5c112.png"
              alt="Haultrex Logistics"
              className="h-8 w-auto object-contain"
            />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#EF3B24]">
              Operations Desk
            </span>
          </div>
          <h1 id="admin-auth-title" className="text-2xl font-bold tracking-tight pt-1">
            {stage === 'forbidden'
              ? 'Administrator Access Required'
              : formMode === 'signup'
                ? 'Create Operator Account'
                : 'Operations Admin Sign In'}
          </h1>
          <p className="text-xs text-[#B0B0B0] leading-relaxed">
            {stage === 'forbidden'
              ? 'Only authorized operators with administrator access can enter the Operations Desk.'
              : 'Sign in with your operator credentials to manage shipments, checkpoints, and customer updates.'}
          </p>
        </div>

        <div className="p-7">
          {stage === 'checking' && (
            <div className="py-8 text-center text-sm text-[#616161]">
              Verifying operator session...
            </div>
          )}

          {stage === 'unconfigured' && (
            <div className="space-y-4">
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl bg-[#FBE7E3] border border-[#EF3B24]/30 px-4 py-3 text-xs text-[#C92F18]"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Authentication service is temporarily unavailable for this deployment. Please
                  contact your system administrator.
                </span>
              </div>
              <button
                type="button"
                onClick={() => void checkExistingSession()}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#191919] text-white text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry Connection</span>
              </button>
            </div>
          )}

          {stage === 'forbidden' && pendingUser && (
            <div className="space-y-4">
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900"
              >
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <div className="space-y-1">
                  <div className="font-semibold">
                    Signed in as {pendingUser.email || pendingUser.id}
                  </div>
                  <div>
                    This account does not currently have administrator permissions. Ask your
                    operations administrator to enable admin access for your account, then select
                    Re-check Access.
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void checkExistingSession()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-lg bg-[#EF3B24] hover:bg-[#C92F18] text-white text-xs font-semibold cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Re-check Access</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleSignOutPending()}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-lg border border-black/15 hover:border-[#191919] text-xs font-semibold text-[#191919] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          )}

          {stage === 'signin' && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl bg-[#FBE7E3] border border-[#EF3B24]/30 px-4 py-3 text-xs text-[#C92F18]"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {notice && (
                <div
                  role="status"
                  className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-800"
                >
                  {notice}
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="admin-email" className="block text-xs font-semibold text-[#191919]">
                  Email address
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operator@haultrex.com"
                  required
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F9F9F9] border border-black/15 text-sm text-[#191919] focus:outline-none focus:border-[#EF3B24]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-[#191919]"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={formMode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={formMode === 'signup' ? 'Minimum 6 characters' : 'Enter your password'}
                    required
                    className="w-full min-h-[44px] pl-3.5 pr-11 rounded-lg bg-[#F9F9F9] border border-black/15 text-sm text-[#191919] focus:outline-none focus:border-[#EF3B24]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#616161] hover:text-[#191919] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-lg bg-[#EF3B24] hover:bg-[#C92F18] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Signing in...'
                    : formMode === 'signup'
                      ? 'Create Account'
                      : 'Sign In'}
                </span>
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setFormMode((m) => (m === 'signin' ? 'signup' : 'signin'));
                    setError('');
                    setNotice('');
                  }}
                  className="text-xs font-medium text-[#616161] hover:text-[#EF3B24] cursor-pointer"
                >
                  {formMode === 'signin'
                    ? 'Need operator access? Register account'
                    : 'Already have an account? Sign in'}
                </button>
              </div>

              <div className="pt-2 border-t border-black/8 flex items-center justify-between text-xs text-[#616161]">
                <a href="/tracking" className="hover:text-[#EF3B24] font-medium">
                  ← Back to Track Shipment
                </a>
                <a href="/" className="hover:text-[#191919]">
                  Public site
                </a>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
