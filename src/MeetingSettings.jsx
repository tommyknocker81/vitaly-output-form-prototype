import { useState, useId, useRef, useEffect } from "react";
import { motion, AnimatePresence, Reorder, useDragControls } from "framer-motion";
import { X, Plus, Search, AlertCircle, AlertTriangle, CalendarDays, Video, Info, FileQuestion } from "lucide-react";
import { T } from "./tokens.js";
import { previewValue } from "./lorem.js";
import GripIcon from "./GripIcon.jsx";
import { columnFieldsFor, fieldByKey, versionOf, FORM_DIFFS } from "./formVersions.js";

// Care unit › Meeting (agenda columns from the "Care unit – Meeting agenda columns" canvas,
// styled after the Vitaly MDT meeting Patient list in Figma).

// Agenda columns moved to Care unit › Other settings (see OtherSettings.jsx).
export const MEETING_TABS = ["Meeting dates", "Video conferencing"];

export const AMBER = { bg: "var(--warning-background)", border: "#FFB853", icon: "var(--warning-text)", chipBg: "var(--warning-background)", chipFg: "var(--warning-text)" };

// Empty state for features that take their fields from a form that is not defined yet.
// `missing` lists the forms that are not set: ["request"], ["report"] or both.
export function FormMissing({ title, missing, onGoBasic }) {
  const what = missing.map((m) => `${m} form`).join(" and ");
  const plural = missing.length > 1;
  return (
    <section className="bg-[var(--default-background)] rounded" style={{ border: `1px solid ${T.cardBorder}`, margin: 1 }}>
      {title && (
        <div className="py-4 px-6">
          <h3 className="text-[16px] font-bold uppercase tracking-[1px] leading-[1.2]">{title}</h3>
        </div>
      )}
      <div className={`px-6 pb-6 ${title ? "" : "pt-6"}`}>
        <div className="px-4 py-10 rounded text-center flex flex-col items-center" style={{ border: `1px dashed ${T.gray400}` }}>
          <FileQuestion size={28} color={T.muted} aria-hidden="true" />
          <p className="mt-3 font-semibold">
            The {what} {plural ? "are" : "is"} not defined yet
          </p>
          <p className="mt-1 mb-4 max-w-[460px] text-[14px] leading-[1.5]" style={{ color: T.muted }}>
            The fields come from the {what}, so they can't be configured yet. Define the {what} in Basic information first.
          </p>
          {onGoBasic && <Btn variant="outline" onClick={onGoBasic}>Go to Basic information</Btn>}
        </div>
      </div>
    </section>
  );
}

export function Chip({ bg, fg, children }) {
  return (
    <span className="inline-flex items-center px-2 rounded text-[11px] leading-[20px] font-bold uppercase tracking-[0.06em] shrink-0" style={{ background: bg, color: fg }}>
      {children}
    </span>
  );
}

export function TypeChip({ children }) {
  return <span className="text-[12px] px-2 py-0.5 rounded shrink-0" style={{ background: "var(--default-background)", color: "var(--default-text)" }}>{children}</span>;
}

// Edit action from the design system: "Icons/Small / edit" (Figma 7004:74677), 24px, primary.
// Design-system card tabs ("components/tabs-top" in the Figma card 4384:92905): uppercase 13px,
// active tab bold primary with a 2px underline, the row sits on a 1px divider.
export function CardTabs({ tabs, active, onChange, label }) {
  return (
    <div role="tablist" aria-label={label} className="flex items-stretch h-12" style={{ borderBottom: `1px solid ${T.border}` }}>
      {tabs.map(([key, text]) => {
        const on = key === active;
        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(key)}
            className="h-12 -mb-px px-4 flex items-center text-[13px] leading-[1.2] uppercase whitespace-nowrap"
            style={{ color: on ? T.primary : T.bodyText, fontWeight: on ? 700 : 400, borderBottom: `2px solid ${on ? T.primary : "transparent"}` }}
          >
            <span>{text}</span>
          </button>
        );
      })}
    </div>
  );
}

