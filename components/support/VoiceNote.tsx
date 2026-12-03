"use client";

import { Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
};
type RecognitionCtor = new () => Recognition;

const ctor = (): RecognitionCtor | null => {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

/**
 * 회의 중 말을 글로 받아 적는다(브라우저 음성 인식). 참석자 구두 동의를 확인해야 시작하고,
 * 소리 파일은 만들거나 저장하지 않는다. 받아 적은 글은 회의 메모 끝에 붙고, 저장은 사람이 확인한 뒤에 한다.
 */
export function VoiceNote({ onText, disabled }: { onText: (text: string) => void; disabled?: boolean }) {
  const [asking, setAsking] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);

  useEffect(() => () => rec.current?.stop(), []);

  const start = () => {
    const Ctor = ctor();
    if (!Ctor) {
      setMessage("이 브라우저는 음성 받아쓰기를 지원하지 않아요. Chrome이나 Edge에서 열어 주세요.");
      return;
    }
    const r = new Ctor();
    r.lang = "ko-KR";
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      let live = "";
      for (let i = e.resultIndex; i < e.results.length; i += 1) {
        const part = e.results[i];
        if (part.isFinal) onText(part[0].transcript.trim());
        else live += part[0].transcript;
      }
      setInterim(live);
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") setMessage("마이크 사용이 허용되지 않았어요. 주소창의 마이크 권한을 허용해 주세요.");
      else if (e.error !== "no-speech" && e.error !== "aborted") setMessage("음성을 받아 적지 못했어요. 잠시 뒤 다시 시도해 주세요.");
    };
    r.onend = () => {
      setListening(false);
      setInterim("");
    };
    rec.current = r;
    setMessage(null);
    setAsking(false);
    setAgreed(false);
    setListening(true);
    r.start();
  };

  const stop = () => rec.current?.stop();

  return (
    <div className="mt-3 space-y-2.5">
      {listening ? (
        <>
          <p role="status" className="flex items-center gap-2 text-[13px] font-semibold text-danger">
            <span aria-hidden className="size-2 animate-pulse rounded-full bg-danger" />
            녹음 중 · 말하는 내용을 메모에 받아 적어요
          </p>
          {interim ? <p className="rounded-lg bg-canvas px-3 py-2 text-xs text-ink-2">{interim}</p> : null}
          <button type="button" onClick={stop} className="flex h-10 w-full items-center justify-center gap-1.5 rounded-[10px] border border-danger bg-danger-soft text-[13px] font-semibold text-danger">
            <Square aria-hidden className="size-3.5" />
            녹음 끝내기
          </button>
        </>
      ) : asking ? (
        <div className="space-y-2.5 rounded-xl border border-line bg-canvas p-3">
          <label className="flex items-start gap-2 text-[13px] text-ink">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 size-4 accent-brand" />
            참석자 모두에게 구두로 동의를 받았어요.
          </label>
          <div className="flex gap-2">
            <button type="button" disabled={!agreed} onClick={start} className="h-10 flex-1 rounded-[10px] bg-brand text-[13px] font-semibold text-white disabled:opacity-40">
              <Mic aria-hidden className="mr-1 inline size-3.5" />녹음 시작
            </button>
            <button type="button" onClick={() => { setAsking(false); setAgreed(false); }} className="h-10 rounded-[10px] border border-line bg-surface px-4 text-[13px] font-semibold text-ink-2">취소</button>
          </div>
        </div>
      ) : (
        <button type="button" disabled={disabled} onClick={() => setAsking(true)} className="h-10 w-full rounded-[10px] border border-brand bg-surface text-[13px] font-semibold text-brand hover:bg-brand-row disabled:opacity-40">
          동의 확인 후 녹음 시작
        </button>
      )}
      {message ? <p role="alert" className="text-xs text-danger">{message}</p> : null}
    </div>
  );
}
