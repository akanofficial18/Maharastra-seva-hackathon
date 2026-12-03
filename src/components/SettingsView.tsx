import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  LogOut,
  ScanFace,
  ShieldCheck,
  Sliders,
  Trash2,
  Unlock,
  UserPlus,
  Users,
} from 'lucide-react';
import { TRIBAL_LANGUAGES } from '../lib/communityHealthContent.ts';
import { api } from '../lib/api.ts';
import { useI18n } from '../lib/i18n.tsx';
import { ALL_USER_ROLES, getRolePermissions } from '../lib/permissions.ts';
import { PORTAL_CONTENT } from '../lib/portalContent.ts';
import { getSiteText } from '../lib/siteTranslations.ts';
import { CameraFaceCapture } from './CameraFaceCapture.tsx';
import type {
  AdminUserRecord,
  AuthUser,
  FaceCaptureRecord,
  TribalLanguageCode,
  UserRole,
} from '../types/hvisa.ts';

type SettingsSection =
  | 'general'
  | 'password'
  | 'faceLock'
  | 'accessibility'
  | 'session'
  | 'adminUsers';

interface SettingsViewProps {
  currentUser: AuthUser;
  role: UserRole;
  onUserUpdated: (nextUser: AuthUser) => void;
  onGoHome: () => void;
  onLogout: (allDevices?: boolean) => void;
}

