import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, ChevronRight, Layers, Search } from 'lucide-react';
import type { TrackerDataset } from '../hooks/useTrackerData';
import {
  ActivityProposalBadge,
  PracticalStatusBadge,
  SessionStatusBadge,
} from '../components/ui/AcademicBadge';
import { LondonArchDivider } from '../components/illustrations/AcademicMotifs';

export function SyllabusPage({ data }: { data: TrackerDataset }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialFoundation = Number(searchParams.get('foundation') || 0);
  const [selectedFoundation, setSelectedFoundation] = useState<number>(initialFoundation);
  const [query, setQuery] = useState('');

  const progressBySession = useMemo(
    () => new Map(data.sessionProgress.map((p) => [p.session_id, p])),
    [data.sessionProgress]
  );
  const submissionByActivity = useMemo(
    () => new Map(data.submissions.map((s) => [s.activity_id, s])),
    [data.submissions]
  );

  const filteredFoundations = data.foundations.filter(
    (f) => selectedFoundation === 0 || f.foundation_number === selectedFoundation
  );

  const normalizedQuery = query.trim().toLowerCase();

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#D49A9A] font-semibold">
            Authoritative Curriculum
          </p>
          <h2 className="font-serif-academic text-3xl sm:text-4xl font-bold text-[#F5EFE4] mt-1">
            6 Foundations • 12 Weeks • 24 Sessions
          </h2>
          <p className="text-sm text-[#D5C9B4] mt-1">
            Preserved verbatim from the official syllabus: Foundation → Week → Session → Topics →
            Objectives → Activities → Evidence → Assessment.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#D5C9B4] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter topics or sessions..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#1E1713] border border-[#42342B] text-sm text-[#F5EFE4] focus:outline-none focus:ring-2 focus:ring-[#C9A45C]/40"
          />
        </div>
      </div>

      {/* Foundation Filter Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setSelectedFoundation(0);
            setSearchParams({});
          }}
          className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition ${
            selectedFoundation === 0
              ? 'bg-[#1C3329] text-[#F5EFE4] border-[#87A88D]'
              : 'bg-[#241C17] text-[#D5C9B4] border-[#42342B] hover:bg-[#2D231D]'
          }`}
        >
          All 6 Foundations
        </button>
        {data.foundations.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => {
              setSelectedFoundation(f.foundation_number);
              setSearchParams({ foundation: String(f.foundation_number) });
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition ${
              selectedFoundation === f.foundation_number
                ? 'bg-[#1C3329] text-[#F5EFE4] border-[#87A88D]'
                : 'bg-[#241C17] text-[#D5C9B4] border-[#42342B] hover:bg-[#2D231D]'
            }`}
          >
            Foundation {f.foundation_number}
          </button>
        ))}
      </div>

      {/* Hierarchical Syllabus Tree */}
      <div className="space-y-8">
        {filteredFoundations.map((foundation) => {
          const fWeeks = data.weeks.filter((w) => w.foundation_id === foundation.id);
          return (
            <section
              key={foundation.id}
              className="rounded-3xl bg-[#241C17]/80 border border-[#42342B] p-5 sm:p-7 space-y-5"
            >
              <div className="border-b border-[#42342B] pb-4">
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#87A88D] font-semibold">
                  <Layers className="w-4 h-4" />
                  <span>Foundation {foundation.foundation_number}</span>
                </div>
                <h3 className="font-serif-academic text-2xl sm:text-3xl font-bold text-[#F5EFE4] mt-1">
                  {foundation.title}
                </h3>
                <p className="text-sm text-[#D5C9B4] mt-1">{foundation.description}</p>
              </div>

              <div className="space-y-6">
                {fWeeks.map((week) => {
                  const wSessions = data.sessions.filter((s) => s.week_id === week.id);
                  return (
                    <div key={week.id} className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-serif-academic text-xl font-bold text-[#F5EFE4]">
                          {week.title}
                        </h4>
                        <Link
                          to={`/memories?week=${week.week_number}`}
                          className="text-xs font-medium text-[#D49A9A] hover:underline"
                        >
                          Week {week.week_number} Memory Page →
                        </Link>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {wSessions.map((session) => {
                          const sTopics = data.topics.filter((t) => t.session_id === session.id);
                          const sObjectives = data.objectives.filter(
                            (o) => o.session_id === session.id
                          );
                          const sActs = data.activities.filter((a) => a.session_id === session.id);
                          const prog = progressBySession.get(session.id);

                          const matchesQuery =
                            !normalizedQuery ||
                            session.title.toLowerCase().includes(normalizedQuery) ||
                            sTopics.some((t) => t.title.toLowerCase().includes(normalizedQuery));

                          if (!matchesQuery) return null;

                          return (
                            <div
                              key={session.id}
                              className="p-5 rounded-2xl bg-[#1E1713] border border-[#42342B] flex flex-col justify-between space-y-4"
                            >
                              <div className="space-y-3">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <span className="text-[11px] uppercase tracking-wider font-semibold text-[#C9A45C]">
                                      Week {week.week_number} • Session {session.session_number}
                                    </span>
                                    <h5 className="font-serif-academic text-xl font-bold text-[#F5EFE4] mt-0.5">
                                      {session.title}
                                    </h5>
                                  </div>
                                  <SessionStatusBadge status={prog?.status ?? 'not_started'} />
                                </div>

                                {/* Topics */}
                                <div>
                                  <p className="text-xs font-semibold uppercase tracking-wider text-[#D5C9B4] mb-1.5">
                                    Learning Topics ({sTopics.length})
                                  </p>
                                  <ul className="space-y-1 text-xs text-[#F5EFE4]">
                                    {sTopics.map((t) => (
                                      <li key={t.id} className="flex items-start gap-1.5">
                                        <span className="text-[#87A88D] mt-0.5">•</span>
                                        <span>{t.title}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>

                                {/* Objectives preview */}
                                {sObjectives.length > 0 && (
                                  <div className="pt-2 border-t border-[#42342B]/80">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D5C9B4] mb-1">
                                      Syllabus-Derived Objectives
                                    </p>
                                    <p className="text-xs text-[#D5C9B4] line-clamp-2">
                                      {sObjectives.map((o) => o.objective_text).join(' ')}
                                    </p>
                                  </div>
                                )}

                                {/* Practical Activities preview */}
                                {sActs.map((act) => {
                                  const sub = submissionByActivity.get(act.id);
                                  return (
                                    <div
                                      key={act.id}
                                      className="p-3 rounded-xl bg-[#241C17]/80 border border-[#42342B] space-y-1.5"
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                                        <span className="text-xs font-semibold text-[#F5EFE4]">
                                          {act.title}
                                        </span>
                                        <PracticalStatusBadge status={sub?.status ?? 'not_submitted'} />
                                      </div>
                                      <ActivityProposalBadge
                                        isProposed={act.is_proposed}
                                        approvalStatus={act.approval_status}
                                      />
                                    </div>
                                  );
                                })}
                              </div>

                              <Link
                                to={`/sessions/${session.session_number}`}
                                className="inline-flex items-center justify-center gap-2 w-full min-h-[42px] py-2.5 px-4 rounded-xl bg-[#1C3329] border border-[#C9A45C]/50 text-[#F5EFE4] text-xs font-medium hover:bg-[#274437] transition"
                              >
                                <BookOpen className="w-4 h-4" />
                                Open Session Workspace
                                <ChevronRight className="w-4 h-4" />
                              </Link>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <LondonArchDivider label="Academic Accuracy Preserved" />
    </div>
  );
}
