import { useEffect, useState } from 'react';
import { AlertCircle, ChevronDown, ChevronUp, Loader2, Sparkles } from 'lucide-react';
import {
  fetchAiAssistantStatus,
  requestRoomRecommendation,
} from '../services/aiAssistantService.js';
import { formatThaiADDate } from '../utils/dateUtils.js';

const QUICK_PROMPTS = [
  'ต้องการห้องให้คำปรึกษานักศึกษา 6 คน ช่วงเช้า',
  'ประชุมกลุ่มย่อย 10 คน ใช้หน้าจอและไวท์บอร์ด',
  'ประชุมคณะประมาณ 20 คน ช่วงบ่าย ใช้โปรเจคเตอร์',
  'จัดบรรยายหรือสัมมนา 50 คน',
];

export default function RoomAssistantPanel({
  selectedDate,
  bookingsMap,
  bookingsLoading,
  currentUserUid,
}) {
  const [expanded, setExpanded] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [statusLoaded, setStatusLoaded] = useState(false);
  const [isConfigured, setIsConfigured] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [recommendation, setRecommendation] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;
    if (!currentUserUid) {
      return undefined;
    }

    fetchAiAssistantStatus()
      .then((result) => {
        if (!active) return;
        setIsConfigured(Boolean(result?.configured));
        setStatusLoaded(true);
      })
      .catch(() => {
        if (!active) return;
        setStatusLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [currentUserUid]);

  useEffect(() => {
    setRecommendation('');
    setErrorMessage('');
  }, [selectedDate]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmed = prompt.trim();
    if (!trimmed) {
      setErrorMessage('กรุณาระบุความต้องการใช้ห้อง เช่น จำนวนผู้เข้าร่วม หรือช่วงเวลาที่ต้องการ');
      return;
    }

    setErrorMessage('');
    setRecommendation('');
    setIsSubmitting(true);

    try {
      const result = await requestRoomRecommendation({
        userPrompt: trimmed,
        date: selectedDate,
        bookingsMap,
      });
      setRecommendation(result.recommendation);
    } catch (error) {
      if (error && error.code === 'MISSING_API_KEY') {
        setIsConfigured(false);
      }
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'ไม่สามารถขอคำแนะนำห้องจากผู้ช่วย BU AI ได้ในขณะนี้'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      aria-label="ผู้ช่วยแนะนำห้องว่างด้วย BU AI"
      className="mt-4 rounded-xl border border-slate-200 bg-white"
    >
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-slate-50/70 sm:px-5 cursor-pointer"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <Sparkles className="h-4 w-4 shrink-0 text-academic-blue" aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-sm font-bold text-navy-900 sm:text-base">
              ผู้ช่วยแนะนำห้องว่าง (BU AI)
            </div>
            <p className="truncate text-xs text-slate-500">
              แนะนำห้องที่เหมาะสมและยังว่างสำหรับ{formatThaiADDate(selectedDate)}
            </p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-academic-blue">
          <span>{expanded ? 'ซ่อน' : 'เปิดใช้งาน'}</span>
          {expanded ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="border-t border-slate-200 px-4 py-4 sm:px-5">
          {statusLoaded && !isConfigured && (
            <div
              role="status"
              className="mb-4 flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950 sm:text-sm"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <div>
                <p className="font-semibold">ยังไม่ได้ตั้งค่า BU_AI_API_KEY ใน Secrets</p>
                <p className="mt-0.5 text-xs text-amber-900">
                  กรุณาเพิ่มค่า <code className="font-mono">BU_AI_API_KEY</code> ในเมนู{' '}
                  <strong>Settings → Secrets</strong> ของ AI Studio เพื่อเปิดใช้ผู้ช่วยแนะนำห้อง
                  (เชื่อมต่อฝั่งเซิร์ฟเวอร์ผ่าน <code className="font-mono">https://model.bu.ac.th/v1</code>)
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label
                htmlFor="bu-ai-prompt"
                className="block text-xs font-semibold text-navy-900 sm:text-sm"
              >
                ระบุความต้องการใช้งานห้อง
              </label>
              <textarea
                id="bu-ai-prompt"
                rows={2}
                maxLength={1000}
                value={prompt}
                onChange={(event) => {
                  setPrompt(event.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                placeholder="เช่น ต้องการห้องประชุมประมาณ 10 คน ช่วงบ่าย ใช้จอทีวีและไวท์บอร์ด"
                disabled={isSubmitting || bookingsLoading}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 placeholder:text-slate-400 disabled:bg-slate-100"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500">ตัวอย่าง:</span>
              {QUICK_PROMPTS.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  disabled={isSubmitting || bookingsLoading}
                  onClick={() => {
                    setPrompt(sample);
                    setErrorMessage('');
                  }}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                >
                  {sample}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">
                ระบบจะอ้างอิงสถานะว่าง/จองแล้วของวันที่ {selectedDate} จาก Cloud Firestore โดยอัตโนมัติ
              </p>
              <button
                type="submit"
                disabled={isSubmitting || bookingsLoading}
                className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-lg bg-academic-blue px-4 py-2 text-sm font-semibold text-white hover:bg-academic-blue-hover disabled:cursor-not-allowed disabled:bg-slate-300 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>กำลังวิเคราะห์ห้องว่าง...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    <span>ขอคำแนะนำห้องว่าง</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900 sm:text-sm"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {recommendation && (
            <div className="mt-4 rounded-lg border border-teal-border bg-teal-surface p-4 text-sm leading-relaxed text-navy-900">
              <div className="mb-1.5 text-xs font-bold text-teal-available">
                คำแนะนำจากผู้ช่วย BU AI
              </div>
              <div className="whitespace-pre-line">{recommendation}</div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
