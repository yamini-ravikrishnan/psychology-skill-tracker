import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Camera,
  Edit3,
  Flower2,
  Lock,
  Mail,
  MailOpen,
  RefreshCw,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { calculateScholarLevel, computeGardenFlora } from '../lib/levels';
import type { TrackerDataset } from '../hooks/useTrackerData';
import type { Achievement, FutureSelfLetter, JarWin } from '../types/database';
import {
  BotanicalPlantSVG,
  LondonArchDivider,
} from '../components/illustrations/AcademicMotifs';

export function ConservatoryPage({
  data,
  onRefresh,
  onReplayCelebration,
}: {
  data: TrackerDataset;
  onRefresh: () => Promise<void>;
  onReplayCelebration: (ach: Achievement) => void;
}) {
  const { user, role } = useAuth();
  const [quoteIdx, setQuoteIdx] = useState(0);

  // Jar of Wins form
  const [winTitle, setWinTitle] = useState('');
  const [winNote, setWinNote] = useState('');
  const [starColor, setStarColor] = useState<JarWin['star_color']>('antique_gold');
  const [editingWinId, setEditingWinId] = useState<string | null>(null);
  const [savingWin, setSavingWin] = useState(false);

  // Dear Future Me form
  const [letterTitle, setLetterTitle] = useState('');
  const [letterBody, setLetterBody] = useState('');
  const [revisitDate, setRevisitDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  });
  const [editingLetterId, setEditingLetterId] = useState<string | null>(null);
  const [savingLetter, setSavingLetter] = useState(false);

  const milestones = useMemo(() => {
    const completedSessions = data.sessionProgress.filter((p) => p.status === 'completed').length;
    const verifiedPracticals = data.submissions.filter((s) => s.status === 'fully_verified').length;
    const submittedPracticals = data.submissions.filter((s) => s.status !== 'not_submitted').length;
    const capturedMemories = data.weeklyMemories.filter((m) => m.is_captured).length;

    return {
      completedSessions,
      verifiedPracticals,
      submittedPracticals,
      capturedMemories,
      dailyLogsCount: data.dailyLogs.length,
    };
  }, [data]);

  const level = calculateScholarLevel(milestones);
  const flora = computeGardenFlora(milestones);

  const quote =
    data.boostQuotes.length > 0
      ? data.boostQuotes[quoteIdx % data.boostQuotes.length]
      : {
          quote_text: 'Every concept you truly pause to understand becomes a quiet lantern for later.',
          attribution: 'Academic Journal Note',
        };

  const handleAddWin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || role !== 'student' || winTitle.trim().length < 2) return;
    setSavingWin(true);
    try {
      if (editingWinId) {
        const { error } = await supabase
          .from('jar_of_wins')
          .update({
            win_title: winTitle.trim(),
            win_note: winNote.trim(),
            star_color: starColor,
          })
          .eq('id', editingWinId);
        if (error) throw error;
        setEditingWinId(null);
      } else {
        const { error } = await supabase.from('jar_of_wins').insert({
          student_id: user.id,
          win_title: winTitle.trim(),
          win_note: winNote.trim(),
          star_color: starColor,
        });
        if (error) throw error;
      }
      setWinTitle('');
      setWinNote('');
      await onRefresh();
    } finally {
      setSavingWin(false);
    }
  };

  const handleEditWin = (win: JarWin) => {
    setEditingWinId(win.id);
    setWinTitle(win.win_title);
    setWinNote(win.win_note);
    setStarColor(win.star_color);
  };

  const handleDeleteWin = async (winId: string) => {
    if (!supabase || role !== 'student') return;
    await supabase.from('jar_of_wins').delete().eq('id', winId);
    if (editingWinId === winId) {
      setEditingWinId(null);
      setWinTitle('');
      setWinNote('');
    }
    await onRefresh();
  };

  const handleWriteLetter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !supabase ||
      !user ||
      role !== 'student' ||
      letterTitle.trim().length < 2 ||
      letterBody.trim().length < 5
    ) {
      return;
    }
    setSavingLetter(true);
    try {
      if (editingLetterId) {
        const { error } = await supabase
          .from('future_self_letters')
          .update({
            title: letterTitle.trim(),
            letter_body: letterBody.trim(),
            revisit_date: revisitDate,
          })
          .eq('id', editingLetterId);
        if (error) throw error;
        setEditingLetterId(null);
      } else {
        const { error } = await supabase.from('future_self_letters').insert({
          student_id: user.id,
          title: letterTitle.trim(),
          letter_body: letterBody.trim(),
          written_date: new Date().toISOString().slice(0, 10),
          revisit_date: revisitDate,
        });
        if (error) throw error;
      }
      setLetterTitle('');
      setLetterBody('');
      await onRefresh();
    } finally {
      setSavingLetter(false);
    }
  };

  const handleEditLetter = (letter: FutureSelfLetter) => {
    setEditingLetterId(letter.id);
    setLetterTitle(letter.title);
    setLetterBody(letter.letter_body);
    setRevisitDate(letter.revisit_date);
  };

  const handleDeleteLetter = async (letterId: string) => {
    if (!supabase || role !== 'student') return;
    await supabase.from('future_self_letters').delete().eq('id', letterId);
    if (editingLetterId === letterId) {
      setEditingLetterId(null);
      setLetterTitle('');
      setLetterBody('');
    }
    await onRefresh();
  };

  const handleOpenLetter = async (letterId: string) => {
    if (!supabase || role !== 'student') return;
    await supabase
      .from('future_self_letters')
      .update({ opened_at: new Date().toISOString() })
      .eq('id', letterId);
    await onRefresh();
  };

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-[#241C17] border border-[#42342B] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#D49A9A] font-semibold">
            Mindful Academic Encouragement (No Streak Pressure)
          </p>
          <h2 className="font-serif-academic text-3xl sm:text-4xl font-bold text-[#F5EFE4] mt-1">
            Botanical Conservatory &amp; Wins
          </h2>
          <p className="text-sm text-[#D5C9B4] mt-1">
            Every flower, milestone badge, level, and jar star reflects genuine study, reflection,
            and professor-verified growth.
          </p>
        </div>
        <Link
          to="/memories"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E1713] border border-[#42342B] text-xs font-semibold text-[#F5EFE4] hover:border-[#D49A9A] shrink-0"
        >
          <Camera className="w-4 h-4 text-[#D49A9A]" />
          Feature #8: Capture &amp; There You Are! →
        </Link>
      </section>

      {/* Feature 2: Today's Little Boost + Feature 5: Level-Up Journey */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl bg-[#1E1713] border border-[#42342B] flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D49A9A]">
              2. Today&apos;s Little Boost
            </p>
            <p className="font-serif-academic text-2xl italic text-[#F5EFE4] leading-relaxed">
              &ldquo;{quote.quote_text}&rdquo;
            </p>
            <p className="text-xs text-[#D5C9B4]">— {quote.attribution}</p>
          </div>
          {data.boostQuotes.length > 1 && (
            <button
              type="button"
              onClick={() => setQuoteIdx((v) => v + 1)}
              className="self-start inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#241C17] border border-[#42342B] text-xs font-medium text-[#F5EFE4] hover:bg-[#2D231D]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Rotate Encouragement
            </button>
          )}
        </div>

        <div className="p-6 rounded-3xl bg-[#1E1713] border border-[#42342B] space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#87A88D] flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5" />
                5. Level-Up Journey
              </p>
              <h3 className="font-serif-academic text-2xl font-bold text-[#F5EFE4] mt-1">
                Level {level.level}: {level.title}
              </h3>
              <p className="text-xs text-[#D5C9B4]">{level.subtitle}</p>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#332717] border border-[#C9A45C]/60 text-xs font-semibold text-[#E8CF96]">
              {level.points} Scholar Pts
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="h-2.5 rounded-full bg-[#2D231D] overflow-hidden">
              <div
                className="h-full bg-[#C9A45C] rounded-full transition-all"
                style={{ width: `${level.progressPercent}%` }}
              />
            </div>
            <p className="text-xs text-[#D5C9B4]">
              {level.nextThreshold
                ? `${level.progressPercent}% toward Level ${level.level + 1} (${level.nextThreshold} pts) — earned from verified practicals, sessions, logs & memories.`
                : 'Highest Scholar Rank Achieved!'}
            </p>
          </div>
        </div>
      </section>

      {/* Feature 3: Grow Your Own Garden */}
      <section className="p-6 sm:p-7 rounded-3xl bg-[#241C17]/80 border border-[#42342B] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#87A88D] flex items-center gap-1.5">
              <Flower2 className="w-4 h-4" />
              3. Grow Your Own Garden
            </p>
            <h3 className="font-serif-academic text-2xl font-bold text-[#F5EFE4]">
              Your Learning Conservatory
            </h3>
          </div>
          <span className="text-xs text-[#D5C9B4]">
            {flora.filter((p) => p.unlocked).length} / {flora.length} Botanical Specimens Sprouted
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {flora.map((plant) => (
            <div
              key={plant.id}
              className={`p-4 rounded-2xl border text-center space-y-2 ${
                plant.unlocked
                  ? 'bg-[#1E1713] border-[#87A88D]/60'
                  : 'bg-[#14100D]/80 border-[#42342B] opacity-75'
              }`}
            >
              <BotanicalPlantSVG stage={plant.bloomStage} accent={plant.accent} />
              <div>
                <h4 className="font-serif-academic text-xl font-bold text-[#F5EFE4]">
                  {plant.name}
                </h4>
                <p className="text-[11px] italic text-[#D5C9B4]">{plant.botanicalName}</p>
              </div>
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#241C17] border border-[#42342B] text-[#F5EFE4] capitalize">
                Stage: {plant.bloomStage}
              </span>
              <p className="text-xs text-[#D5C9B4]">{plant.unlockRequirement}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Feature 1 & 7: Tiny Wins Museum + Surprise Celebration */}
      <section className="p-6 sm:p-7 rounded-3xl bg-[#1E1713] border border-[#42342B] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#C9A45C] flex items-center gap-1.5">
              <Award className="w-4 h-4" />
              1. Tiny Wins Museum &amp; 7. Surprise Celebration
            </p>
            <h3 className="font-serif-academic text-2xl font-bold text-[#F5EFE4]">
              Collected Milestone Badges ({data.achievements.length})
            </h3>
          </div>
        </div>

        {data.achievements.length === 0 ? (
          <p className="text-sm text-[#D5C9B4]">
            Milestones unlock automatically when you complete your first journal entry, session,
            practical submission, professor verification, or weekly memory.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.achievements.map((ach) => (
              <div
                key={ach.id}
                className="p-4 rounded-2xl bg-[#332717]/75 border border-[#C9A45C]/50 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[#E8CF96] mb-1">
                    <span className="uppercase tracking-wider font-semibold">{ach.category}</span>
                    <span>{new Date(ach.earned_at).toLocaleDateString()}</span>
                  </div>
                  <h4 className="font-serif-academic text-xl font-bold text-[#F5EFE4]">
                    {ach.title}
                  </h4>
                  <p className="text-xs text-[#D5C9B4] mt-1">{ach.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onReplayCelebration(ach)}
                  className="self-start inline-flex items-center gap-1 text-xs font-medium text-[#D49A9A] hover:underline"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Celebrate Moment
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <LondonArchDivider label="Personal Reflection Keepsakes" />

      {/* Feature 4: Jar of Wins & Feature 6: Dear Future Me */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Jar of Wins */}
        <div className="p-6 rounded-3xl bg-[#1E1713] border border-[#42342B] space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#C9A45C] flex items-center gap-1.5">
              <Star className="w-4 h-4" />
              4. Jar of Wins ({data.jarWins.length} Stars)
            </p>
            <h3 className="font-serif-academic text-2xl font-bold text-[#F5EFE4]">
              Apothecary Jar of Personal Wins
            </h3>
          </div>

          <form onSubmit={handleAddWin} className="p-4 rounded-2xl bg-[#241C17]/80 border border-[#42342B] space-y-2.5">
            <input
              type="text"
              required
              value={winTitle}
              onChange={(e) => setWinTitle(e.target.value)}
              placeholder="A small or proud win to drop into your jar..."
              className="w-full px-3 py-2 rounded-xl bg-[#1E1713] border border-[#42342B] text-sm"
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={winNote}
                onChange={(e) => setWinNote(e.target.value)}
                placeholder="Optional note..."
                className="sm:col-span-2 px-3 py-2 rounded-xl bg-[#1E1713] border border-[#42342B] text-xs"
              />
              <select
                value={starColor}
                onChange={(e) => setStarColor(e.target.value as JarWin['star_color'])}
                className="px-3 py-2 rounded-xl bg-[#1E1713] border border-[#42342B] text-xs"
              >
                <option value="antique_gold">Antique Gold Star</option>
                <option value="dusty_rose">Dusty Rose Star</option>
                <option value="sage">Sage Green Star</option>
                <option value="cream">Ivory Cream Star</option>
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={savingWin}
                className="px-4 py-2 rounded-xl bg-[#1C3329] border border-[#C9A45C]/55 text-[#F5EFE4] text-xs font-medium hover:bg-[#274437]"
              >
                {savingWin ? 'Saving...' : editingWinId ? 'Save Star Changes' : 'Drop Star into Jar'}
              </button>
              {editingWinId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingWinId(null);
                    setWinTitle('');
                    setWinNote('');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#1E1713] border border-[#42342B] text-xs text-[#D5C9B4]"
                >
                  <X className="w-3.5 h-3.5" /> Cancel
                </button>
              )}
            </div>
          </form>

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {data.jarWins.map((w) => {
              const starFill =
                w.star_color === 'dusty_rose'
                  ? 'text-[#D49A9A]'
                  : w.star_color === 'sage'
                    ? 'text-[#87A88D]'
                    : 'text-[#C9A45C]';
              return (
                <div
                  key={w.id}
                  className="p-3 rounded-xl bg-[#241C17]/75 border border-[#42342B] flex items-start justify-between gap-2.5"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Star className={`w-4 h-4 shrink-0 mt-0.5 fill-current ${starFill}`} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#F5EFE4]">{w.win_title}</p>
                      {w.win_note && <p className="text-xs text-[#D5C9B4]">{w.win_note}</p>}
                      <p className="text-[10px] text-[#C4B79F] mt-0.5">
                        {new Date(w.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEditWin(w)}
                      className="p-1.5 rounded-lg hover:bg-[#2D231D] text-[#D5C9B4]"
                      aria-label={`Edit win ${w.win_title}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteWin(w.id)}
                      className="p-1.5 rounded-lg hover:bg-[#3F1F22] text-[#F6C8CA]"
                      aria-label={`Delete win ${w.win_title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Dear Future Me */}
        <div className="p-6 rounded-3xl bg-[#1E1713] border border-[#42342B] space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#D49A9A] flex items-center gap-1.5">
                <Mail className="w-4 h-4" />
                6. Dear Future Me
              </p>
              <h3 className="font-serif-academic text-2xl font-bold text-[#F5EFE4]">
                Private Time-Capsule Letters
              </h3>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] text-[#87A88D]">
              <Lock className="w-3 h-3" /> Student-Private
            </span>
          </div>

          <form onSubmit={handleWriteLetter} className="p-4 rounded-2xl bg-[#241C17]/80 border border-[#42342B] space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                required
                value={letterTitle}
                onChange={(e) => setLetterTitle(e.target.value)}
                placeholder="Letter subject..."
                className="sm:col-span-2 px-3 py-2 rounded-xl bg-[#1E1713] border border-[#42342B] text-sm"
              />
              <input
                type="date"
                required
                value={revisitDate}
                onChange={(e) => setRevisitDate(e.target.value)}
                title="Revisit Date"
                className="px-3 py-2 rounded-xl bg-[#1E1713] border border-[#42342B] text-xs"
              />
            </div>
            <textarea
              rows={3}
              required
              value={letterBody}
              onChange={(e) => setLetterBody(e.target.value)}
              placeholder="Dear Future Me..."
              className="w-full px-3 py-2 rounded-xl bg-[#1E1713] border border-[#42342B] text-sm"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={savingLetter}
                className="px-4 py-2 rounded-xl bg-[#5A2D2F] text-[#F5EFE4] text-xs font-medium hover:bg-[#6E383A]"
              >
                {savingLetter
                  ? 'Saving...'
                  : editingLetterId
                    ? 'Save Letter Changes'
                    : 'Seal Letter for Future Self'}
              </button>
              {editingLetterId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingLetterId(null);
                    setLetterTitle('');
                    setLetterBody('');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#1E1713] border border-[#42342B] text-xs text-[#D5C9B4]"
                >
                  <X className="w-3.5 h-3.5" /> Cancel
                </button>
              )}
            </div>
          </form>

          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {data.futureLetters.map((letter) => {
              const readyToOpen = letter.revisit_date <= todayStr || Boolean(letter.opened_at);
              return (
                <div
                  key={letter.id}
                  className="p-3.5 rounded-xl bg-[#241C17]/80 border border-[#42342B] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#F5EFE4] flex items-center gap-1.5">
                      {readyToOpen ? (
                        <MailOpen className="w-3.5 h-3.5 text-[#87A88D]" />
                      ) : (
                        <Mail className="w-3.5 h-3.5 text-[#C9A45C]" />
                      )}
                      {letter.title}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[#D5C9B4]">Revisit: {letter.revisit_date}</span>
                      <button
                        type="button"
                        onClick={() => handleEditLetter(letter)}
                        className="p-1 rounded-lg hover:bg-[#2D231D] text-[#D5C9B4]"
                        aria-label={`Edit letter ${letter.title}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteLetter(letter.id)}
                        className="p-1 rounded-lg hover:bg-[#3F1F22] text-[#F6C8CA]"
                        aria-label={`Delete letter ${letter.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  {readyToOpen ? (
                    <>
                      <p className="text-xs text-[#F5EFE4] whitespace-pre-wrap">{letter.letter_body}</p>
                      {!letter.opened_at && (
                        <button
                          type="button"
                          onClick={() => handleOpenLetter(letter.id)}
                          className="text-[11px] font-medium text-[#87A88D] underline"
                        >
                          Mark as Opened
                        </button>
                      )}
                    </>
                  ) : (
                    <p className="text-xs italic text-[#D5C9B4]">
                      Sealed until {letter.revisit_date} (written {letter.written_date}).
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
