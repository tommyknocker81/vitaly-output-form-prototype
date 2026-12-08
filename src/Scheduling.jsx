import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Check, X } from "lucide-react";
import { T } from "./tokens.js";
import { Btn, EditIconButton } from "./MeetingSettings.jsx";

// Care unit manager › Basic information › Scheduling card (auto-scheduling, Phase 2).
// How submitted MDT requests are placed on a meeting of this care unit. Built from the handoff brief:
// Manual / Automatic, first meeting on or after the preferred date with an optional near-miss check, capacity per meeting,
// and an optional cut-off.

export const SCHEDULING_DEFAULTS = {
  mode: "manual", // manual | automatic
  requesterCanReschedule: false,
  pool: { tue: true, thu: true },
  nearMissDays: 0, // 0 = off
  capacityEnabled: false,
  capacityTarget: 40,
  capacityManualAbove: false, // schedulers may add patients above the limit by hand
  cutoff: { enabled: false, regularHours: 48 },
  exceptions: { notifyRequester: true, owner: "coordinator", escalate: "2d", autoMoveOnCancel: true },
};

const MODES = [
  ["manual", "Manual", "A scheduler places every request on a meeting."],
  ["automatic", "Automatic", "Vitaly places the request on a meeting as soon as it is submitted."],
];
const SERIES = [
  ["tue", "Oncology MDT · Tuesday 16:00 · weekly"],
  ["thu", "Oncology MDT · Thursday 16:00 · weekly"],
];

/* ------------------------------------------------------------ controls */