export function SettingsView({
  currentUser,
  role,
  onUserUpdated,
  onGoHome,
  onLogout,
}: SettingsViewProps) {
  const {
    lang,
    setLang,
    fontScale,
    increaseFont,
    decreaseFont,
    resetFont,
    highContrast,
    setHighContrast,
    translateRoleShort,
  } = useI18n();

  const content = PORTAL_CONTENT[lang] ?? PORTAL_CONTENT.en;
  const s = content.settings;
  const st = getSiteText(lang);
  const se = st.settingsExtra;
  const fc = st.faceCamera;
  const permissions = getRolePermissions(role);
  const canManageUsers = permissions.canManageUsers && !currentUser.isDemo;

  const [section, setSection] = useState<SettingsSection>('general');

  // Language panel state (kept synced with header switcher)
  const [selectedLang, setSelectedLang] = useState<TribalLanguageCode>(lang);
  useEffect(() => {
    setSelectedLang(lang);
  }, [lang]);

  // Change password state
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPwFields, setShowPwFields] = useState(false);

  // Face Lock stored captures state
  const [faceCaptures, setFaceCaptures] = useState<FaceCaptureRecord[]>([]);
  const [loadingCaptures, setLoadingCaptures] = useState(false);

  // Admin user management state
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('ANALYST');
  const [newUserPassword, setNewUserPassword] = useState('');

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const loadFaceCaptures = useCallback(async () => {
    if (currentUser.isDemo) {
      setFaceCaptures([]);
      return;
    }
    setLoadingCaptures(true);
    try {
      const res = await api.listFaceCaptures();
      setFaceCaptures(res.captures);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to load stored face captures.',
      });
    } finally {
      setLoadingCaptures(false);
    }
  }, [currentUser.isDemo]);

  const loadAdminUsers = useCallback(async () => {
    if (!canManageUsers) return;
    setLoadingUsers(true);
    try {
      const res = await api.adminListUsers();
      setAdminUsers(res.users);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to load user directory.',
      });
    } finally {
      setLoadingUsers(false);
    }
  }, [canManageUsers]);

  useEffect(() => {
    if (section === 'faceLock' && !currentUser.isDemo) {
      void loadFaceCaptures();
    }
  }, [section, currentUser.isDemo, loadFaceCaptures]);

  useEffect(() => {
    if (section === 'adminUsers' && canManageUsers) {
      loadAdminUsers();
    }
  }, [section, canManageUsers, loadAdminUsers]);

  const menuItems: Array<{ id: SettingsSection; label: string; icon: React.ReactNode }> = [
    { id: 'general', label: s.menu.general, icon: <Globe className="w-4 h-4 shrink-0" /> },
    { id: 'password', label: s.menu.password, icon: <KeyRound className="w-4 h-4 shrink-0" /> },
    { id: 'faceLock', label: fc.settingsMenuLabel, icon: <ScanFace className="w-4 h-4 shrink-0" /> },
    { id: 'accessibility', label: s.menu.accessibility, icon: <Sliders className="w-4 h-4 shrink-0" /> },
    { id: 'session', label: s.menu.session, icon: <LogOut className="w-4 h-4 shrink-0" /> },
    ...(canManageUsers
      ? [{ id: 'adminUsers' as const, label: se.adminMenuLabel, icon: <Users className="w-4 h-4 shrink-0" /> }]
      : []),
  ];

  const handleSaveLanguage = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setBusy(true);
    try {
      setLang(selectedLang);
      const res = await api.updateUserPreferences(role, { preferredLanguage: selectedLang });
      onUserUpdated(res.user);
      setFeedback({ type: 'success', text: PORTAL_CONTENT[selectedLang].settings.savedSuccess });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save language preference.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (newPw !== confirmPw) {
      setFeedback({ type: 'error', text: content.login.passwordMismatchError });
      return;
    }
    setBusy(true);
    try {
      const res = await api.changePassword(role, currentPw, newPw);
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      setFeedback({ type: 'success', text: res.message });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update password.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleToggleHighContrast = async () => {
    const nextVal = !highContrast;
    setFeedback(null);
    setHighContrast(nextVal);
    setBusy(true);
    try {
      const res = await api.updateUserPreferences(role, { highContrast: nextVal });
      onUserUpdated(res.user);
      setFeedback({ type: 'success', text: s.savedSuccess });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save accessibility setting.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleAdminCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setBusy(true);
    try {
      await api.adminCreateUser({
        username: newUsername.trim(),
        displayName: newDisplayName.trim(),
        email: newEmail.trim(),
        role: newUserRole,
        password: newUserPassword,
      });
      setNewUsername('');
      setNewDisplayName('');
      setNewEmail('');
      setNewUserPassword('');
      await loadAdminUsers();
      setFeedback({ type: 'success', text: 'User account provisioned successfully.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to create user.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleAdminRoleChange = async (userId: string, nextRole: UserRole) => {
    setFeedback(null);
    setBusy(true);
    try {
      await api.adminUpdateUserRole(userId, nextRole);
      await loadAdminUsers();
      setFeedback({
        type: 'success',
        text: `${st.roles[nextRole].label} — updated`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update role.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleAdminToggleActive = async (userId: string, nextActive: boolean) => {
    setFeedback(null);
    setBusy(true);
    try {
      await api.adminSetUserActive(userId, nextActive);
      await loadAdminUsers();
      setFeedback({
        type: 'success',
        text: nextActive ? 'Account reactivated.' : 'Account deactivated and sessions revoked.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update account status.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleEnrollFaceCapture = async (payload: {
    captureDataUrl: string;
    descriptor: number[];
    livenessScore: number;
    label?: string;
  }) => {
    setFeedback(null);
    setBusy(true);
    try {
      const res = await api.enrollFaceCapture(payload);
      setFaceCaptures(res.captures);
      onUserUpdated(res.user);
      setFeedback({ type: 'success', text: fc.enrollSuccess });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to enroll face capture.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteFaceCapture = async (captureId: string) => {
    setFeedback(null);
    setBusy(true);
    try {
      const res = await api.deleteFaceCapture(captureId);
      setFaceCaptures(res.captures);
      onUserUpdated(res.user);
      setFeedback({ type: 'success', text: fc.deleteCaptureSuccess });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to remove face capture.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDisableFaceLock = async () => {
    setFeedback(null);
    setBusy(true);
    try {
      const res = await api.disableFaceLock();
      setFaceCaptures([]);
      onUserUpdated(res.user);
      setFeedback({ type: 'success', text: fc.disableSuccess });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to disable Face Lock.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleAdminUnlock = async (userId: string) => {
    setFeedback(null);
    setBusy(true);
    try {
      await api.adminUnlockUser(userId);
      await loadAdminUsers();
      setFeedback({ type: 'success', text: 'Account lockout cleared.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to unlock account.',
      });
    } finally {
      setBusy(false);
    }
  };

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

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#222B33]">{s.title}</h1>
        <div className="text-xs text-[#222B33]/75 mt-1 flex items-center gap-1.5">
          <button
            type="button"
            onClick={onGoHome}
            className="text-[#0B5D1E] hover:underline font-medium cursor-pointer"
          >
            {s.breadcrumbHome}
          </button>
          <span aria-hidden="true">›</span>
          <span>{s.breadcrumbSettings}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 bg-white border border-[#DCE1E6] rounded-[4px] overflow-hidden gov-card">
          <nav aria-label={s.title} className="divide-y divide-[#DCE1E6]">
            {menuItems.map((item) => {
              const isActive = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setFeedback(null);
                    setSection(item.id);
                  }}
                  className={`w-full min-h-[48px] px-4 py-3 text-left text-sm flex items-center gap-2.5 cursor-pointer touch-manipulation transition-colors ${
                    isActive
                      ? 'bg-[#EEF5EE] font-bold text-[#0B5D1E]'
                      : 'bg-white text-[#1F2933]/85 hover:bg-[#F7F8F9]'
                  }`}
                >
                  <span className={isActive ? 'text-[#0B5D1E]' : 'text-[#1F2933]/70'}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="lg:col-span-9 space-y-5">
          {feedback && (
            <div
              role="status"
              className={`px-4 py-3 rounded-[4px] border text-sm flex items-center gap-2 ${
                feedback.type === 'error'
                  ? 'bg-[#FDF2F2] border-[#B3261E] text-[#B3261E]'
                  : 'bg-[#F1F9F1] border-[#138808] text-[#0B5D1E]'
              }`}
            >
              {feedback.type === 'error' ? (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {section === 'general' && (
            <section className="bg-white border border-[#DCE1E6] rounded-[4px] p-6 space-y-4 gov-card">
              <h2 className="text-lg font-bold text-[#222B33]">{s.generalHeading}</h2>
              <form onSubmit={handleSaveLanguage} className="space-y-4 max-w-lg">
                <div>
                  <label
                    htmlFor="settings-language-select"
                    className="block text-sm font-semibold text-[#222B33] mb-1.5"
                  >
                    {s.portalLangLabel}
                  </label>
                  <select
                    id="settings-language-select"
                    value={selectedLang}
                    onChange={(e) => setSelectedLang(e.target.value as TribalLanguageCode)}
                    className="w-full text-sm font-semibold border border-[#222B33]/40 rounded-[4px] px-3 py-2.5 bg-white text-[#222B33] focus:outline-2 focus:outline-[#FF9933]"
                  >
                    {TRIBAL_LANGUAGES.map((item) => (
                      <option key={item.code} value={item.code}>
                        {item.nativeLabel} ({item.label})
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-[#222B33]/75 mt-1.5">{s.langSavedToAccountNote}</p>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="px-6 py-2 text-sm font-bold bg-[#0B5D1E] hover:bg-[#094a17] disabled:opacity-50 text-white rounded-[4px] cursor-pointer"
                >
                  {s.saveLangBtn}
                </button>
              </form>
            </section>
          )}

          {section === 'password' && (
            <section className="bg-white border border-[#DCE1E6] rounded-[4px] p-6 space-y-4 gov-card">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-[#222B33]">{s.changePasswordHeading}</h2>
                {!currentUser.isDemo && (
                  <button
                    type="button"
                    onClick={() => setShowPwFields((prev) => !prev)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold border border-[#E6E2D8] rounded-[4px] text-[#222B33] hover:bg-[#FAF8F3] cursor-pointer"
                  >
                    {showPwFields ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>
                      {showPwFields ? content.login.hidePasswordBtn : content.login.showPasswordBtn}
                    </span>
                  </button>
                )}
              </div>

              {currentUser.isDemo ? (
                <div className="p-4 bg-[#FFF9ED] border border-[#FF9933] rounded-[4px] text-sm text-[#1F2933]">
                  {se.demoPasswordDisabled}
                </div>
              ) : (
                <form onSubmit={handleChangePassword} className="space-y-3.5 max-w-lg">
                  <div>
                    <label className="block text-sm font-semibold text-[#222B33] mb-1">
                      {s.currentPasswordLabel}
                    </label>
                    <input
                      type={showPwFields ? 'text' : 'password'}
                      required
                      value={currentPw}
                      onChange={(e) => setCurrentPw(e.target.value)}
                      className="w-full text-sm border border-[#222B33]/40 rounded-[4px] px-3 py-2 bg-white text-[#222B33] focus:outline-2 focus:outline-[#FF9933]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#222B33] mb-1">
                      {s.newPasswordLabel}
                    </label>
                    <input
                      type={showPwFields ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={newPw}
                      onChange={(e) => setNewPw(e.target.value)}
                      className="w-full text-sm border border-[#222B33]/40 rounded-[4px] px-3 py-2 bg-white text-[#222B33] focus:outline-2 focus:outline-[#FF9933]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#222B33] mb-1">
                      {s.confirmPasswordLabel}
                    </label>
                    <input
                      type={showPwFields ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={confirmPw}
                      onChange={(e) => setConfirmPw(e.target.value)}
                      className="w-full text-sm border border-[#222B33]/40 rounded-[4px] px-3 py-2 bg-white text-[#222B33] focus:outline-2 focus:outline-[#FF9933]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-5 py-2.5 text-sm font-bold bg-[#0B5D1E] hover:bg-[#094a17] disabled:opacity-50 text-white rounded-[4px] cursor-pointer"
                  >
                    {s.updatePasswordBtn}
                  </button>
                </form>
              )}
            </section>
          )}

          {section === 'faceLock' && (
            <section className="bg-white border border-[#DCE1E6] rounded-xl p-6 space-y-5 gov-card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#222B33] flex items-center gap-2">
                    <ScanFace className="w-5 h-5 text-[#0F5A4B]" />
                    <span>{fc.settingsHeading}</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-[#222B33]/75 mt-1">{fc.settingsSub}</p>
                </div>
                {!currentUser.isDemo && (
                  <div className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-[#DDE3EA] bg-[#F7FAFC] text-[#1F2933]">
                    {s.faceStatusLabel}{' '}
                    <span className={currentUser.faceLockEnabled ? 'text-[#0F5A4B] font-bold' : 'text-[#B26A00] font-bold'}>
                      {currentUser.faceLockEnabled ? s.faceStatusSet : s.faceStatusNotSet}
                    </span>{' '}
                    ({faceCaptures.length}/5)
                  </div>
                )}
              </div>

              {currentUser.isDemo ? (
                <div className="p-4 bg-[#FFF9ED] border border-[#FF9933] rounded-xl text-sm text-[#1F2933]">
                  {fc.settingsDemoDisabled}
                </div>
              ) : (
                <>
                  <div className="p-3.5 rounded-xl bg-[#F7FAFC] border border-[#DDE3EA] text-xs text-[#1F2933]/85 flex flex-wrap items-center justify-between gap-3">
                    <span>{fc.settingsStorageNote}</span>
                    {faceCaptures.length > 0 && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleDisableFaceLock}
                        className="min-h-[44px] px-4 py-2 text-xs font-bold border border-[#B3261E] text-[#B3261E] bg-white hover:bg-[#FDF2F2] active:scale-[0.98] touch-manipulation rounded-xl cursor-pointer transition-transform disabled:opacity-50 whitespace-nowrap"
                      >
                        {fc.disableAllBtn}
                      </button>
                    )}
                  </div>

                  {/* Stored Captures Gallery */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-[#222B33]">{fc.storedCapturesHeading}</h3>
                    {loadingCaptures ? (
                      <div className="text-xs text-[#222B33]/70 py-4">{st.common.loading}</div>
                    ) : faceCaptures.length === 0 ? (
                      <div className="p-4 rounded-xl border border-dashed border-[#CBD5E1] bg-[#FAFBFD] text-xs sm:text-sm text-[#1F2933]/75">
                        {fc.noCapturesYet}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {faceCaptures.map((cap) => (
                          <article
                            key={cap.id}
                            className="rounded-2xl border border-[#DDE3EA] bg-white overflow-hidden shadow-xs flex flex-col"
                          >
                            <div className="aspect-[4/3] bg-[#0F1B20] overflow-hidden">
                              <img
                                src={cap.captureDataUrl}
                                alt={cap.label}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                              <div>
                                <div className="text-sm font-bold text-[#1F2933] truncate">
                                  {cap.label}
                                </div>
                                <div className="text-[11px] text-[#1F2933]/70 mt-0.5">
                                  {fc.capturedOnPrefix}{' '}
                                  {new Date(cap.createdAt).toLocaleString(st.localeCode)}
                                </div>
                                <div className="text-[11px] font-mono text-[#0F5A4B] mt-0.5">
                                  {fc.livenessLabel}: {Math.round(cap.livenessScore * 100)}%
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleDeleteFaceCapture(cap.id)}
                                className="w-full min-h-[44px] px-3 py-2 text-xs font-bold border border-[#E5B8B5] text-[#B3261E] bg-[#FDF9F9] hover:bg-[#FDF2F2] active:scale-[0.98] touch-manipulation rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer transition-transform disabled:opacity-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>{fc.deleteCaptureBtn}</span>
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Add / Enroll New Capture */}
                  <div className="pt-4 border-t border-[#E6E2D8] space-y-2">
                    <h3 className="text-sm font-bold text-[#222B33]">{fc.addCaptureHeading}</h3>
                    <p className="text-xs text-[#222B33]/75">{fc.maxCapturesNote}</p>
                    <CameraFaceCapture
                      key={`settings-enroll-${faceCaptures.length}`}
                      mode="enroll"
                      busy={busy}
                      copy={cameraCopy}
                      onCaptureConfirmed={handleEnrollFaceCapture}
                    />
                  </div>
                </>
              )}
            </section>
          )}

          {section === 'accessibility' && (
            <section className="bg-white border border-[#DCE1E6] rounded-[4px] p-6 space-y-5 gov-card">
              <h2 className="text-lg font-bold text-[#222B33]">{s.accessibilityHeading}</h2>

              <div className="space-y-2">
                <div className="text-sm font-semibold text-[#222B33]">{s.textSizeLabel}</div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={decreaseFont}
                    disabled={fontScale <= 87.5}
                    className="px-4 py-2 text-sm font-bold border border-[#222B33]/40 bg-white hover:bg-[#FAF8F3] disabled:opacity-40 rounded-[4px] cursor-pointer"
                  >
                    A-
                  </button>
                  <button
                    type="button"
                    onClick={resetFont}
                    className={`px-4 py-2 text-sm font-bold border rounded-[4px] cursor-pointer ${
                      fontScale === 100
                        ? 'bg-[#222B33] border-[#222B33] text-white'
                        : 'bg-white border-[#222B33]/40 text-[#222B33]'
                    }`}
                  >
                    A (100%)
                  </button>
                  <button
                    type="button"
                    onClick={increaseFont}
                    disabled={fontScale >= 125}
                    className="px-4 py-2 text-sm font-bold border border-[#222B33]/40 bg-white hover:bg-[#FAF8F3] disabled:opacity-40 rounded-[4px] cursor-pointer"
                  >
                    A+
                  </button>
                  <span className="ml-2 font-mono text-xs text-[#222B33]/75">{fontScale}%</span>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E6E2D8] space-y-2">
                <div className="text-sm font-semibold text-[#222B33]">{s.highContrastLabel}</div>
                <p className="text-xs text-[#222B33]/80">{s.highContrastDesc}</p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleToggleHighContrast}
                  className={`px-5 py-2 text-sm font-bold rounded-[4px] border cursor-pointer ${
                    highContrast
                      ? 'bg-[#222B33] border-[#222B33] text-white'
                      : 'bg-white border-[#0B5D1E] text-[#0B5D1E] hover:bg-[#FAF8F3]'
                  }`}
                >
                  {highContrast ? s.disableContrastBtn : s.enableContrastBtn}
                </button>
              </div>
            </section>
          )}

          {section === 'session' && (
            <section className="bg-white border border-[#DCE1E6] rounded-[4px] p-6 space-y-4 gov-card">
              <h2 className="text-lg font-bold text-[#222B33]">{s.sessionHeading}</h2>
              <div className="bg-[#FAF8F3] border border-[#E6E2D8] rounded-[4px] p-4 text-sm space-y-1.5">
                <div className="text-xs font-semibold text-[#222B33]/70">{s.signedInAsLabel}</div>
                <div className="font-bold text-[#222B33]">
                  {currentUser.displayName} (@{currentUser.username})
                </div>
                <div className="text-xs text-[#222B33]/80 font-mono">
                  {st.roles[role].label} ({translateRoleShort(role)}) ·{' '}
                  {currentUser.email || '—'}
                  {currentUser.isDemo ? ` · ${se.controlledDemoSession}` : ''}
                </div>
                <p className="text-xs text-[#222B33]/75 pt-1">
                  {st.roles[role].description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onLogout(false)}
                  className="px-5 py-2.5 text-sm font-bold bg-[#B3261E] hover:bg-[#911e17] text-white rounded-[4px] inline-flex items-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{s.logoutBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onLogout(true)}
                  className="px-5 py-2.5 text-sm font-bold border border-[#B3261E] text-[#B3261E] bg-white hover:bg-[#FDF2F2] rounded-[4px] cursor-pointer"
                >
                  {s.logoutDeviceBtn}
                </button>
              </div>
            </section>
          )}

          {section === 'adminUsers' && canManageUsers && (
            <section className="bg-white border border-[#DCE1E6] rounded-[4px] p-6 space-y-6 gov-card">
              <div>
                <h2 className="text-lg font-bold text-[#222B33] flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#0B5D1E]" />
                  <span>{se.adminTitle}</span>
                </h2>
                <p className="text-xs text-[#222B33]/75 mt-1">{se.adminSub}</p>
              </div>

              <form
                onSubmit={handleAdminCreateUser}
                className="bg-[#F7F8F9] border border-[#DCE1E6] rounded-[4px] p-4 space-y-3"
              >
                <div className="text-sm font-bold text-[#1F2933] flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4 text-[#0B5D1E]" />
                  <span>{se.provisionTitle}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    minLength={3}
                    placeholder={se.usernamePlaceholder}
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    className="text-xs border border-[#DCE1E6] rounded-[4px] px-3 py-2 bg-white"
                  />
                  <input
                    type="text"
                    required
                    placeholder={se.fullNamePlaceholder}
                    value={newDisplayName}
                    onChange={(e) => setNewDisplayName(e.target.value)}
                    className="text-xs border border-[#DCE1E6] rounded-[4px] px-3 py-2 bg-white"
                  />
                  <input
                    type="email"
                    required
                    placeholder={se.emailPlaceholder}
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="text-xs border border-[#DCE1E6] rounded-[4px] px-3 py-2 bg-white"
                  />
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                    className="text-xs font-semibold border border-[#DCE1E6] rounded-[4px] px-3 py-2 bg-white"
                  >
                    {ALL_USER_ROLES.map((rKey) => (
                      <option key={rKey} value={rKey}>
                        {st.roles[rKey].label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder={se.passwordPlaceholder}
                    value={newUserPassword}
                    onChange={(e) => setNewUserPassword(e.target.value)}
                    className="text-xs border border-[#DCE1E6] rounded-[4px] px-3 py-2 bg-white"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-4 py-2 text-xs font-bold bg-[#0B5D1E] hover:bg-[#094a17] disabled:opacity-50 text-white rounded-[4px] cursor-pointer"
                  >
                    {se.createAccountBtn}
                  </button>
                </div>
              </form>

              <div className="overflow-x-auto border border-[#DCE1E6] rounded-[4px]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F7F8F9] border-b border-[#DCE1E6] text-[#1F2933]">
                    <tr>
                      <th className="px-3 py-2 font-bold">{se.colUser}</th>
                      <th className="px-3 py-2 font-bold">{se.colRole}</th>
                      <th className="px-3 py-2 font-bold">{se.colStatus}</th>
                      <th className="px-3 py-2 font-bold text-right">{se.colActions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE1E6]">
                    {loadingUsers ? (
                      <tr>
                        <td colSpan={4} className="px-3 py-4 text-center text-[#1F2933]/70">
                          {se.loadingUsers}
                        </td>
                      </tr>
                    ) : (
                      adminUsers.map((u) => {
                        const isLocked =
                          Boolean(u.lockedUntil) &&
                          new Date(u.lockedUntil!).getTime() > Date.now();
                        return (
                          <tr key={u.id} className="hover:bg-[#FAF8F3]">
                            <td className="px-3 py-2.5">
                              <div className="font-bold text-[#1F2933]">
                                {u.displayName}{' '}
                                {u.isDemo && (
                                  <span className="ml-1 px-1.5 py-0.5 text-[10px] bg-[#FFF4E5] text-[#B26A00] border border-[#FF9933] rounded-[3px]">
                                    {st.common.demoBadge}
                                  </span>
                                )}
                              </div>
                              <div className="font-mono text-[11px] text-[#1F2933]/70">
                                @{u.username} · {u.email}
                              </div>
                            </td>
                            <td className="px-3 py-2.5">
                              {u.isDemo ? (
                                <span className="font-mono text-[11px] text-[#1F2933]/80">
                                  {st.roles[u.role].label}
                                </span>
                              ) : (
                                <select
                                  value={u.role}
                                  disabled={busy}
                                  onChange={(e) =>
                                    handleAdminRoleChange(u.id, e.target.value as UserRole)
                                  }
                                  className="text-xs font-semibold border border-[#DCE1E6] rounded-[4px] px-2 py-1 bg-white"
                                >
                                  {ALL_USER_ROLES.map((rKey) => (
                                    <option key={rKey} value={rKey}>
                                      {st.roles[rKey].label}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </td>
                            <td className="px-3 py-2.5">
                              <span
                                className={`inline-block px-2 py-0.5 rounded-[3px] text-[11px] font-bold ${
                                  !u.isActive
                                    ? 'bg-[#FDF2F2] text-[#B3261E]'
                                    : isLocked
                                    ? 'bg-[#FFF4E5] text-[#B26A00]'
                                    : 'bg-[#EEF5EE] text-[#0B5D1E]'
                                }`}
                              >
                                {!u.isActive
                                  ? se.statusDeactivated
                                  : isLocked
                                  ? se.statusLocked
                                  : se.statusActive}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-right space-x-2 whitespace-nowrap">
                              {!u.isDemo && isLocked && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleAdminUnlock(u.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold border border-[#B26A00] text-[#B26A00] bg-white hover:bg-[#FFF9ED] rounded-[4px] cursor-pointer"
                                >
                                  <Unlock className="w-3 h-3" />
                                  <span>{se.unlockBtn}</span>
                                </button>
                              )}
                              {!u.isDemo && u.id !== currentUser.id && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleAdminToggleActive(u.id, !u.isActive)}
                                  className={`px-2.5 py-1 text-[11px] font-bold border rounded-[4px] cursor-pointer ${
                                    u.isActive
                                      ? 'border-[#B3261E] text-[#B3261E] hover:bg-[#FDF2F2]'
                                      : 'border-[#0B5D1E] text-[#0B5D1E] hover:bg-[#EEF5EE]'
                                  }`}
                                >
                                  {u.isActive ? se.deactivateBtn : se.activateBtn}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