export function EditIconButton({ label = "Edit", onClick }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="w-8 h-8 -mr-1 flex items-center justify-center rounded transition-colors hover:bg-[var(--primary-10)] focus:outline-none focus-visible:ring-2"
      style={{ color: T.primary, "--tw-ring-color": T.primary }}
    >
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          fill="currentColor"
          d="M16.9999 12.6562V17.0002H6.9999V7.0002H11.3439L13.3439 5.0002H6.9999C5.8959 5.0002 4.9999 5.8952 4.9999 7.0002V17.0002C4.9999 18.1042 5.8959 19.0002 6.9999 19.0002H16.9999C18.1039 19.0002 18.9999 18.1042 18.9999 17.0002V10.6562L16.9999 12.6562ZM12.5659 14.0682L9.8259 14.7842C9.4559 14.8812 9.1189 14.5442 9.2159 14.1742L9.9319 11.4342C9.9769 11.2622 10.0659 11.1052 10.1919 10.9792L17.8789 3.2932C18.2699 2.9022 18.9029 2.9022 19.2929 3.2932L20.7069 4.7072C21.0979 5.0972 21.0979 5.7302 20.7069 6.1212L13.0199 13.8072C12.8949 13.9332 12.7379 14.0232 12.5659 14.0682V14.0682Z"
        />
      </svg>
    </button>
  );
}