// Design-system checkbox ("components/checkbox"): 16px box, label and optional hint.
function Check2({ checked, onChange, label, hint, disabled }) {
  return (
    <label className={`flex gap-2.5 items-start ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}>
      <input type="checkbox" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span
        className="mt-[3px] w-4 h-4 shrink-0 rounded-[2px] flex items-center justify-center peer-focus-visible:ring-2 peer-focus-visible:ring-offset-1"
        style={{ background: checked ? T.primary : "var(--default-background)", border: `1px solid ${checked ? T.primary : T.gray400}`, "--tw-ring-color": T.primary }}
      >
        {checked && <Check size={12} strokeWidth={3} color="#fff" />}
      </span>
      <span className="text-[15px] leading-[1.5]">
        {label}
        {hint && <span className="block text-[14px]" style={{ color: T.muted }}>{hint}</span>}
      </span>
    </label>
  );
}

function Field({ label, children, htmlFor }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block mb-1.5 text-[14px] font-semibold">{label}</label>
      {children}
    </div>
  );
}

const inputCls = "h-10 px-3 rounded text-[15px] outline-none focus:ring-2 disabled:opacity-50 bg-[var(--default-background)]";
const inputStyle = (invalid) => ({ border: `1px solid ${invalid ? T.danger : T.gray400}`, "--tw-ring-color": T.primary, color: T.bodyText });

function NumberInput({ id, value, onChange, invalid, disabled }) {
  return (
    <input
      id={id}
      type="number"
      min={0}
      value={value}
      disabled={disabled}
      aria-invalid={invalid || undefined}
      onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
      className={`${inputCls} w-[120px]`}
      style={inputStyle(invalid)}
    />
  );
}

// Segmented switch, same as the agenda preview mode switch.
function Segmented({ label, value, onChange, options }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded overflow-hidden" style={{ border: `1px solid ${T.gray400}` }}>
      {options.map(([v, l], i) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className="px-3.5 py-1.5 text-[14px]"
          style={{
            background: value === v ? "var(--primary-10)" : "var(--default-background)",
            color: value === v ? "var(--primary-text)" : "var(--default-text)",
            fontWeight: value === v ? 600 : 400,
            borderLeft: i ? `1px solid ${T.gray400}` : "none",
          }}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

function ModeOption({ value, title, text, checked, onSelect }) {
  return (
    <label
      className="flex-1 min-w-[180px] p-4 rounded cursor-pointer"
      style={{
        border: checked ? `2px solid ${T.primary}` : `1px solid ${T.gray400}`,
        margin: checked ? 0 : 1,
        background: checked ? "var(--primary-5)" : "var(--default-background)",
      }}
    >
      <input type="radio" name="sched-mode" value={value} checked={checked} onChange={onSelect} className="peer sr-only" />
      <span className="flex items-center gap-2 font-semibold text-[15px]">
        <span
          className="w-4 h-4 rounded-full flex items-center justify-center shrink-0 peer-focus-visible:ring-2"
          style={{ border: `1px solid ${checked ? T.primary : T.gray400}`, background: "var(--default-background)" }}
        >
          {checked && <span className="w-2 h-2 rounded-full" style={{ background: T.primary }} />}
        </span>
        {title}
      </span>
      <span className="block mt-1.5 text-[14px] leading-[1.5]" style={{ color: T.muted }}>{text}</span>
    </label>
  );
}

/* ------------------------------------------------------------ card */

// One part of the card, separated from the previous one by a divider.
function Part({ title, children, first }) {
  return (
    <div className={first ? "" : "mt-6 pt-6"} style={first ? undefined : { borderTop: `1px solid ${T.border}` }}>
      <div className="mb-3 text-[15px] font-semibold">{title}</div>
      {children}
    </div>
  );
}

// Read-only row in view mode, same as the MDT info fields.
function Row({ label, children }) {
  return (
    <div>
      <div className="text-[14px] font-semibold leading-6">{label}</div>
      <div className="text-[15px] leading-6">{children}</div>
    </div>
  );
}

const label = (list, v) => (list.find(([k]) => k === v) || [, "—"])[1].replace(" (recommended)", "");

export default function SchedulingCard() {
  const [saved, setSaved] = useState(SCHEDULING_DEFAULTS);
  const [s, setS] = useState(SCHEDULING_DEFAULTS);
  const [editing, setEditing] = useState(false);
  const set = (patch) => setS((x) => ({ ...x, ...patch }));
  const setIn = (key, patch) => setS((x) => ({ ...x, [key]: { ...x[key], ...patch } }));

  const capInvalid = s.capacityEnabled && (s.capacityTarget === "" || s.capacityTarget < 1);
  const manual = s.mode === "manual";
  const v = saved;

  // Capacity bar: ends exactly at the maximum (no empty tail).
  const capT = Number(s.capacityTarget) || 0;

  const start = () => { setS(saved); setEditing(true); };
  const cancel = () => { setS(saved); setEditing(false); };
  const save = () => { setSaved(s); setEditing(false); };

  useEffect(() => {
    if (!editing) return;
    const onKey = (e) => e.key === "Escape" && cancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editing, saved]);

  return (
    <section className="bg-[var(--default-background)] rounded" style={{ border: `1px solid ${T.cardBorder}` }} aria-labelledby="sched-h">
      <div className="flex items-center justify-between p-6">
        <h3 id="sched-h" className="text-[16px] font-bold uppercase tracking-[1px] leading-[1.2]" style={{ color: T.bodyText }}>Scheduling</h3>
        <EditIconButton label="Edit scheduling" onClick={start} />
      </div>

      <div className="px-6 pb-6">
        <div className="grid grid-cols-3 gap-x-6 gap-y-6">
          <Row label="Scheduling mode">
            {/* Automatic: green, Manual: blue (light fills, same shape as the "Active" badge). */}
            <span
              className="inline-block mt-0.5 text-[13px] font-semibold px-2 py-0.5 rounded-full"
              style={v.mode === "automatic"
                ? { background: "var(--success-background)", color: "var(--success-text)" }
                : { background: "var(--primary-10)", color: "var(--primary-text)" }}
            >
              {label(MODES, v.mode)}
            </span>
          </Row>
          {v.mode === "manual" && <Row label="Requesters can schedule their own requests">{v.requesterCanReschedule ? "Yes" : "No"}</Row>}
          {v.mode !== "manual" && (
            <>
              <Row label="Matching the preferred date">First meeting on or after the preferred date</Row>
              <Row label="Near-miss check">{v.nearMissDays ? `${v.nearMissDays} day${v.nearMissDays > 1 ? "s" : ""} before the preferred date` : "Off"}</Row>
              <Row label="Capacity per meeting">{v.capacityEnabled ? `${v.capacityTarget} patients${v.capacityManualAbove ? ", manual additions allowed" : ""}` : "Off"}</Row>
              <Row label="Submission cut-off">
                {v.cutoff.enabled ? `${v.cutoff.regularHours} h before the meeting` : "Off"}
              </Row>
            </>
          )}
        </div>
      </div>

      {createPortal(
        <AnimatePresence>
          {editing && (
            <motion.div
              className="fixed inset-0 z-50 flex items-start justify-center px-6 pt-[140px] pb-6"
              style={{ background: "rgba(0,37,50,0.45)" }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onMouseDown={(e) => e.target === e.currentTarget && cancel()}
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="sched-dialog-h"
                initial={{ y: 12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 12, opacity: 0 }}
                className="bg-[var(--default-background)] rounded w-full max-w-[640px] max-h-[calc(100vh-164px)] flex flex-col shadow-xl"
                style={{ color: T.bodyText }}
              >
                <div className="flex items-center justify-between gap-4 px-6 pt-6 pb-4">
                  <h3 id="sched-dialog-h" className="text-[20px] font-semibold leading-[1.2]">Edit scheduling</h3>
                  <button type="button" onClick={cancel} aria-label="Close" className="w-8 h-8 -mr-1 flex items-center justify-center rounded hover:bg-[var(--primary-10)]" style={{ color: T.primary }}>
                    <X size={22} />
                  </button>
                </div>
                <div className="px-6 pb-2 overflow-y-auto">
                  <Part title="Scheduling mode" first>
                    <div role="radiogroup" aria-label="Scheduling mode" className="flex flex-wrap gap-3">
                      {MODES.map(([val, title, text]) => (
                        <ModeOption key={val} value={val} title={title} text={text} checked={s.mode === val} onSelect={() => set({ mode: val })} />
                      ))}
                    </div>
                    {manual && (
                    <div className="mt-5">
                      <Check2
                        checked={s.requesterCanReschedule}
                        onChange={(x) => set({ requesterCanReschedule: x })}
                        label={<strong className="font-semibold">Requesters can schedule their own requests</strong>}
                      />
                    </div>
                    )}
                  </Part>

                  {!manual && (
                    <>
                      <Part title="Matching the preferred date">
                        <p className="text-[15px] leading-[1.5]">
                          Requests go to the first meeting on or after the preferred date. Without a preferred date, they go to the next available meeting.
                        </p>
                        <div className="mt-5">
                          <Check2
                            checked={s.nearMissDays > 0}
                            onChange={(x) => set({ nearMissDays: x ? 1 : 0 })}
                            label={<strong className="font-semibold">Near-miss check</strong>}
                            hint="Flag the request for the scheduler when a meeting falls just before the preferred date. Vitaly still schedules after it and never moves a request earlier on its own."
                          />
                          {s.nearMissDays > 0 && (
                            <div className="mt-3 ml-[26px]">
                              <div className="mb-1.5 text-[14px] font-semibold">Days before the preferred date</div>
                              <Segmented
                                label="Days before the preferred date"
                                value={s.nearMissDays}
                                onChange={(x) => set({ nearMissDays: x })}
                                options={[[1, "1 day"], [2, "2 days"], [3, "3 days"]]}
                              />
                            </div>
                          )}
                        </div>
                      </Part>

                      <Part title="Capacity per meeting">
                        <Check2 checked={s.capacityEnabled} onChange={(x) => set({ capacityEnabled: x })} label="Limit the number of patients per meeting" />
                        {s.capacityEnabled && (
                          <div className="mt-4">
                            <Field label="Patients per meeting" htmlFor="cap-target">
                              <NumberInput id="cap-target" value={s.capacityTarget} invalid={capInvalid} onChange={(x) => set({ capacityTarget: x })} />
                            </Field>
                            {capInvalid && <p className="mt-2 text-[14px]" style={{ color: T.danger }}>Enter at least 1 patient.</p>}
                            <div className="mt-4">
                              <Check2
                                checked={s.capacityManualAbove}
                                onChange={(x) => set({ capacityManualAbove: x })}
                                label="Allow schedulers to add patients above this limit by hand"
                              />
                            </div>
                            <p className="mt-3 text-[14px] leading-[1.5]" style={{ color: T.muted }}>
                              Up to {capT || "the limit"}, requests are placed automatically. After that, the next meeting is used
                              {s.capacityManualAbove ? ", but a scheduler can still add patients by hand." : "."}
                            </p>
                          </div>
                        )}
                      </Part>

                      <Part title="Submission cut-off">
                        <Check2 checked={s.cutoff.enabled} onChange={(x) => setIn("cutoff", { enabled: x })} label="Requests must arrive before a cut-off to be placed on a meeting" />
                        {s.cutoff.enabled && (
                        <div className="mt-4 flex flex-wrap items-end gap-4">
                          <Field label="Cut-off" htmlFor="cut-regular">
                            <NumberInput id="cut-regular" value={s.cutoff.regularHours} onChange={(x) => setIn("cutoff", { regularHours: x })} />
                          </Field>
                          <span className="h-10 flex items-center text-[15px]" style={{ color: T.muted }}>hours before the meeting</span>
                        </div>
                        )}
                      </Part>
                    </>
                  )}

                </div>
                <div className="flex justify-end gap-2.5 px-6 pt-4 pb-6">
                  <Btn variant="outline" onClick={cancel}>Close</Btn>
                  <Btn disabled={capInvalid} onClick={save}>Save</Btn>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </section>
  );
}
