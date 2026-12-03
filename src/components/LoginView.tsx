import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  FlaskConical,
  KeyRound,
  LogIn,
  ScanFace,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import labPhotoImg from '../assets/images/division_microbiology_lab_1794750571817.jpg';
import { api } from '../lib/api.ts';
import { useI18n } from '../lib/i18n.tsx';
import { PORTAL_CONTENT } from '../lib/portalContent.ts';
import { getSiteText } from '../lib/siteTranslations.ts';
import { CameraFaceCapture } from './CameraFaceCapture.tsx';
import type {
  AuthConfigResponse,
  AuthSessionResponse,
  DemoPersonaRole,
} from '../types/hvisa.ts';

type AuthScreenMode = 'login' | 'register' | 'forgot';

interface LoginViewProps {
  authConfig?: AuthConfigResponse;
  onAuthenticated: (session: AuthSessionResponse) => void;
  initialScreen?: AuthScreenMode;
  pendingScreenLabel?: string | null;
  onBackToHome: () => void;
}

export function LoginView({
  authConfig,
  onAuthenticated,
  initialScreen = 'login',
  pendingScreenLabel = null,
  onBackToHome,
}: LoginViewProps) {
  const { lang, translateRoleShort } = useI18n();
  const content = PORTAL_CONTENT[lang] ?? PORTAL_CONTENT.en;
  const l = content.login;
  const st = getSiteText(lang);
  const sl = st.login;

  const [fetchedAuthConfig, setFetchedAuthConfig] = useState<AuthConfigResponse | null>(null);
  const [loadingAuthConfig, setLoadingAuthConfig] = useState(false);

  const effectiveAuthConfig =
    authConfig && authConfig.demoPersonas.length > 0 ? authConfig : fetchedAuthConfig ?? authConfig;
  const demoAccessEnabled = effectiveAuthConfig?.demoAccessEnabled ?? false;
  const demoPersonas = effectiveAuthConfig?.demoPersonas ?? [];

  useEffect(() => {
    if (authConfig && authConfig.demoPersonas.length > 0) return;
    let cancelled = false;
    setLoadingAuthConfig(true);
    api
      .getAuthConfig()
      .then((cfg) => {
        if (!cancelled) setFetchedAuthConfig(cfg);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingAuthConfig(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authConfig]);

  const [screen, setScreen] = useState<AuthScreenMode>(initialScreen);
  const [loginMethod, setLoginMethod] = useState<'password' | 'face'>('password');

  // Password login state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Camera face login state
  const [faceUsername, setFaceUsername] = useState('');

  // Register state (strictly standard LABORATORY_USER on server)
  const [regMethod, setRegMethod] = useState<'face' | 'password'>('face');
  const [regUsername, setRegUsername] = useState('');
  const [regDisplayName, setRegDisplayName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regFaceCapture, setRegFaceCapture] = useState<{
    captureDataUrl: string;
    descriptor: number[];
    livenessScore: number;
    label?: string;
  } | null>(null);

  // Forgot password state (OTP never shown in API response)
  const [forgotUsername, setForgotUsername] = useState('');
  const [forgotEmail, setForgotEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [resendCount, setResendCount] = useState(0);

  const [busy, setBusy] = useState(false);
  const [busyDemoRole, setBusyDemoRole] = useState<DemoPersonaRole | null>(null);
  const [banner, setBanner] = useState<{
    type: 'error' | 'success' | 'info';
    text: string;
  } | null>(null);
  const [imgError, setImgError] = useState(false);

  const clearFeedback = () => setBanner(null);

  const fc = st.faceCamera;
  const cameraCopy = {
    startingCamera: fc.startingCamera,
    cameraUnavailable: fc.cameraUnavailable,
    cameraHint: fc.cameraHint,
    retryCameraBtn: fc.retryCameraBtn,
    shutterBtn: fc.shutterBtn,
    retakeBtn: fc.retakeBtn,
    confirmLoginBtn: fc.confirmLoginBtn,
    confirmEnrollBtn: fc.confirmEnrollBtn,
    processingBtn: fc.processingBtn,
    labelPrompt: fc.labelPrompt,
    qualityGood: fc.qualityGood,
    qualityLowLight: fc.qualityLowLight,
    qualityTooBright: fc.qualityTooBright,
    qualityLowDetail: fc.qualityLowDetail,
    capturedPreviewAlt: fc.capturedPreviewAlt,
    liveFeedAlt: fc.liveFeedAlt,
    livenessLabel: fc.livenessLabel,
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (!username.trim() || !password) {
      setBanner({ type: 'error', text: `${l.usernameLabel} & ${l.passwordLabel}` });
      return;
    }
    setBusy(true);
    try {
      const session = await api.loginWithPassword(username.trim(), password);
      onAuthenticated(session);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Login failed.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleFaceLogin = async (payload: {
    captureDataUrl: string;
    descriptor: number[];
    livenessScore: number;
  }) => {
    clearFeedback();
    setBusy(true);
    try {
      const session = await api.loginWithFace({
        username: faceUsername.trim() || undefined,
        descriptor: payload.descriptor,
        captureDataUrl: payload.captureDataUrl,
        livenessScore: payload.livenessScore,
      });
      onAuthenticated(session);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Face biometric sign-in failed.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDemoAccess = async (personaRole: DemoPersonaRole) => {
    clearFeedback();
    setBusyDemoRole(personaRole);
    try {
      const session = await api.loginAsDemo(personaRole);
      onAuthenticated(session);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Demo access failed.',
      });
    } finally {
      setBusyDemoRole(null);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (regMethod === 'face' && !regFaceCapture) {
      setBanner({ type: 'error', text: fc.cameraCaptureRequired });
      return;
    }
    if (regMethod === 'password' && regPassword !== regConfirmPassword) {
      setBanner({ type: 'error', text: l.passwordMismatchError });
      return;
    }
    setBusy(true);
    try {
      const createdUsername = regUsername.trim();
      const res = await api.registerUser({
        username: createdUsername,
        displayName: regDisplayName.trim(),
        email: regEmail.trim(),
        ...(regMethod === 'password' ? { password: regPassword } : {}),
        preferredLanguage: lang,
        ...(regMethod === 'face' && regFaceCapture ? { faceCapture: regFaceCapture } : {}),
      });
      setUsername(createdUsername);
      setFaceUsername(createdUsername);
      setPassword('');
      setRegPassword('');
      setRegConfirmPassword('');
      setRegFaceCapture(null);
      setScreen('login');
      if (res.user.faceLockEnabled) {
        setLoginMethod('face');
      }
      setBanner({ type: 'success', text: res.message || l.accountCreatedSuccess });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Registration failed.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSendOtp = async (isResend = false) => {
    clearFeedback();
    if (!forgotUsername.trim() || !forgotEmail.trim()) {
      setBanner({ type: 'error', text: l.forgotStep1Desc });
      return;
    }
    setBusy(true);
    try {
      const res = await api.requestPasswordResetOtp(forgotUsername.trim(), forgotEmail.trim());
      setOtpSent(true);
      if (isResend) {
        setResendCount((prev) => Math.min(3, prev + 1));
      }
      setBanner({ type: 'info', text: res.message });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not send reset code.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (forgotNewPassword !== forgotConfirmPassword) {
      setBanner({ type: 'error', text: l.passwordMismatchError });
      return;
    }
    setBusy(true);
    try {
      const res = await api.resetPasswordWithOtp({
        username: forgotUsername.trim(),
        email: forgotEmail.trim(),
        otp: otpInput.trim(),
        newPassword: forgotNewPassword,
      });
      setUsername(forgotUsername.trim());
      setPassword('');
      setOtpSent(false);
      setOtpInput('');
      setForgotNewPassword('');
      setForgotConfirmPassword('');
      setResendCount(0);
      setScreen('login');
      setBanner({ type: 'success', text: res.message });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not reset password.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-[1160px] mx-auto space-y-5">
      {pendingScreenLabel && (
        <div className="bg-[#FDF8EE] border border-[#E5D5B5] rounded-lg px-4 py-3 text-sm text-[#1F2933] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-[#B26A00] shrink-0" />
          <span>
            {l.loginHeading} ({pendingScreenLabel})
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <aside className="lg:col-span-5 bg-white border border-[#DDE3EA] rounded-lg p-6 flex flex-col justify-between gap-5 gov-card">
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">{sl.accessHeading}</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{sl.accessIntro}</p>

            {loadingAuthConfig && demoPersonas.length === 0 && (
              <div className="bg-[#FFF9ED] border border-[#FF9933] rounded-lg p-3.5 text-xs text-slate-700">
                {sl.loadingDemoRoles}
              </div>
            )}

            {demoAccessEnabled && demoPersonas.length > 0 && (
              <div className="bg-[#FFF9ED] border border-[#FF9933] rounded-lg p-4 space-y-3">
                <div className="flex items-start gap-2">
                  <FlaskConical className="w-4 h-4 text-[#B26A00] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-[#1F2933]">{sl.demoBoxTitle}</div>
                    <p className="text-[11px] text-[#1F2933]/80 mt-0.5 leading-relaxed">
                      {sl.demoBoxDesc}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {demoPersonas.map((persona) => (
                    <button
                      key={persona.role}
                      type="button"
                      disabled={busy || busyDemoRole !== null}
                      onClick={() => handleDemoAccess(persona.role)}
                      className="w-full text-left px-3 py-2 bg-white hover:bg-[#FDF8EE] border border-[#E5D5B5] hover:border-[#B26A00] rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      <div className="text-xs font-bold text-[#1F2933] flex items-center justify-between gap-2">
                        <span>
                          {sl.demoRolePrefix} {translateRoleShort(persona.role)}
                        </span>
                        <span className="text-[10px] font-mono text-[#B26A00] shrink-0">
                          {busyDemoRole === persona.role ? sl.launching : sl.launchArrow}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#1F2933]/70 mt-0.5 line-clamp-1">
                        {st.roles[persona.role]?.demoDescription ?? persona.description}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {screen !== 'register' && (
              <div className="pt-1 text-sm text-slate-800">
                {l.noAccountPrompt}{' '}
                <button
                  type="button"
                  onClick={() => {
                    clearFeedback();
                    setScreen('register');
                  }}
                  className="font-bold text-[#0F5A4B] hover:underline cursor-pointer"
                >
                  {l.registerHereLink}
                </button>
              </div>
            )}
          </div>

          <figure className="border border-[#DDE3EA] rounded-lg overflow-hidden bg-[#F6F8FA]">
            {!imgError ? (
              <img
                src={labPhotoImg}
                alt={l.imageAlt}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-36 object-cover"
              />
            ) : (
              <div className="h-36 flex items-center justify-center text-xs text-slate-600 px-4 text-center">
                {l.imageCaption}
              </div>
            )}
            <figcaption className="bg-slate-900 text-white px-3.5 py-2 text-[11px]">
              {sl.figureCaption}
            </figcaption>
          </figure>
        </aside>

        <section className="lg:col-span-7 bg-white border border-[#DDE3EA] rounded-lg p-6 space-y-5 gov-card">
          {banner && (
            <div
              role="alert"
              className={`px-4 py-3 rounded-lg border text-sm flex items-start gap-2 ${
                banner.type === 'error'
                  ? 'bg-[#FDF2F2] border-[#B3261E] text-[#B3261E]'
                  : banner.type === 'success'
                  ? 'bg-[#F1F9F1] border-[#138808] text-[#0F5A4B]'
                  : 'bg-[#FFF9ED] border-[#FF9933] text-[#222B33]'
              }`}
            >
              {banner.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{banner.text}</span>
            </div>
          )}

          {screen === 'login' && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-[#222B33]">{l.loginHeading}</h1>
                <p className="text-xs text-[#222B33]/75 mt-1">
                  {loginMethod === 'password' ? sl.passwordLoginSub : fc.cameraLoginSub}
                </p>
              </div>

              {/* Touch-friendly Segmented Login Method Switcher */}
              <div
                role="tablist"
                aria-label={l.chooseMethodLabel}
                className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[#EEF2F6] border border-[#DDE3EA]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={loginMethod === 'password'}
                  onClick={() => {
                    clearFeedback();
                    setLoginMethod('password');
                  }}
                  className={`min-h-[48px] px-3 py-2.5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 touch-manipulation active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap ${
                    loginMethod === 'password'
                      ? 'bg-[#0F5A4B] text-white shadow-sm'
                      : 'bg-transparent text-[#1F2933] hover:bg-white/70'
                  }`}
                >
                  <KeyRound className="w-4 h-4 shrink-0" />
                  <span>{fc.passwordTab}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={loginMethod === 'face'}
                  onClick={() => {
                    clearFeedback();
                    if (username.trim() && !faceUsername) {
                      setFaceUsername(username.trim());
                    }
                    setLoginMethod('face');
                  }}
                  className={`min-h-[48px] px-3 py-2.5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 touch-manipulation active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap ${
                    loginMethod === 'face'
                      ? 'bg-[#0F5A4B] text-white shadow-sm'
                      : 'bg-transparent text-[#1F2933] hover:bg-white/70'
                  }`}
                >
                  <ScanFace className="w-4 h-4 shrink-0" />
                  <span>{fc.cameraTab}</span>
                </button>
              </div>

              {loginMethod === 'password' ? (
                <form onSubmit={handlePasswordSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="login-username"
                      className="block text-sm font-semibold text-[#222B33] mb-1.5"
                    >
                      {l.usernameLabel}
                    </label>
                    <input
                      id="login-username"
                      type="text"
                      required
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder={l.usernamePlaceholder}
                      className="w-full min-h-[46px] text-base border border-[#222B33]/40 rounded-xl px-3.5 py-2.5 bg-white text-[#222B33] focus:outline-2 focus:outline-[#FF9933]"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="login-password"
                        className="block text-sm font-semibold text-[#222B33]"
                      >
                        {l.passwordLabel}
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          clearFeedback();
                          setForgotUsername(username.trim());
                          setScreen('forgot');
                        }}
                        className="min-h-[36px] px-1 text-xs font-bold text-[#0F5A4B] hover:underline cursor-pointer"
                      >
                        {l.forgotPasswordLink}
                      </button>
                    </div>
                    <div className="relative flex items-center">
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full min-h-[46px] text-base border border-[#222B33]/40 rounded-xl pl-3.5 pr-24 py-2.5 bg-white text-[#222B33] focus:outline-2 focus:outline-[#FF9933]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-2 min-h-[36px] px-2.5 py-1 text-xs font-semibold text-[#222B33] hover:bg-[#FAF8F3] border border-[#E6E2D8] rounded-lg inline-flex items-center gap-1 cursor-pointer"
                      >
                        {showPassword ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>{l.hidePasswordBtn}</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>{l.showPasswordBtn}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={busy || busyDemoRole !== null}
                    className="w-full min-h-[48px] py-3 text-base font-bold bg-[#0F5A4B] hover:bg-[#0B463A] active:scale-[0.98] touch-manipulation disabled:opacity-50 text-white rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer transition-transform"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{busy ? l.loggingInBtn : l.loginSubmitBtn}</span>
                  </button>
                </form>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="face-login-username"
                      className="block text-sm font-semibold text-[#222B33] mb-1.5"
                    >
                      {fc.optionalUsernameLabel}
                    </label>
                    <input
                      id="face-login-username"
                      type="text"
                      autoComplete="username"
                      value={faceUsername}
                      onChange={(e) => setFaceUsername(e.target.value)}
                      placeholder={l.usernamePlaceholder}
                      className="w-full min-h-[46px] text-base border border-[#222B33]/40 rounded-xl px-3.5 py-2.5 bg-white text-[#222B33] focus:outline-2 focus:outline-[#FF9933]"
                    />
                    <p className="text-[11px] text-[#222B33]/70 mt-1">{fc.optionalUsernameHint}</p>
                  </div>

                  <CameraFaceCapture
                    mode="login"
                    busy={busy || busyDemoRole !== null}
                    copy={cameraCopy}
                    onCaptureConfirmed={handleFaceLogin}
                  />
                </div>
              )}

              <div className="pt-2 border-t border-[#E6E2D8] flex flex-wrap items-center justify-between gap-3 text-sm">
                <div>
                  <span className="text-[#222B33]/80">{l.newUserPrompt} </span>
                  <button
                    type="button"
                    onClick={() => {
                      clearFeedback();
                      setScreen('register');
                    }}
                    className="min-h-[44px] px-1 font-bold text-[#0F5A4B] hover:underline cursor-pointer"
                  >
                    {l.registerLink}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={onBackToHome}
                  className="min-h-[44px] px-2 inline-flex items-center gap-1 font-bold text-[#0F5A4B] hover:underline cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{l.backToHomeLink}</span>
                </button>
              </div>
            </div>
          )}

          {/* MODE 2: REGISTER (Public self-registration locked to LABORATORY_USER) */}
          {screen === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h1 className="text-2xl font-bold text-[#222B33]">{l.registerHeading}</h1>
                <button
                  type="button"
                  onClick={() => {
                    clearFeedback();
                    setScreen('login');
                  }}
                  className="text-xs font-bold text-[#0F5A4B] hover:underline cursor-pointer"
                >
                  {l.alreadyHaveAccount}
                </button>
              </div>

              <div className="bg-[#F7F8F9] border border-[#DDE3EA] rounded-lg px-3.5 py-2.5 text-xs text-[#1F2933]/85 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0F5A4B] shrink-0 mt-0.5" />
                <span>
                  {sl.registerRoleNoticePrefix}{' '}
                  <strong>{translateRoleShort('LABORATORY_USER')}</strong>{' '}
                  {sl.registerRoleNoticeSuffix}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-sm font-semibold text-[#222B33] mb-1">
                    {l.usernameLabel}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    placeholder="analyst02"
                    className="w-full text-sm border border-[#222B33]/40 rounded-lg px-3 py-2 bg-white text-[#222B33] focus:outline-2 focus:outline-[#FF9933]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#222B33] mb-1">
                    {l.displayNameLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={regDisplayName}
                    onChange={(e) => setRegDisplayName(e.target.value)}
                    placeholder="Dr. Meera Deshmukh"
                    className="w-full text-sm border border-[#222B33]/40 rounded-lg px-3 py-2 bg-white text-[#222B33] focus:outline-2 focus:outline-[#FF9933]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#222B33] mb-1">
                  {l.emailLabel}
                </label>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="name@institution.org"
                  className="w-full text-sm border border-[#222B33]/40 rounded-lg px-3 py-2 bg-white text-[#222B33] focus:outline-2 focus:outline-[#FF9933]"
                />
              </div>

              {/* Touch-friendly Registration Method Switcher: Face Cam (No Password) vs Password Setup */}
              <div
                role="tablist"
                aria-label={l.chooseMethodLabel}
                className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[#EEF2F6] border border-[#DDE3EA]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={regMethod === 'face'}
                  onClick={() => {
                    clearFeedback();
                    setRegMethod('face');
                  }}
                  className={`min-h-[48px] px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 touch-manipulation active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap ${
                    regMethod === 'face'
                      ? 'bg-[#0F5A4B] text-white shadow-sm'
                      : 'bg-transparent text-[#1F2933] hover:bg-white/70'
                  }`}
                >
                  <ScanFace className="w-4 h-4 shrink-0" />
                  <span>{fc.regWithFaceTab}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={regMethod === 'password'}
                  onClick={() => {
                    clearFeedback();
                    setRegMethod('password');
                  }}
                  className={`min-h-[48px] px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 touch-manipulation active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap ${
                    regMethod === 'password'
                      ? 'bg-[#0F5A4B] text-white shadow-sm'
                      : 'bg-transparent text-[#1F2933] hover:bg-white/70'
                  }`}
                >
                  <KeyRound className="w-4 h-4 shrink-0" />
                  <span>{fc.regWithPasswordTab}</span>
                </button>
              </div>

              {regMethod === 'password' ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-sm font-semibold text-[#222B33] mb-1">
                        {l.passwordLabel}
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="w-full min-h-[44px] text-sm border border-[#222B33]/40 rounded-xl px-3 py-2 bg-white text-[#222B33] focus:outline-2 focus:outline-[#FF9933]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#222B33] mb-1">
                        {l.confirmPasswordLabel}
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        className="w-full min-h-[44px] text-sm border border-[#222B33]/40 rounded-xl px-3 py-2 bg-white text-[#222B33] focus:outline-2 focus:outline-[#FF9933]"
                      />
                    </div>
                  </div>
                  <div className="text-xs text-[#222B33]/75">{l.passwordRuleHint}</div>
                </>
              ) : (
                <div className="space-y-3">
                  <div className="text-xs font-medium text-[#0F5A4B] bg-[#EEF7F5] border border-[#CBE4DD] rounded-xl px-3.5 py-2.5 flex items-center gap-2">
                    <ScanFace className="w-4 h-4 shrink-0" />
                    <span>{fc.regFaceNoPasswordNote}</span>
                  </div>

                  {regFaceCapture ? (
                    <div className="flex items-center justify-between gap-3 bg-white border border-[#CBE4DD] rounded-xl p-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={regFaceCapture.captureDataUrl}
                          alt={fc.capturedPreviewAlt}
                          className="w-20 h-15 rounded-lg object-cover border border-[#DDE3EA] shrink-0"
                        />
                        <div className="text-xs sm:text-sm text-[#0F5A4B] font-semibold leading-snug">
                          {fc.regFaceReady}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setRegFaceCapture(null)}
                        aria-label={fc.retakeBtn}
                        className="min-h-[44px] px-3.5 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E5B8B5] text-xs font-bold text-[#B3261E] hover:bg-[#FDF2F2] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>{fc.retakeBtn}</span>
                      </button>
                    </div>
                  ) : (
                    <CameraFaceCapture
                      mode="enroll"
                      busy={busy}
                      copy={cameraCopy}
                      defaultLabel="Registration Capture"
                      onCaptureConfirmed={(payload) => {
                        setRegFaceCapture(payload);
                      }}
                    />
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={onBackToHome}
                  className="min-h-[44px] px-2 inline-flex items-center gap-1 text-sm font-bold text-[#0F5A4B] hover:underline cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{l.backToHomeLink}</span>
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[48px] px-6 py-2.5 text-sm font-bold bg-[#138808] hover:bg-[#0F5A4B] active:scale-[0.98] touch-manipulation disabled:opacity-50 text-white rounded-xl inline-flex items-center gap-2 cursor-pointer transition-transform"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{busy ? l.creatingAccountBtn : l.createAccountBtn}</span>
                </button>
              </div>
            </form>
          )}

          {/* MODE 3: FORGOT PASSWORD (Secure OTP reset — code never disclosed in HTTP response) */}
          {screen === 'forgot' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h1 className="text-2xl font-bold text-[#222B33]">{l.forgotHeading}</h1>
                <button
                  type="button"
                  onClick={() => {
                    clearFeedback();
                    setOtpSent(false);
                    setScreen('login');
                  }}
                  className="text-xs font-bold text-[#0F5A4B] hover:underline cursor-pointer"
                >
                  {l.backToLoginLink}
                </button>
              </div>

              <p className="text-sm text-[#222B33]/85">{l.forgotStep1Desc}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-sm font-semibold text-[#222B33] mb-1">
                    {l.usernameLabel}
                  </label>
                  <input
                    type="text"
                    value={forgotUsername}
                    onChange={(e) => setForgotUsername(e.target.value)}
                    placeholder={l.usernamePlaceholder}
                    className="w-full text-sm border border-[#222B33]/40 rounded-lg px-3 py-2 bg-white text-[#222B33] focus:outline-2 focus:outline-[#FF9933]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#222B33] mb-1">
                    {l.registeredEmailLabel}
                  </label>
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="name@institution.org"
                    className="w-full text-sm border border-[#222B33]/40 rounded-lg px-3 py-2 bg-white text-[#222B33] focus:outline-2 focus:outline-[#FF9933]"
                  />
                </div>
              </div>

              {!otpSent ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSendOtp(false)}
                  className="px-5 py-2.5 text-sm font-bold bg-[#0F5A4B] hover:bg-[#0B463A] disabled:opacity-50 text-white rounded-lg inline-flex items-center gap-2 cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>{busy ? l.sendingOtpBtn : l.sendOtpBtn}</span>
                </button>
              ) : (
                <form
                  onSubmit={handleResetPasswordSubmit}
                  className="space-y-4 pt-2 border-t border-[#E6E2D8]"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-end">
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-semibold text-[#222B33] mb-1">
                        {l.otpInputLabel}
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={6}
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value)}
                        placeholder="000000"
                        className="w-full font-mono text-base tracking-widest border border-[#222B33]/40 rounded-lg px-3 py-2 bg-white text-[#222B33] focus:outline-2 focus:outline-[#FF9933]"
                      />
                    </div>
                    <div>
                      <button
                        type="button"
                        disabled={busy || resendCount >= 3}
                        onClick={() => handleSendOtp(true)}
                        className="w-full px-3 py-2.5 text-xs font-bold border border-[#0F5A4B] text-[#0F5A4B] bg-white hover:bg-[#FAF8F3] disabled:opacity-40 rounded-lg cursor-pointer"
                      >
                        {l.resendOtpBtn} ({resendCount}/3)
                      </button>
                    </div>
                  </div>
                  <div className="text-xs text-[#222B33]/75">{l.resendLimitNote}</div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-sm font-semibold text-[#222B33] mb-1">
                        {l.newPasswordLabel}
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={forgotNewPassword}
                        onChange={(e) => setForgotNewPassword(e.target.value)}
                        className="w-full text-sm border border-[#222B33]/40 rounded-lg px-3 py-2 bg-white text-[#222B33] focus:outline-2 focus:outline-[#FF9933]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#222B33] mb-1">
                        {l.confirmNewPasswordLabel}
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={forgotConfirmPassword}
                        onChange={(e) => setForgotConfirmPassword(e.target.value)}
                        className="w-full text-sm border border-[#222B33]/40 rounded-lg px-3 py-2 bg-white text-[#222B33] focus:outline-2 focus:outline-[#FF9933]"
                      />
                    </div>
                  </div>
                  <div className="text-xs text-[#222B33]/75">{l.passwordRuleHint}</div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 text-sm font-bold bg-[#0F5A4B] hover:bg-[#0B463A] disabled:opacity-50 text-white rounded-lg cursor-pointer"
                  >
                    {l.resetPasswordBtn}
                  </button>
                </form>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
