import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { API_BASE_URL } from '../App';
import PoweredByNext from './PoweredByNext';
import LegalModal, { LegalTab } from './LegalModal';

interface AuthProps {
  mode: 'login' | 'signup';
  onBack: () => void;
  onSwitchMode: (mode: 'login' | 'signup') => void;
  onSuccess: () => void;
  onPayment: (userData: any) => void;
}

const GRADE_OPTIONS = [
  'Primary 1 (Age 5–6)',
  'Primary 2 (Age 6–7)',
  'Primary 3 (Age 7–8)',
  'Primary 4 (Age 8–9)',
  'Primary 5 (Age 9–10)',
  'Primary 6 (Age 10–11)',
  'JSS 1',
  'JSS 2',
  'JSS 3',
  'SSS 1',
  'SSS 2',
  'SSS 3',
  'Independent / Adult',
];

const Auth: React.FC<AuthProps> = ({ mode, onBack, onSwitchMode, onSuccess, onPayment }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [schools, setSchools] = useState<any[]>([]);
  const [selectedSchool, setSelectedSchool] = useState('');
  const [selectedGrade, setSelectedGrade] = useState('JSS 1');
  const [guardianConsent, setGuardianConsent] = useState(false);
  const [schoolError, setSchoolError] = useState(false);

  // Secure 2-step PIN password reset flow: 'form' -> 'request-pin' -> 'verify-pin'
  const [authView, setAuthView] = useState<'form' | 'request-pin' | 'verify-pin'>('form');
  const [loginMethod, setLoginMethod] = useState<'email' | 'code'>('email');
  const [studentCode, setStudentCode] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [resetPin, setResetPin] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);

  const isOthersSelected = selectedSchool.trim().toLowerCase() === 'others';

  const API_URL = `${API_BASE_URL}/api/auth`;
  const SCHOOLS_URL = `${API_BASE_URL}/api/schools`;

  React.useEffect(() => {
    const fetchSchools = async () => {
      try {
        const response = await fetch(SCHOOLS_URL);
        if (response.ok) {
          const data = await response.json();
          setSchools(data);
        }
      } catch (err) {
        console.error('Error fetching schools:', err);
      }
    };
    fetchSchools();

    // If an instructor was selected from landing page, default to "Others" (Independent)
    if (mode === 'signup' && localStorage.getItem('selectedInstructor')) {
      setSelectedSchool('Others');
    }
  }, [mode]);

  React.useEffect(() => {
    if (mode === 'signup' && selectedSchool.trim() !== '' && !isOthersSelected) {
      const exists = schools.some(s => s.name.toLowerCase() === selectedSchool.toLowerCase());
      setSchoolError(!exists);
    } else {
      setSchoolError(false);
    }
  }, [selectedSchool, schools, mode, isOthersSelected]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Step 1 of Forgot Password: Request 6-digit PIN via email
      if (authView === 'request-pin') {
        const response = await fetch(`${API_URL}/forgot-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: resetEmail.trim().toLowerCase() }),
        });
        const data = await response.json();
        if (response.ok) {
          toast.success(data.message || 'Check your email for your 6-digit reset PIN.');
          setAuthView('verify-pin');
        } else {
          toast.error(data.message || 'Could not send reset PIN');
        }
        return;
      }

      // Step 2 of Forgot Password: Verify 6-digit PIN + set new password
      if (authView === 'verify-pin') {
        if (newPassword.length < 8) {
          toast.error('New password must be at least 8 characters long.');
          return;
        }
        const response = await fetch(`${API_URL}/reset-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: resetEmail.trim().toLowerCase(),
            pin: resetPin.trim(),
            newPassword,
          }),
        });
        const data = await response.json();
        if (response.ok) {
          toast.success('Password updated! You can now sign in.');
          setResetPin('');
          setNewPassword('');
          setAuthView('form');
        } else {
          toast.error(data.message || 'Error updating password');
        }
        return;
      }

      // Standard Login / Signup
      if (mode === 'login' && loginMethod === 'code') {
        const cleanedCode = studentCode.trim().toUpperCase();
        if (!/^[A-Z0-9]{5}$/.test(cleanedCode)) {
          toast.error('Please enter your 5-character alphanumeric student code.');
          return;
        }
        const response = await fetch(`${API_URL}/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ loginCode: cleanedCode }),
        });
        const data = await response.json();
        if (response.ok) {
          localStorage.setItem('token', data.token);
          localStorage.setItem('userData', JSON.stringify(data.user));
          onSuccess();
        } else {
          toast.error(data.message || 'Invalid student login code');
        }
        return;
      }

      const formData = new FormData(e.currentTarget as HTMLFormElement);
      const rawIdentifier = String(formData.get('email') || '').trim();
      const email = rawIdentifier.toLowerCase();
      const password = String(formData.get('password') || '');

      if (mode === 'login' && /^[A-Za-z0-9]{5}$/.test(rawIdentifier)) {
        const response = await fetch(`${API_URL}/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ loginCode: rawIdentifier.toUpperCase() }),
        });
        const data = await response.json();
        if (response.ok) {
          localStorage.setItem('token', data.token);
          localStorage.setItem('userData', JSON.stringify(data.user));
          onSuccess();
        } else {
          toast.error(data.message || 'Invalid student login code');
        }
        return;
      }

      if (mode === 'login' && !password) {
        toast.error('Please enter your password or use your 5-character student code.');
        return;
      }
      const fullName = formData.get('fullName') ? String(formData.get('fullName')).trim() : undefined;
      const schoolCode = formData.get('schoolCode') ? String(formData.get('schoolCode')).trim() : undefined;

      if (mode === 'signup') {
        if (password.length < 8) {
          toast.error('Password must be at least 8 characters long.');
          return;
        }
        if (!guardianConsent) {
          toast.error('Please accept the Terms, Privacy Policy & Parental/School Consent to create an account.');
          return;
        }
      }

      let schoolName = mode === 'signup' ? selectedSchool : undefined;
      if (mode === 'signup') {
        if (isOthersSelected) {
          schoolName = 'Independent';
        } else {
          const match = schools.find(s => s.name.toLowerCase() === selectedSchool.toLowerCase());
          if (match) schoolName = match.name;
        }
      }

      if (mode === 'signup' && !isOthersSelected && schoolError) {
        toast.error('Please select a registered institution or choose "Others"');
        return;
      }

      // Independent user signing up -> hand over form data to payment plan flow
      if (mode === 'signup' && isOthersSelected) {
        onPayment({
          fullName,
          email,
          password,
          schoolName,
          grade: selectedGrade,
          guardianConsent: true,
        });
        return;
      }

      const endpoint = mode === 'signup' ? '/register' : '/login';
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          fullName,
          schoolName,
          schoolCode,
          grade: mode === 'signup' ? selectedGrade : undefined,
          guardianConsent: mode === 'signup' ? guardianConsent : undefined,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('userData', JSON.stringify(data.user));
        onSuccess();
      } else {
        toast.error(data.message || 'Authentication failed');
      }
    } catch (err) {
      console.error('Auth error:', err);
      toast.error('Could not connect to authentication server');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6 relative overflow-hidden font-inter">
      {/* Background Decor */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-600/10 rounded-full blur-[100px] -mr-48 -mt-48"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-cyan-600/10 rounded-full blur-[100px] -ml-48 -mb-48"></div>

      <div className="w-full max-w-lg relative animate-in zoom-in-95 fade-in duration-500 my-12">
        <button
          onClick={onBack}
          className="mb-4 text-slate-400 hover:text-white flex items-center space-x-2 font-bold transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" /></svg>
          <span>Back to Home</span>
        </button>

        <div className="bg-slate-800 border border-slate-700 p-8 md:p-12 rounded-[3rem] shadow-2xl relative overflow-hidden">
          <div className="text-center mb-8">
            <button onClick={onBack} className="mx-auto mb-5 hover:scale-105 transition-transform flex flex-col items-end group">
              <img src="/logo.png" alt="FutureLab" className="h-12 w-auto object-contain" />
              <PoweredByNext className="-mt-1 mr-1 opacity-60 group-hover:opacity-100 transition-opacity" />
            </button>
            <h2 className="text-3xl md:text-4xl font-black text-white tracking-tight">
              {authView === 'request-pin'
                ? 'Reset Password'
                : authView === 'verify-pin'
                  ? 'Enter Verification PIN'
                  : mode === 'login'
                    ? 'Welcome back.'
                    : 'Get Started'}
            </h2>
            <p className="text-slate-400 font-medium mt-2 text-sm">
              {authView === 'request-pin'
                ? 'We will email a 6-digit single-use PIN to verify your identity.'
                : authView === 'verify-pin'
                  ? `Enter the 6-digit PIN sent to ${resetEmail} and choose a new password.`
                  : mode === 'login'
                    ? 'Continue your engineering mastery.'
                    : 'Create your learner account — school code or independent plan.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {authView === 'request-pin' ? (
              <div>
                <label htmlFor="auth-reset-email" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">
                  Account Email Address
                </label>
                <input
                  id="auth-reset-email"
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="yourname@email.com"
                  required
                  className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-6 py-4 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-all font-medium"
                />
              </div>
            ) : authView === 'verify-pin' ? (
              <>
                <div>
                  <label htmlFor="auth-verify-email" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">
                    Email Address
                  </label>
                  <input
                    id="auth-verify-email"
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    required
                    className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-6 py-4 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-all font-medium"
                  />
                </div>
                <div>
                  <label htmlFor="auth-reset-pin" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">
                    6-Digit Verification PIN
                  </label>
                  <input
                    id="auth-reset-pin"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    pattern="\d{6}"
                    value={resetPin}
                    onChange={(e) => setResetPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    required
                    className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-6 py-4 text-white tracking-[0.4em] text-center text-lg font-black placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-all"
                  />
                </div>
                <div>
                  <label htmlFor="auth-new-password" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">
                    New Password (min 8 characters)
                  </label>
                  <div className="relative">
                    <input
                      id="auth-new-password"
                      type={showPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      minLength={8}
                      required
                      className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-6 py-4 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-all font-medium pr-14"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
                    >
                      {showPassword ? '🙈' : '👁️'}
                    </button>
                  </div>
                </div>
                <div className="text-right">
                  <button
                    type="button"
                    onClick={() => setAuthView('request-pin')}
                    className="text-xs font-bold text-indigo-400 hover:underline"
                  >
                    Didn&apos;t get a PIN? Request a new one
                  </button>
                </div>
              </>
            ) : (
              <>
                {mode === 'login' && (
                  <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-900/90 border border-slate-700 rounded-2xl">
                    <button
                      type="button"
                      onClick={() => setLoginMethod('email')}
                      className={`py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${loginMethod === 'email'
                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                        : 'text-slate-400 hover:text-white'
                        }`}
                    >
                      Email &amp; Password
                    </button>
                    <button
                      type="button"
                      onClick={() => setLoginMethod('code')}
                      className={`py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${loginMethod === 'code'
                        ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20'
                        : 'text-slate-400 hover:text-white'
                        }`}
                    >
                      5-Char Student Code
                    </button>
                  </div>
                )}

                {mode === 'login' && loginMethod === 'code' ? (
                  <div>
                    <label htmlFor="auth-student-code" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">
                      5-Character Student Access Code
                    </label>
                    <input
                      id="auth-student-code"
                      type="text"
                      maxLength={5}
                      value={studentCode}
                      onChange={(e) => setStudentCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5))}
                      placeholder="A7K9P"
                      required
                      className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-6 py-4 text-white tracking-[0.45em] text-center text-xl font-black uppercase placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all"
                    />
                    {/* <p className="text-xs text-slate-400 mt-2 text-center">
                      Enter your 5-character code.
                    </p> */}
                  </div>
                ) : (
                  <>
                    {mode === 'signup' && (
                      <>
                        <div>
                          <label htmlFor="auth-fullname" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">
                            Full Name
                          </label>
                          <input
                            id="auth-fullname"
                            type="text"
                            name="fullName"
                            placeholder="Ada Okafor"
                            required
                            className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-6 py-4 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all font-medium"
                          />
                        </div>

                        <div>
                          <label htmlFor="auth-grade" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">
                            Class / Grade Level
                          </label>
                          <select
                            id="auth-grade"
                            value={selectedGrade}
                            onChange={(e) => setSelectedGrade(e.target.value)}
                            required
                            className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all font-bold"
                          >
                            {GRADE_OPTIONS.map((g) => (
                              <option key={g} value={g}>{g}</option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className={isOthersSelected ? 'md:col-span-3' : 'md:col-span-2'}>
                            <label htmlFor="auth-school" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">
                              Official School
                            </label>
                            <div className="relative group">
                              <input
                                id="auth-school"
                                type="text"
                                list="schools-list"
                                value={selectedSchool}
                                onChange={(e) => setSelectedSchool(e.target.value)}
                                placeholder="Search your school or type Others"
                                required
                                className={`w-full bg-slate-900 border ${schoolError ? 'border-rose-500 ring-4 ring-rose-500/10' : isOthersSelected ? 'border-amber-500/50 focus:border-amber-400 focus:ring-4 focus:ring-amber-500/10' : 'border-slate-700 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10'} rounded-2xl px-6 py-4 text-white placeholder-slate-600 focus:outline-none transition-all font-bold`}
                              />
                              <datalist id="schools-list">
                                {schools.map(s => (
                                  <option key={s._id} value={s.name} />
                                ))}
                                <option value="Others" />
                              </datalist>
                              {schoolError && (
                                <p className="text-[10px] font-black text-rose-500 uppercase tracking-widest mt-2 ml-1">
                                  ⚠️ Institution not registered — select a school or type &quot;Others&quot;
                                </p>
                              )}
                              {isOthersSelected && (
                                <div className="mt-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 leading-relaxed">
                                  <strong className="text-amber-300">Independent Learner Plan:</strong> Partner schools join free with their 4-digit school code. Choosing <strong>Others</strong> takes you to choose a paid Independent plan (starting from ₦15,000 / 3 months via Paystack).
                                </div>
                              )}
                            </div>
                          </div>
                          {!isOthersSelected && (
                            <div className="md:col-span-1">
                              <label htmlFor="auth-school-code" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">
                                School Code
                              </label>
                              <input
                                id="auth-school-code"
                                type="text"
                                name="schoolCode"
                                placeholder="4-Digit"
                                required
                                maxLength={4}
                                pattern="\d{4}"
                                className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-5 py-4 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all font-medium"
                              />
                              <p className="text-[9px] text-slate-400 mt-1.5 ml-1">Ask your teacher or school admin.</p>
                            </div>
                          )}
                        </div>
                      </>
                    )}

                    <div>
                      <label htmlFor="auth-email" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">
                        {mode === 'login' ? 'Email Address or 5-Char Student Code' : 'Email Address'}
                      </label>
                      <input
                        id="auth-email"
                        type={mode === 'login' ? 'text' : 'email'}
                        name="email"
                        placeholder={mode === 'login' ? 'student@futurelab.ng or A7K9P' : 'student@futurelab.ng'}
                        required
                        className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-6 py-4 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all font-medium"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-2 ml-1">
                        <label htmlFor="auth-password" className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                          Password {mode === 'signup' && '(min 8 chars)'}
                        </label>
                        {mode === 'login' && (
                          <button
                            type="button"
                            onClick={() => setAuthView('request-pin')}
                            className="text-[10px] font-black text-indigo-400 uppercase tracking-widest hover:underline"
                          >
                            Forgot?
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          id="auth-password"
                          type={showPassword ? 'text' : 'password'}
                          name="password"
                          placeholder="••••••••"
                          minLength={mode === 'signup' ? 8 : undefined}
                          required={mode === 'signup'}
                          className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-6 py-4 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all font-medium pr-14"
                        />
                        <button
                          type="button"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
                        >
                          {showPassword ? (
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" /></svg>
                          ) : (
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                          )}
                        </button>
                      </div>
                    </div>

                    {mode === 'signup' && (
                      <label htmlFor="auth-consent" className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-900/60 border border-slate-700/70 cursor-pointer">
                        <input
                          id="auth-consent"
                          type="checkbox"
                          checked={guardianConsent}
                          onChange={(e) => setGuardianConsent(e.target.checked)}
                          required
                          className="mt-1 w-4 h-4 rounded accent-indigo-600 shrink-0"
                        />
                        <span className="text-xs text-slate-300 leading-relaxed">
                          I accept the{' '}
                          <button
                            type="button"
                            onClick={() => setLegalTab('terms')}
                            className="text-indigo-400 font-bold underline"
                          >
                            Terms of Service
                          </button>{' '}
                          and{' '}
                          <button
                            type="button"
                            onClick={() => setLegalTab('privacy')}
                            className="text-indigo-400 font-bold underline"
                          >
                            Privacy Policy
                          </button>
                          . If I am under 18, my parent, guardian, or school has approved this account.
                        </span>
                      </label>
                    )}
                  </>
                )}
              </>
            )}

            <button
              type="submit"
              disabled={isLoading || (authView === 'form' && mode === 'signup' && (schoolError || !selectedSchool || !guardianConsent))}
              className={`w-full py-5 ${authView === 'form' && mode === 'signup' && (schoolError || !selectedSchool || !guardianConsent) ? 'bg-slate-700 text-slate-400 cursor-not-allowed' : isOthersSelected && authView === 'form' && mode === 'signup' ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/20'} font-black rounded-2xl shadow-xl transition-all active:scale-95 flex items-center justify-center space-x-3 text-lg`}
            >
              {isLoading ? (
                <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <span>
                  {authView === 'request-pin'
                    ? 'Send 6-Digit Reset PIN'
                    : authView === 'verify-pin'
                      ? 'Verify PIN & Update Password'
                      : mode === 'login'
                        ? 'Sign In'
                        : isOthersSelected
                          ? 'Continue to Plan Selection →'
                          : 'Create Account'}
                </span>
              )}
            </button>

            <div className="text-center mt-6">
              <button
                type="button"
                onClick={() => {
                  if (authView !== 'form') {
                    setAuthView('form');
                  } else {
                    onSwitchMode(mode === 'login' ? 'signup' : 'login');
                  }
                }}
                className="text-sm font-bold text-slate-400 hover:text-white transition-colors"
              >
                {authView !== 'form' ? (
                  <>Back to <span className="text-indigo-400">Sign In</span></>
                ) : mode === 'login' ? (
                  <>Don&apos;t have an account? <span className="text-indigo-400">Create Account</span></>
                ) : (
                  <>Already have an account? <span className="text-indigo-400">Sign In</span></>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {legalTab && <LegalModal initialTab={legalTab} onClose={() => setLegalTab(null)} />}
    </div>
  );
};

export default Auth;