export function Btn({ variant = "primary", children, className = "", ...props }) {
  const styles = {
    primary: { background: T.primary, border: `1px solid ${T.primary}`, color: "#fff" },
    outline: { background: "var(--default-background)", border: `1px solid ${T.primary}`, color: T.primary },
    secondary: { background: "var(--secondary-button-background)", border: `1px solid ${T.gray400}`, color: "var(--secondary-button-text)" },
  };
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-1.5 px-[13px] py-[7px] rounded text-[15px] leading-[1.5] transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed ${className}`}
      style={styles[variant]}
      {...props}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------- sample agenda */

// Agenda column order: fixed system columns, with the configurable additional columns in the middle.
const SYSTEM_BEFORE = ["#", "Patient", "Case type", "Organisation"];
const SYSTEM_AFTER = ["Treating clinician", "Referrer", "Status", "Modified", "Publishing"];
const SYSTEM_COLUMNS = [...SYSTEM_BEFORE, ...SYSTEM_AFTER];

const PATIENTS = [
  {
    hospital: "Hospital A",
    rows: [
      { name: "NAVARI, Nema", id: "5402170622", dob: "18/09/1986", sex: "f", tags: ["Re-discussed"], org: "Meander medical center", status: "In review", modified: "19.9.2024", publishing: "—", clinician: "Dr. Campbel", referrer: "Silver River MH" },
      { name: "BAUER, Fredric", id: "5402170622", dob: "18/09/1957", sex: "m", tags: [], org: "Meander medical center", status: "In review", modified: "19.9.2024", publishing: "—", clinician: "Dr. Myers", referrer: "UMC Utrecht" },
      { name: "ROSAIRE, Carry", id: "5402170622", dob: "18/09/1986", sex: "f", tags: ["Re-discussed", "Re-scheduled"], org: "Meander medical center", status: "In review", modified: "19.9.2024", publishing: "—", clinician: "Dr. Campbel", referrer: "Antonius" },
    ],
  },
  {
    hospital: "Hospital B",
    rows: [
      { name: "LARSON, Zoe", id: "5402170622", dob: "18/09/1986", sex: "f", tags: [], org: "Twins Hospital Center", status: "Submitted", modified: "18.9.2024", publishing: "—", clinician: "Dr. Johnson", referrer: "Twins HC" },
      { name: "DAVIS, Eric", id: "5402170622", dob: "18/09/1986", sex: "m", tags: ["Re-scheduled"], org: "Twins Hospital Center", status: "In review", modified: "18.9.2024", publishing: "—", clinician: "Dr. Black", referrer: "Twins HC" },
    ],
  },
];

const TAG_STYLE = {
  "Re-discussed": { bg: "var(--warning-background)", fg: "var(--warning-text)" },
  "Re-scheduled": { bg: "var(--rescheduled-background)", fg: "var(--rescheduled-text)" },
};

function SexIcon({ sex }) {
  const female = sex === "f";
  const c = female ? "#C74139" : T.primary;
  return (
    <span className="w-7 h-7 rounded-full flex items-center justify-center shrink-0" style={{ background: "var(--subtle-background)" }} aria-label={female ? "Female" : "Male"} role="img">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
        {female ? (
          <><circle cx="12" cy="9" r="5" /><path d="M12 14v7M9 18h6" /></>
        ) : (
          <><circle cx="10" cy="14" r="5" /><path d="M14 10l6-6M15 4h5v5" /></>
        )}
      </svg>
    </span>
  );
}

const cellBase = "px-3 py-2.5 whitespace-nowrap text-[14px]";
const SAMPLE_TEXT = previewValue({ type: "Text" });

function AgendaPreview({ columns, mode, setMode, highlight, removed, editing }) {
  const full = mode === "full";
  const extra = columns.map((k) => ({ key: k, field: fieldByKey(k) }));

  const headCfg = (k) => {
    const isRemoved = removed.includes(k);
    const isNew = highlight.includes(k);
    return {
      background: isRemoved ? "var(--danger-background)" : "var(--primary-10)",
      color: isRemoved ? T.danger : "var(--primary-text)",
      textDecoration: isRemoved ? "line-through" : "none",
      outline: isNew ? `2px dashed ${T.primary}` : "none",
      outlineOffset: -2,
    };
  };
  const cellCfg = (k) => ({
    background: removed.includes(k) ? "var(--danger-5)" : "var(--primary-5)",
    color: removed.includes(k) ? T.danger : T.bodyText,
    textDecoration: removed.includes(k) ? "line-through" : "none",
    outline: highlight.includes(k) ? `2px dashed ${T.primary}` : "none",
    outlineOffset: -2,
  });

  return (
    <section className="bg-[var(--default-background)] rounded min-w-0" style={{ border: `1px solid ${T.cardBorder}` }}>
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <h3 className="text-[16px] font-bold uppercase tracking-[1px] leading-[1.2]">Preview</h3>
        <div role="group" aria-label="Preview mode" className="inline-flex rounded overflow-hidden" style={{ border: `1px solid ${T.gray400}` }}>
          {[["extra", "Additional columns"], ["full", "Full agenda"]].map(([m, label], i) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className="px-3 py-1.5 text-[14px]"
              style={{
                background: mode === m ? "var(--primary-10)" : "var(--default-background)",
                color: mode === m ? "var(--primary-text)" : "var(--default-text)",
                fontWeight: mode === m ? 600 : 400,
                borderLeft: i ? `1px solid ${T.gray400}` : "none",
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="px-6 pb-6 pt-2">
        <p className="text-[13px] mb-3" style={{ color: T.muted }}>
          {removed.length
            ? "Struck-through columns disappear once you confirm the review."
            : editing
            ? "Updates as you add, remove and reorder. New columns are outlined."
            : "Meeting agenda · sample data. Configured columns are highlighted."}
        </p>
        <div className="overflow-x-auto rounded" style={{ border: `1px solid ${T.border}` }}>
          <table className="w-full border-collapse text-left">
            <thead>
              <tr style={{ borderBottom: `1px solid ${T.border}` }}>
                <th scope="col" className={`${cellBase} font-semibold w-10`}>#</th>
                <th scope="col" className={`${cellBase} font-semibold`}>Patient</th>
                {full ? (
                  SYSTEM_BEFORE.slice(2).map((c) => <th key={c} scope="col" className={`${cellBase} font-semibold`}>{c}</th>)
                ) : (
                  <th scope="col" className={`${cellBase} font-normal italic`} style={{ color: T.muted }}>+ {SYSTEM_BEFORE.length - 2} system columns</th>
                )}
                <AnimatePresence initial={false}>
                  {extra.map(({ key, field }) => (
                    <motion.th
                      key={key}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      scope="col"
                      className={`${cellBase} font-bold`}
                      style={headCfg(key)}
                    >
                      {field?.label ?? key}
                    </motion.th>
                  ))}
                </AnimatePresence>
                {full ? (
                  SYSTEM_AFTER.map((c) => <th key={c} scope="col" className={`${cellBase} font-semibold`}>{c}</th>)
                ) : (
                  <th scope="col" className={`${cellBase} font-normal italic`} style={{ color: T.muted }}>+ {SYSTEM_AFTER.length} system columns</th>
                )}
              </tr>
            </thead>
            <tbody>
              {PATIENTS.flatMap((g) => g.rows).map((r, i) => (
                <tr key={r.name} style={{ borderBottom: `1px solid ${T.border}` }}>
                  <td className={cellBase} style={{ color: T.gray600 }}>{i + 1}</td>
                  <td className={cellBase}>
                    <div className="flex items-center gap-2.5">
                      <SexIcon sex={r.sex} />
                      <div className="leading-tight">
                        <div className="font-semibold text-[14px]">LAST NAME, first name</div>
                        <div className="text-[12px]" style={{ color: T.gray600 }}>ID xxxxxxx - dd/mm/yyyy</div>
                      </div>
                    </div>
                  </td>
                  {full ? (
                    <>
                      <td className={cellBase}>
                        <div className="flex gap-1">
                          {r.tags.map((t) => (
                            <span key={t} className="px-2 rounded-full text-[11px] leading-[20px] font-bold uppercase tracking-[0.08em]" style={{ background: TAG_STYLE[t].bg, color: TAG_STYLE[t].fg }}>{t}</span>
                              ))}
                            </div>
                          </td>
                          <td className={cellBase}>{SAMPLE_TEXT}</td>
                        </>
                      ) : (
                        <td className={cellBase} style={{ color: T.muted }}>…</td>
                      )}
                      {extra.map(({ key }) => (
                        <td key={key} className={cellBase} style={cellCfg(key)}>
                          {previewValue(fieldByKey(key))}
                        </td>
                      ))}
                      {full ? (
                        [SAMPLE_TEXT, SAMPLE_TEXT, SAMPLE_TEXT, "dd/mm/yyyy", "—"].map((v, j) => <td key={j} className={cellBase}>{v}</td>)
                      ) : (
                        <td className={cellBase} style={{ color: T.muted }}>…</td>
                      )}
                    </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------ columns card */

export function EditRow({ k, n, isNew, onRemove, field, removed }) {
  const controls = useDragControls();
  const f = field ?? fieldByKey(k);
  // Retired, or removed by the form version in review: same red styling as outside edit mode.
  const gone = f.retired || removed;
  return (
    <Reorder.Item
      value={k}
      dragListener={false}
      dragControls={controls}
      whileDrag={{ boxShadow: "0 4px 12px rgba(0,37,50,.14)", borderColor: T.primary, background: "var(--primary-5)", zIndex: 10 }}
      className="relative flex items-center gap-1.5 py-1 pl-0.5 pr-1 rounded select-none"
      style={
        gone
          ? { border: "1px solid var(--danger-background)", background: "var(--danger-background)", boxShadow: `inset 3px 0 0 ${T.danger}` }
          : { border: "1px solid transparent", background: T.light }
      }
    >
      <button
        type="button"
        aria-label={`Reorder ${f.label}`}
        onPointerDown={(e) => controls.start(e)}
        className="w-7 h-9 flex items-center justify-center cursor-grab active:cursor-grabbing touch-none"
      >
        <GripIcon />
      </button>
      <span className="flex-1 font-semibold text-[15px]" style={gone ? { textDecoration: "line-through", color: T.gray600 } : undefined}>{f.label}</span>
      <TypeChip>{f.type}</TypeChip>
      <button type="button" aria-label={`Remove ${f.label}`} onClick={() => onRemove(k)} className="w-9 h-9 flex items-center justify-center rounded hover:bg-[var(--default-background)]" style={{ color: T.gray600 }}>
        <X size={16} />
      </button>
    </Reorder.Item>
  );
}

export function FieldPicker({ available, onAdd, full, label = "Request form fields", onClose }) {
  const [q, setQ] = useState("");
  const ref = useRef(null);
  // Floating dropdown: closes on Escape or a click outside it (the toggle button sits in the same wrapper).
  useEffect(() => {
    if (!onClose) return;
    const down = (e) => { if (ref.current && !ref.current.parentElement.contains(e.target)) onClose(); };
    const key = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [onClose]);
  const list = available.filter((f) => f.label.toLowerCase().includes(q.toLowerCase()));
  const ok = list.filter((f) => !f.unsupported);
  const bad = list.filter((f) => f.unsupported);
  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      ref={ref}
      className="absolute left-0 right-0 top-full z-30 mt-1.5 bg-[var(--default-background)] rounded"
      style={{ border: `1px solid ${T.gray400}`, boxShadow: "0 6px 18px rgba(0,37,50,.12)" }}
    >
      <div className="p-2.5" style={{ borderBottom: "1px solid var(--subtle-background)" }}>
        <label htmlFor="field-search" className="block text-[12px] mb-1" style={{ color: T.muted }}>{label}</label>
        <div className="relative">
          <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2" color={T.muted} />
          <input
            id="field-search"
            type="search"
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search fields…"
            className="w-full h-10 pl-8 pr-2.5 rounded text-[15px] outline-none"
            style={{ border: `1px solid ${T.primary}` }}
          />
        </div>
      </div>
      <ul className="py-1 max-h-[240px] overflow-y-auto">
        {ok.map((f) => (
          <li key={f.key}>
            <button
              type="button"
              disabled={full}
              onClick={() => onAdd(f.key)}
              className="w-full min-h-10 flex items-center gap-2.5 px-3 text-left text-[15px] hover:bg-[var(--page-background)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="flex-1">{f.label}</span>
              {f.isNew && <Chip bg="var(--primary-10)" fg="var(--primary-text)">New</Chip>}
              <TypeChip>{f.type}</TypeChip>
            </button>
          </li>
        ))}
        {ok.length === 0 && <li className="px-3 py-2 text-[14px]" style={{ color: T.muted }}>No matching fields.</li>}
        {bad.length > 0 && (
          <>
            <li className="px-3 pt-2 pb-1 mt-1 text-[11px] font-bold uppercase tracking-[0.08em]" style={{ color: T.muted, borderTop: "1px solid var(--subtle-background)" }}>Not supported</li>
            {bad.map((f) => (
              <li key={f.key}>
                <button type="button" disabled className="w-full min-h-10 flex items-center gap-2.5 px-3 text-left text-[15px]" style={{ color: "var(--muted-text)" }}>
                  <span className="flex-1">{f.label}</span>
                  <span className="text-[12px]">{f.unsupported}</span>
                </button>
              </li>
            ))}
          </>
        )}
      </ul>
    </motion.div>
  );
}

// Icon with an explanatory tooltip, shown on hover and keyboard focus.
export function InfoTip({ label, children }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className="relative flex">
      <button
        type="button"
        aria-label={label}
        aria-describedby={open ? id : undefined}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        className="flex rounded-full focus:outline-none focus-visible:ring-2"
        style={{ "--tw-ring-color": T.danger }}
      >
        <AlertCircle size={22} color={T.danger} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.span
            id={id}
            role="tooltip"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.12 }}
            className="absolute left-[-10px] bottom-[calc(100%+10px)] z-30 w-[300px] rounded px-3.5 py-3 text-[13px] leading-[1.5] text-white shadow-lg"
            style={{ background: "var(--inverse-background)" }}
          >
            {children}
            <span className="absolute left-[17px] -bottom-[5px] w-2.5 h-2.5 rotate-45" style={{ background: "var(--inverse-background)" }} />
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

function SystemColumns() {
  return (
    <details className="mt-5 pt-4" style={{ borderTop: "1px solid var(--subtle-background)" }}>
      <summary className="cursor-pointer text-[14px]" style={{ color: "var(--default-text)" }}>System columns · always shown ({SYSTEM_COLUMNS.length})</summary>
      <p className="mt-2 text-[13px]" style={{ color: T.muted }}>{SYSTEM_BEFORE.join(", ")}, <em>additional columns</em>, {SYSTEM_AFTER.join(", ")}</p>
    </details>
  );
}


// A form change made some configured fields unavailable. They are already left out of the list and the
// preview; this notice names them, and acknowledging it removes them from the configuration for good.
export function UnavailableNotice({ form, title, labels, onAcknowledge }) {
  return (
    <div role="status" className="mt-4 flex gap-2.5 p-3 rounded" style={{ background: AMBER.bg, border: `1px solid ${AMBER.border}` }}>
      <AlertTriangle size={20} color={AMBER.icon} className="shrink-0 mt-0.5" />
      <div className="text-[14px] leading-[1.5] min-w-0">
        <p className="font-semibold">{title ?? `The ${form} form has changed`}</p>
        {labels.length ? (
          <>
            <p className="mt-0.5">
              {labels.length > 1 ? "These fields are no longer available and have been removed:" : "This field is no longer available and has been removed:"}
            </p>
            <ul className="mt-1 list-disc pl-5">
              {labels.map((l) => <li key={l} className="font-semibold">{l}</li>)}
            </ul>
          </>
        ) : (
          <p className="mt-0.5">All configured fields are still available.</p>
        )}
        <Btn className="mt-2.5" onClick={onAcknowledge}>I understand</Btn>
      </div>
    </div>
  );
}

export function AgendaColumns({ agenda, setAgenda, requestForm, onConfirmReview }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(agenda.columns);
  const [picker, setPicker] = useState(false);
  const [mode, setMode] = useState("extra");

  const review = agenda.review;
  const removedInReview = review ? agenda.columns.filter((k) => FORM_DIFFS[review.to].removed.includes(k)) : [];
  // Columns whose field no longer exists on the request form (retired earlier, or removed by the new version).
  const orphans = agenda.columns.filter((k) => fieldByKey(k)?.retired);
  const gone = [...removedInReview, ...orphans];
  // Unavailable columns are left out straight away; the notice names them until it's acknowledged.
  const visible = agenda.columns.filter((k) => !gone.includes(k));
  const acknowledge = () =>
    review ? onConfirmReview(agenda.columns.filter((k) => !orphans.includes(k))) : setAgenda((a) => ({ ...a, columns: a.columns.filter((k) => !orphans.includes(k)) }));
  // While a review is pending the live form is still the old one; edit against it.
  const fields = columnFieldsFor(agenda.builtOn);
  const columns = editing ? draft : visible;
  const added = editing ? draft.filter((k) => !agenda.columns.includes(k)) : [];
  const available = fields.filter((f) => !draft.includes(f.key));
  const full = false; // no maximum: add as many columns as needed

  const startEdit = (withPicker = false) => {
    setDraft(visible);
    setEditing(true);
    setPicker(withPicker);
  };
  const save = () => {
    // Unavailable columns stay stored (hidden) until the notice is acknowledged.
    setAgenda((a) => ({ ...a, columns: [...draft, ...gone] }));
    setEditing(false);
    setPicker(false);
  };

  const status = editing ? (
    null
  ) : gone.length ? (
    <Chip bg={AMBER.chipBg} fg={AMBER.chipFg}>Change</Chip>
  ) : null;

  return (
    <div className="flex flex-col lg:flex-row gap-6 items-start">
      <section
        className="bg-[var(--default-background)] rounded w-full lg:w-[440px] shrink-0"
        style={{ border: editing ? `2px solid ${T.primary}` : `1px solid ${T.cardBorder}`, margin: editing ? 0 : 1 }}
        aria-labelledby="cols-h"
      >
        <div className="flex items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-2.5 flex-wrap">
              <h3 id="cols-h" className="text-[16px] font-bold uppercase tracking-[1px] leading-[1.2]">Agenda columns</h3>
            {status}
          </div>
            {!editing && agenda.columns.length > 0 && (
              <EditIconButton label="Edit agenda columns" onClick={() => startEdit(false)} />
            )}
        </div>

        <div className="px-6 pb-6 pt-2">
          <p className="text-[13px]" style={{ color: T.muted }}>
            Fields from {agenda.builtOn}{editing && " · drag to reorder"}
          </p>
          {!editing && gone.length > 0 && (
            <UnavailableNotice form="request" labels={gone.map((k) => fieldByKey(k).label)} onAcknowledge={acknowledge} />
          )}

          {!editing && visible.length === 0 ? (
            <>
            <div className="mt-5 px-4 py-6 rounded text-center" style={{ border: `1px dashed ${T.gray400}` }}>
              <p className="font-semibold">No additional columns yet</p>
              <p className="mt-1 mb-3.5 text-[14px]" style={{ color: T.muted }}>
                The agenda shows the system columns only. Add any fields from the request form.
              </p>
              <Btn onClick={() => startEdit(true)}><Plus size={16} /> Add column</Btn>
            </div>
            <SystemColumns />
            </>
          ) : (
            <>
              {!editing && (
                <p className="mt-3.5 text-[14px]">Extra columns shown on the MDT meeting agenda, between Organisation and Treating clinician.</p>
              )}

              {editing ? (
                <Reorder.Group axis="y" values={draft} onReorder={setDraft} className="mt-3.5 flex flex-col gap-1.5">
                  {draft.map((k, i) => (
                    <EditRow key={k} k={k} n={i + 1} isNew={added.includes(k)} onRemove={(x) => setDraft((d) => d.filter((y) => y !== x))} />
                  ))}
                </Reorder.Group>
              ) : (
                <ol className="mt-3.5 flex flex-col gap-1.5">
                  {visible.map((k, i) => {
                    const f = fieldByKey(k);
                    return (
                      <li key={k} className="flex items-center gap-2.5 px-3 py-2.5 rounded" style={{ border: "1px solid transparent", background: T.light }}>
                        <span className="w-[22px] h-[22px] rounded-full flex items-center justify-center text-[12px] font-bold" style={{ background: "var(--primary-10)", color: "var(--primary-text)" }}>{i + 1}</span>
                        <span className="flex-1 font-semibold" style={{ color: T.bodyText }}>{f.label}</span>
                        <TypeChip>{f.type}</TypeChip>
                      </li>
                    );
                  })}
                </ol>
              )}

              {editing && (
                <>
                  <div className="relative">
                  <button
                    type="button"
                    aria-expanded={picker}
                    disabled={full && !picker}
                    onClick={() => setPicker((p) => !p)}
                    className="mt-3 w-full min-h-10 inline-flex items-center justify-center gap-1.5 rounded font-semibold text-[15px] disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{ border: `1px dashed ${T.primary}`, color: T.primary }}
                  >
                    <Plus size={16} /> Add column
                  </button>
                  <AnimatePresence>
                    {picker && !full && (
                      <FieldPicker
                        available={available}
                        full={full}
                        onClose={() => setPicker(false)}
                        onAdd={(k) => setDraft((d) => [...d, k])}
                      />
                    )}
                  </AnimatePresence>
                  </div>
                </>
              )}

              <SystemColumns />
            </>
          )}
        </div>

        {editing && (
          <div className="flex justify-end gap-2.5 px-6 py-4 rounded-b" style={{ borderTop: `1px solid ${T.border}`, background: "var(--page-background)" }}>
            <Btn variant="secondary" onClick={() => { setEditing(false); setPicker(false); }}>Cancel</Btn>
            <Btn onClick={save}>Save columns</Btn>
          </div>
        )}

        {!requestForm && (
          <div className="mx-6 mb-6 flex gap-2.5 p-3 rounded" style={{ background: T.light }}>
            <Info size={20} color={T.primary} className="shrink-0" />
            <p className="text-[14px]">Select a request form first. Agenda columns use its fields.</p>
          </div>
        )}
      </section>

      <div className="flex-1 min-w-0 w-full">
        <AgendaPreview
          columns={columns}
          mode={mode}
          setMode={setMode}
          highlight={added}
          removed={[]}
          editing={editing}
        />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- placeholders */

function Placeholder({ icon: Icon, title, text }) {
  return (
    <section className="bg-[var(--default-background)] rounded max-w-[720px]" style={{ border: `1px solid ${T.cardBorder}` }}>
      <div className="p-6">
        <h3 className="text-[16px] font-bold uppercase tracking-[1px] leading-[1.2]">{title}</h3>
      </div>
      <div className="px-6 pb-10 pt-4 flex flex-col items-center text-center gap-3">
        <span className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: "var(--primary-10)" }}>
          <Icon size={24} color={T.primary} />
        </span>
        <p className="text-[15px] font-semibold">Not part of this prototype yet</p>
        <p className="text-[14px] max-w-[440px]" style={{ color: T.muted }}>{text}</p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ page */

export default function MeetingSettings({ tab, setTab }) {
  return (
    <main className="px-8 pt-6 pb-10">
      <h2 className="text-[22px] font-semibold leading-[1.2]">Meeting</h2>
      <div className="mt-6 flex gap-6" style={{ borderBottom: `1px solid ${T.border}` }}>
        {MEETING_TABS.map((t, i) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(i)}
            className="pb-2 text-[15px] -mb-px flex items-center gap-1.5"
            style={{ fontWeight: tab === i ? 600 : 400, borderBottom: tab === i ? `2px solid ${T.primary}` : "2px solid transparent" }}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="mt-6">
        {tab === 0 && (
          <Placeholder icon={CalendarDays} title="Meeting dates" text="Recurring schedule, upcoming meeting dates and exceptions for this care unit will be configured here." />
        )}
        {tab === 1 && (
          <Placeholder icon={Video} title="Video conferencing" text="The video conferencing provider and meeting link settings for this care unit will be configured here." />
        )}
      </div>
    </main>
  );
}
