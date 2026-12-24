"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Check, Eraser, Maximize2, Minimize2 } from "lucide-react";
import { hasSignatureInk, SIGNATURE_HEIGHT, SIGNATURE_MAX_LENGTH, SIGNATURE_WIDTH } from "@/lib/signature";

type Point = [number, number];
type Ink = { strokes: Point[][]; halfWidth: number; halfHeight: number; count: number };
const blank = (): Ink => ({ strokes: [], halfWidth: 0, halfHeight: 0, count: 0 });
// Each command takes at most 8 characters. A single tap uses two commands.
const limit = Math.floor(SIGNATURE_MAX_LENGTH / 8);

// Keep strokes centered and in proportion on rotation, in the expanded view
// and on the original 600 x 260 receipt used by reports and Excel.
function fit(ink: Ink, w: number, h: number, max: number) {
  return Math.min(max, w / (2 * ink.halfWidth || 1), h / (2 * ink.halfHeight || 1));
}

function receipt(ink: Ink) {
  const scale = fit(ink, SIGNATURE_WIDTH - 8, SIGNATURE_HEIGHT - 8, 2);
  return ink.strokes.map((stroke) => {
    const coords = stroke.map(([x, y]) =>
      Math.round(SIGNATURE_WIDTH / 2 + x * scale) + " " + Math.round(SIGNATURE_HEIGHT / 2 + y * scale)
    );
    if (coords.length === 1) coords.push(coords[0]);
    return "M" + coords.join("L");
  }).join("");
}

