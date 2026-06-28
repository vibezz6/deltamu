import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button, Card, PageContainer } from "@/components/ui";
import { usePreferences } from "@/stores/preferences";
import { useProgress } from "@/stores/progress";
import { formatAppVersion } from "@/lib/version";
import { ROUTES } from "@/app/navigation";
import { cn } from "@/lib/cn";
import { FocusCommitmentScreen } from "@/features/stem/FocusCommitmentScreen";
import { getLessonsForFocus } from "@/lib/stemLessons";
import { PureSTEMLesson } from "@/features/stem/PureSTEMLesson";
import { SharpenSession } from "@/features/stem/SharpenSession";
import { STEM_MISTAKES_UPDATED_EVENT } from "@/lib/stemMistakes";
import { SimpleLaunchpad } from "./SimpleLaunchpad";

export function DashboardPage() {
  const stemFocus = usePreferences((s) => s.stemFocus);
  const setStemFocus = usePreferences((s) => s.setStemFocus);
  const learnv3 = usePreferences((s) => s.learnv3);
  const focusMode = usePreferences((s) => s.focusMode);
  const toggleFocusMode = usePreferences((s) => s.toggleFocusMode);
  const setFocusMode = usePreferences((s) => s.setFocusMode);
  // Study streak only — Simple Mode is curriculum-graph-free, so completing a
  // block keeps the chain alive without the full-mode subject/XP/SRS wiring.
  const creditStudyDay = useProgress((s) => s.creditStudyDay);
  // Persisted block state
  const currentPureLessonId = usePreferences((s) => s.currentPureLessonId);
  const completedLessonIds = usePreferences((s) => s.completedLessonIds);
  const setCurrentPureLessonId = usePreferences((s) => s.setCurrentPureLessonId);
  const addCompletedLessonId = usePreferences((s) => s.addCompletedLessonId);
  const clearBlockProgress = usePreferences((s) => s.clearBlockProgress);
  // Local UI state
  const [showPureLesson, setShowPureLesson] = useState(false);
  const [showBlockSummary, setShowBlockSummary] = useState(false);
  const [lastSessionStats, setLastSessionStats] = useState<{quizScore:number;quizTotal:number;accuracy:number;timeSeconds:number;topMistakeType:string|null} | null>(null);
  const [showFocusRitual, setShowFocusRitual] = useState(false);
  const [sessionIntention, setSessionIntention] = useState("");
  const [sessionPlannedMinutes, setSessionPlannedMinutes] = useState<number | null>(null);
  const [showSharpen, setShowSharpen] = useState(false);
  const [mistakeRev, setMistakeRev] = useState(0);

  // Live-refresh the Sharpen card when mistake memory changes (this or another tab).
  useEffect(() => {
    const r = () => setMistakeRev((n) => n + 1);
    window.addEventListener(STEM_MISTAKES_UPDATED_EVENT, r);
    return () => window.removeEventListener(STEM_MISTAKES_UPDATED_EVENT, r);
  }, []);
  void mistakeRev; // referenced only to force re-render on mistake updates

  // Resume block if we have persisted state
  useEffect(() => {
    if (stemFocus && currentPureLessonId) {
      setShowPureLesson(true);
      if (!focusMode) toggleFocusMode();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Reset pure lesson view if focus changes
  useEffect(() => {
    if (!stemFocus) {
      setShowPureLesson(false);
      setShowBlockSummary(false);
      clearBlockProgress();
    }
  }, [stemFocus, clearBlockProgress]);

  return (
    <PageContainer size={showPureLesson && focusMode ? "xl" : "lg"} className={cn("space-y-7", "simple-workspace", learnv3 && "learnv3-active")}>
      {showPureLesson && (
        <div className="section-label mb-2">Session</div>
      )}

      {/* Focus Commitment Screen */}
      {showFocusRitual && stemFocus && (() => {
        const lessons = getLessonsForFocus(stemFocus);
        // Today's resume lesson: first not-yet-completed block for this focus,
        // falling back to the first block. Bridges last session → today.
        const todayLesson = lessons.find(l => !completedLessonIds.includes(l.id)) ?? lessons[0];
        return (
          <FocusCommitmentScreen
            focus={stemFocus}
            lessonCount={lessons.length}
            estimatedMinutes={Math.max(10, lessons.length * 6)}
            todayTitle={todayLesson?.title}
            onStart={(intention, customMinutes) => {
              setSessionIntention(intention.trim());
              setSessionPlannedMinutes(customMinutes ?? null);
              setShowFocusRitual(false);
              setShowPureLesson(true);
              if (!focusMode) toggleFocusMode();
              const resume = lessons.find(l => !completedLessonIds.includes(l.id));
              setCurrentPureLessonId(resume?.id || lessons[0]?.id || null);
              // intention and customMinute will be handled by the lesson component
            }}
          />
        );
      })()}

      <div className={cn("space-y-6", focusMode ? "max-w-6xl mx-auto w-full" : "")}>
        {/* Sharpen — personalized review built from real logged mistakes */}
        {showSharpen ? (
          <SharpenSession onExit={() => setShowSharpen(false)} />
        ) : showBlockSummary ? (
          <div className="space-y-4 pt-2" style={{ animation: 'route-fade-in 350ms var(--motion-ease) both' }}>
            <Card variant="default" density="roomy" className="space-y-4 border-[var(--rule-strong)]" style={{ animation: 'modal-in 350ms var(--motion-ease) both' }}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[var(--accent-bg)] flex items-center justify-center text-xl text-[var(--accent)] shrink-0">✓</div>
                <div>
                  <div className="font-semibold text-lg tracking-tight text-[var(--text-heading)]">Block complete</div>
                  <div className="text-[13px] text-[var(--text-muted)]">
                    {completedLessonIds.length} of {getLessonsForFocus(stemFocus!).length} {stemFocus!.toUpperCase()} blocks done
                  </div>
                </div>
              </div>

              {lastSessionStats && (
                <div className="grid grid-cols-2 gap-3 py-2 border-t border-b border-[var(--rule)]">
                  <div>
                    <div className="text-[11px] text-[var(--text-subtle)] uppercase tracking-[0.06em]">Quiz</div>
                    <div className="text-[15px] font-semibold tabular-nums text-[var(--text-heading)]">
                      {lastSessionStats.quizScore}/{lastSessionStats.quizTotal}
                      <span className="text-[12px] font-normal text-[var(--text-muted)] ml-1">
                        · {lastSessionStats.quizTotal > 0 ? Math.round((lastSessionStats.quizScore / lastSessionStats.quizTotal) * 100) : 0}%
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--text-subtle)] uppercase tracking-[0.06em]">Accuracy</div>
                    <div className={`text-[15px] font-semibold tabular-nums ${lastSessionStats.accuracy >= 80 ? 'text-[var(--success)]' : lastSessionStats.accuracy >= 50 ? 'text-[var(--warning)]' : 'text-[var(--danger)]'}`}>
                      {lastSessionStats.accuracy}%
                    </div>
                  </div>
                  {lastSessionStats.timeSeconds > 0 && (
                    <div>
                      <div className="text-[11px] text-[var(--text-subtle)] uppercase tracking-[0.06em]">Time</div>
                      <div className="text-[15px] font-semibold tabular-nums text-[var(--text-heading)]">
                        {Math.floor(lastSessionStats.timeSeconds / 60)}m {lastSessionStats.timeSeconds % 60}s
                      </div>
                    </div>
                  )}
                  {lastSessionStats.topMistakeType && (
                    <div>
                      <div className="text-[11px] text-[var(--text-subtle)] uppercase tracking-[0.06em]">Watch for</div>
                      <div className="text-[13px] text-[var(--warning)]">{lastSessionStats.topMistakeType} errors</div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <Button 
                  variant="primary" 
                  onClick={() => {
                    setShowBlockSummary(false);
                    setShowPureLesson(true);
                    setSessionIntention(""); // new block: no carried-over intention
                    setSessionPlannedMinutes(null);
                    const lessons = getLessonsForFocus(stemFocus!);
                    const next = lessons.find(l => !completedLessonIds.includes(l.id));
                    setCurrentPureLessonId(next?.id || lessons[0]?.id || null);
                  }}
                >
                  Next block →
                </Button>
                <Button 
                  variant="secondary" 
                  onClick={() => {
                    setShowBlockSummary(false);
                    setShowPureLesson(false);
                    clearBlockProgress();
                    if (focusMode) setFocusMode(false);
                  }}
                >
                  End block
                </Button>
              </div>
            </Card>
          </div>
        ) : stemFocus && showPureLesson && currentPureLessonId ? (
          <>
            <div className={cn(focusMode ? "max-w-6xl mx-auto w-full" : "")}>
              <div className="flex items-center justify-between gap-3 mb-3 px-1" style={{ animation: 'route-fade-in 300ms var(--motion-ease) both' }}>
                <span className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-subtle)] font-mono" style={{ opacity: 0.5 }}>
                  {(() => {
                    const lessons = getLessonsForFocus(stemFocus);
                    const idx = lessons.findIndex((l) => l.id === currentPureLessonId);
                    return idx >= 0 ? `${stemFocus.toUpperCase()} · block ${idx + 1} of ${lessons.length}` : stemFocus.toUpperCase();
                  })()}
                </span>
                <button
                  onClick={() => { setShowPureLesson(false); setShowBlockSummary(true); }}
                  className="text-[10px] text-[var(--text-subtle)] hover:text-[var(--text-muted)] transition-colors"
                >
                  End session
                </button>
              </div>
            </div>

            <div className={cn(focusMode ? "max-w-6xl mx-auto w-full" : "")}>
              {/* wide container for focus two-col */}
              <PureSTEMLesson
                key={currentPureLessonId}
                intention={sessionIntention}
                plannedMinutes={sessionPlannedMinutes}
                lesson={getLessonsForFocus(stemFocus).find(l => l.id === currentPureLessonId)!}
                isCompleted={completedLessonIds.includes(currentPureLessonId)}
                onComplete={(stats) => {
                  const lesson = getLessonsForFocus(stemFocus).find(l => l.id === currentPureLessonId);
                  // Severed full-mode bridge: keep marking the block completed +
                  // the study streak, but drop the curriculum/subject/XP wiring
                  // (node.xpValue + completeNode) that needs the full-mode graph.
                  if (lesson?.id) {
                    addCompletedLessonId(lesson.id);
                  }
                  creditStudyDay();
                  if (stats) setLastSessionStats(stats);
                  setShowBlockSummary(true);
                  setShowPureLesson(false);
                }}
                onReflect={() => {
                  // Reflection saved directly by PureSTEMLesson via noteSessions
                }}
              />
            </div>
          </>
        ) : (
          <SimpleLaunchpad
            onStartTrack={(focus) => {
              setStemFocus(focus);
              const lessons = getLessonsForFocus(focus);
              if (lessons.length > 0) setShowFocusRitual(true);
            }}
            onSharpen={() => setShowSharpen(true)}
          />
        )}
      </div>

      <footer className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--rule)] pt-4 font-mono text-[11px] text-[var(--text-muted)]">
        <Link to={ROUTES.settings} className="text-[var(--text-muted)] hover:text-[var(--accent)]">
          Settings
        </Link>
        <span className="ml-auto text-[var(--text-subtle)]" title="App version">
          {formatAppVersion()}
        </span>
      </footer>
    </PageContainer>
  );
}
