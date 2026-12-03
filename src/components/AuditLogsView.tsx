import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  RefreshCw,
  ScrollText,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../lib/api.ts';
import { useI18n } from '../lib/i18n.tsx';
import { getSiteText } from '../lib/siteTranslations.ts';
import type { AuditEvent, AuthUser, UserRole } from '../types/hvisa.ts';

interface AuditLogsViewProps {
  currentUser: AuthUser;
}

export function AuditLogsView({ currentUser }: AuditLogsViewProps) {
  const { lang, translateRoleShort } = useI18n();
  const st = getSiteText(lang);
  const al = st.auditLogs;

  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getAuditHistory(currentUser.role);
      setEvents(res.events ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load audit logs');
    } finally {
      setLoading(false);
    }
  }, [currentUser.role]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const actionTypes = useMemo(() => {
    return Array.from(new Set(events.map((e) => e.actionType))).sort();
  }, [events]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((ev) => {
      if (actionFilter !== 'ALL' && ev.actionType !== actionFilter) return false;
      if (!q) return true;
      return (
        ev.actionType.toLowerCase().includes(q) ||
        ev.actorId.toLowerCase().includes(q) ||
        ev.actorRole.toLowerCase().includes(q) ||
        ev.summary.toLowerCase().includes(q) ||
        (ev.runId ?? '').toLowerCase().includes(q)
      );
    });
  }, [events, query, actionFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0F5A4B]">
            <ScrollText className="w-3.5 h-3.5" />
            <span>{al.badge}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mt-0.5">{al.title}</h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">{al.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={loadLogs}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-[#DDE3EA] hover:bg-slate-50 text-slate-800 rounded-md cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{st.common.refresh}</span>
        </button>
      </div>

      <div className="px-4 py-2.5 bg-[#EFF8FF] border border-blue-200 rounded-lg text-xs text-slate-700 flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-[#175CD3] shrink-0" />
        <span>{currentUser.isDemo ? al.demoScopeNotice : al.workspaceScopeNotice}</span>
      </div>

      {error && (
        <div className="px-4 py-3 bg-[#FEF3F2] border border-rose-300 text-[#B42318] text-xs rounded-lg">
          {error}
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="bg-white border border-[#DDE3EA] rounded-lg p-3.5 flex flex-wrap items-center gap-3 gov-card">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={al.searchPlaceholder}
            className="w-full text-xs border border-[#DDE3EA] rounded-md pl-9 pr-3 py-2"
          />
        </div>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          aria-label={al.filterAria}
          className="text-xs font-mono border border-[#DDE3EA] rounded-md px-3 py-2 bg-white"
        >
          <option value="ALL">{al.allActionsOption(events.length)}</option>
          {actionTypes.map((act) => (
            <option key={act} value={act}>
              {act}
            </option>
          ))}
        </select>

        <span className="text-xs font-mono text-slate-500">
          {al.matchingCount(filtered.length)}
        </span>
      </div>

      {/* Audit Table */}
      <section className="bg-white border border-[#DDE3EA] rounded-lg overflow-hidden gov-card">
        {loading ? (
          <div className="p-8 text-xs text-slate-500">{al.loadingText}</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">{al.emptyText}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F6F8FA] border-b border-[#DDE3EA] text-[11px] font-bold text-slate-700">
                  <th className="py-2.5 px-4">{al.colTimestamp}</th>
                  <th className="py-2.5 px-4">{al.colActorRole}</th>
                  <th className="py-2.5 px-4">{al.colAction}</th>
                  <th className="py-2.5 px-4">{al.colSummary}</th>
                  <th className="py-2.5 px-4 text-right">{al.colDetails}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE3EA]">
                {filtered.map((ev) => {
                  const isOpen = expandedId === ev.id;
                  return (
                    <tr key={ev.id} className="hover:bg-slate-50/70 align-top">
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                        {new Date(ev.createdAt).toLocaleString(st.localeCode, {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono font-bold text-slate-900">{ev.actorId}</div>
                        <div className="text-[10px] text-slate-500">
                          {translateRoleShort(ev.actorRole as UserRole)}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-[#EEF7F5] text-[#0F5A4B] font-mono text-[11px] font-semibold">
                          {ev.actionType}
                        </span>
                        {ev.runId && (
                          <div className="text-[10px] font-mono text-slate-500 mt-1">
                            {al.runPrefix} {ev.runId}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-700 max-w-md">
                        <div>{ev.summary}</div>
                        {isOpen && ev.diffJson && (
                          <pre className="mt-2 p-2.5 rounded bg-slate-900 text-slate-100 font-mono text-[10px] overflow-x-auto max-h-48">
                            {ev.diffJson}
                          </pre>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {ev.diffJson ? (
                          <button
                            type="button"
                            onClick={() => setExpandedId(isOpen ? null : ev.id)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F5A4B] hover:underline cursor-pointer"
                          >
                            <span>{isOpen ? al.hidePayload : al.inspectPayload}</span>
                            {isOpen ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