function paint(el: HTMLCanvasElement, ink: Ink) {
  const { width: w, height: h } = el.getBoundingClientRect();
  const ctx = el.getContext("2d");
  if (!ctx || !w || !h) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  if (el.width !== Math.round(w * dpr)) el.width = Math.round(w * dpr);
  if (el.height !== Math.round(h * dpr)) el.height = Math.round(h * dpr);
  ctx.setTransform(el.width / w, 0, 0, el.height / h, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.translate(w / 2, h / 2);
  const scale = fit(ink, w, h, 1);
  ctx.strokeStyle = "#151515";
  ctx.lineWidth = 2.6;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  for (const stroke of ink.strokes) {
    ctx.moveTo(stroke[0][0] * scale, stroke[0][1] * scale);
    for (const [x, y] of stroke) ctx.lineTo(x * scale, y * scale);
  }
  ctx.stroke();
}

export function SignaturePad({ memberName, onChange, onReview, disabled }: {
  memberName: string;
  onChange: (signature: string) => void;
  onReview: () => void;
  disabled: boolean;
}) {
  const small = useRef<HTMLCanvasElement>(null);
  const large = useRef<HTMLCanvasElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const ink = useRef<Ink>(blank());
  const pointer = useRef<number | null>(null);
  const [status, setStatus] = useState<"empty" | "short" | "ready" | "drawing">("empty");
  const [full, setFull] = useState(false);

  useEffect(() => {
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) paint(entry.target as HTMLCanvasElement, ink.current);
    });
    observer.observe(small.current!);
    observer.observe(large.current!);
    return () => observer.disconnect();
  }, []);

  function clear() {
    pointer.current = null;
    ink.current = blank();
    paint(small.current!, ink.current);
    paint(large.current!, ink.current);
    setStatus("empty");
    setFull(false);
    onChange("");
  }

  function add(e: PointerEvent<HTMLCanvasElement>, start: boolean) {
    const data = ink.current;
    if (disabled || full || data.count >= limit) return;
    if (!start && pointer.current !== e.pointerId) return;
    const box = e.currentTarget.getBoundingClientRect();
    if (!box.width || !box.height) return;
    if (start) {
      if (pointer.current !== null || e.button !== 0 || data.count > limit - 2) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      pointer.current = e.pointerId;
      data.strokes.push([]);
      setStatus("drawing");
      onChange("");
    }
    const scale = fit(data, box.width, box.height, 1);
    const x = (Math.min(box.width, Math.max(0, e.clientX - box.left)) - box.width / 2) / scale;
    const y = (Math.min(box.height, Math.max(0, e.clientY - box.top)) - box.height / 2) / scale;
    const stroke = data.strokes[data.strokes.length - 1];
    const last = stroke[stroke.length - 1];
    if (last && Math.hypot(x - last[0], y - last[1]) * scale < 1.5) return;
    data.count += stroke.length === 0 ? 2 : stroke.length === 1 ? 0 : 1;
    stroke.push([x, y]);
    data.halfWidth = Math.max(data.halfWidth, Math.abs(x));
    data.halfHeight = Math.max(data.halfHeight, Math.abs(y));
    paint(e.currentTarget, data);
  }

  function end(e: PointerEvent<HTMLCanvasElement>) {
    if (pointer.current !== e.pointerId) return;
    pointer.current = null;
    const path = receipt(ink.current);
    const valid = hasSignatureInk(path);
    setFull(ink.current.count >= limit - 1);
    setStatus(valid ? "ready" : "short");
    onChange(valid ? path : "");
    if (dialog.current?.open) paint(small.current!, ink.current);
  }

  const events = {
    onPointerDown: (e: PointerEvent<HTMLCanvasElement>) => add(e, true),
    onPointerMove: (e: PointerEvent<HTMLCanvasElement>) => add(e, false),
    onPointerUp: end,
    onPointerCancel: end,
    onLostPointerCapture: end,
  };
  const hint = full ? "ลายเส้นเต็มแล้ว" : status === "short" ? "ลากเส้นเพิ่มอีกนิด" : "";
  const erase = (
    <button type="button" disabled={disabled || status === "empty" || status === "drawing"} onClick={clear}
      className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 px-1 text-[14px] text-text-hi disabled:opacity-50">
      <Eraser size={16} /> ล้างแล้วเซ็นใหม่
    </button>
  );
  return (
    <div className="mt-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-sm text-text-hi">เซ็นยืนยันว่าเทรนครบ 1 ชั่วโมง</span>
        <button type="button" disabled={disabled || status === "drawing"} onClick={() => dialog.current?.showModal()}
          className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-volt/10 px-3 text-sm font-semibold text-volt">
          <Maximize2 size={16} /> เต็มจอ
        </button>
      </div>
      <canvas ref={small} {...events} aria-label="ช่องเซ็นชื่อ"
        className="block aspect-[600/390] w-full touch-none rounded-xl bg-white select-none" />
      <div className="mt-1 flex items-center justify-between gap-1">
        <span role="status" className="text-[13px] text-volt">{hint}</span>
        {erase}
      </div>
      <dialog ref={dialog} data-signature-pad aria-label="เซ็นชื่อเต็มจอ"
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overscroll-contain bg-base p-0 text-text-hi backdrop:bg-base">
        <div className="flex h-full flex-col gap-2 p-3"
          style={{ padding: "max(8px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) max(8px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left))" }}>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-[16px] font-semibold text-text-hi">{memberName}</div>
              <div role="status" className={hint ? "text-[13px] text-volt" : "text-[13px] text-text-lo"}>
                {hint || "เซ็นยืนยันการเทรน 1 ชั่วโมง"}
              </div>
            </div>
            <button type="button" onClick={() => dialog.current?.close()}
              className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 px-2 text-sm text-volt">
              <Minimize2 size={16} /> ย่อจอ
            </button>
          </div>
          <div className="portrait:text-center portrait:text-sm portrait:text-text-lo landscape:hidden">
            หมุนมือถือแนวนอนเพื่อเซ็นได้กว้างขึ้น
          </div>
          <canvas ref={large} {...events} aria-label="ช่องเซ็นชื่อเต็มจอ"
            className="block min-h-0 w-full flex-1 touch-none rounded-xl bg-white select-none" />
          <div className="flex items-center justify-between gap-2">
            {erase}
            <button type="button" disabled={status !== "ready"} onClick={() => {
              dialog.current?.close();
              requestAnimationFrame(onReview);
            }}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg bg-volt px-4 text-sm font-semibold text-volt-ink disabled:opacity-45">
              <Check size={18} /> ใช้ลายเซ็น
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
