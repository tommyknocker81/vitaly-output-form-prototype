import { useState, useId } from "react";
import { Check } from "lucide-react";
import { T } from "./tokens.js";
import { Btn, EditIconButton } from "./MeetingSettings.jsx";

// Care unit manager › Notifications: which roles get which email.
// Sketch: Figma "Care Unit Manager" page, frames 14678:2 (view) and 14678:560 (edit).
// The table follows the design-system data table (Figma 7624:203901): 56px rows, 8/16px cell padding,
// SemiBold 15px header text, 1px gray-400 row dividers, no fills.

export const ROLES = ["Requester", "Scheduler", "Member", "Scribe", "Chair"];

export const NOTIFICATIONS = [
  { key: "submitted", label: "Request submitted", hint: "A new MDT request is submitted." },
  { key: "rejected", label: "Request rejected by scheduler", hint: "The scheduler rejects the request." },
  { key: "rescheduled", label: "Request rescheduled / reassigned", hint: "The patient moves to another meeting or care unit." },
  { key: "to_reschedule", label: "Request to be rescheduled", hint: "A request is marked to be rescheduled." },
  { key: "cancelled", label: "Request cancelled", hint: "The request is cancelled." },
  { key: "finalised", label: "Request finalised / final report ready", hint: "The final report is signed and available." },
  { key: "agenda", label: "Agenda prepared", hint: "The meeting agenda is ready to review." },
  { key: "meeting_cancelled", label: "Meeting cancelled", hint: "A meeting is cancelled." },
  { key: "flag", label: "Flag added – mark to inform requester", hint: "A patient is flagged to inform the requester." },
];

// Default per notification, in ROLES order (1 = gets the email).
export const DEFAULTS = {
  submitted: [0, 1, 0, 0, 0],
  rejected: [1, 0, 0, 0, 0],
  rescheduled: [1, 0, 0, 0, 0],
  to_reschedule: [0, 1, 0, 0, 0],
  cancelled: [1, 0, 0, 0, 0],
  finalised: [1, 0, 0, 0, 0],
  agenda: [0, 0, 1, 0, 0],
  meeting_cancelled: [0, 0, 1, 0, 0],
  flag: [0, 0, 0, 0, 0],
};

// Design-system checkbox ("checkbox-input"): 16px, 2px radius, primary when checked.
function Checkbox({ checked, onChange, label }) {
  return (
    <label className="inline-flex items-center justify-center w-9 h-9 rounded cursor-pointer hover:bg-[var(--primary-5)]">
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={onChange} aria-label={label} />
      <span
        className="w-4 h-4 rounded-[2px] flex items-center justify-center peer-focus-visible:ring-2 peer-focus-visible:ring-offset-1"
        style={{
          background: checked ? T.primary : "var(--default-background)",
          border: `1px solid ${checked ? T.primary : T.gray400}`,
          "--tw-ring-color": T.primary,
        }}
      >
        {checked && <Check size={12} strokeWidth={3} color="#fff" />}
      </span>
    </label>
  );
}

const cell = "h-14 px-4 py-2 text-[15px] leading-[1.5]";
const line = { borderBottom: `1px solid ${T.gray400}` };
// The Notification column is separated from the role columns by a vertical divider.
const firstCol = { ...line, borderRight: `1px solid ${T.gray400}` };

export default function Notifications({ saved, setSaved }) {
  return (
    <div>
      <p className="mb-6 text-[15px]" style={{ color: T.muted }}>
        Choose which roles receive an email for each event. Users can still turn off emails in their Account settings.
      </p>
      <EmailNotificationsCard saved={saved} onSave={setSaved} defaults={DEFAULTS} resetLabel="Reset to default" />
    </div>
  );
}

// The notification × role table with view and edit mode. Shared with Account settings › Notifications, which
// passes the user's own rows and roles, and `allowed`: cells outside it can't be switched on and stay "—".
export function EmailNotificationsCard({ title = "Email notifications", saved, onSave, defaults, resetLabel, rows: items = NOTIFICATIONS, roles = ROLES.map((_, i) => i), allowed }) {
  const headingId = useId();
  const [draft, setDraft] = useState(saved);
  const [editing, setEditing] = useState(false);
  const rows = editing ? draft : saved;
  const isDefault = items.every((n) => roles.every((i) => !!draft[n.key][i] === !!defaults[n.key][i]));

  const toggle = (key, i) =>
    setDraft((d) => ({ ...d, [key]: d[key].map((v, j) => (j === i ? (v ? 0 : 1) : v)) }));
  const startEdit = () => { setDraft(saved); setEditing(true); };
  const save = () => { onSave(draft); setEditing(false); };

  return (
    <section
      className="bg-[var(--default-background)] rounded"
      style={{ border: editing ? `2px solid ${T.primary}` : `1px solid ${T.cardBorder}`, margin: editing ? 0 : 1 }}
      aria-labelledby={headingId}
    >
      <div className="flex items-center justify-between gap-3 py-4 px-6">
        <h3 id={headingId} className="text-[16px] font-bold uppercase tracking-[1px] leading-[1.2]">{title}</h3>
        {!editing && <EditIconButton label={`Edit ${title.toLowerCase()}`} onClick={startEdit} />}
      </div>

      <div className="px-6 pb-6 pt-0">

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left" style={{ color: T.bodyText }}>
            <thead>
              <tr>
                <th scope="col" className={`${cell} !pl-0 font-semibold min-w-[180px] lg:min-w-[300px] sticky left-0 z-10 bg-[var(--default-background)]`} style={firstCol}>Notification</th>
                {roles.map((i) => (
                  <th key={i} scope="col" className={`${cell} font-semibold text-center !px-2 lg:!px-4 w-[84px] lg:w-[140px] leading-[1.25] lg:whitespace-nowrap`} style={line}>{ROLES[i]}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((n) => (
                <tr key={n.key} className="group hover:bg-[var(--hover-background)]">
                  <th scope="row" className={`${cell} !pl-0 pr-3 font-normal sticky left-0 z-10 bg-[var(--default-background)] group-hover:bg-[var(--hover-background)]`} style={firstCol}>
                    <div className="font-semibold">{n.label}</div>
                    <div className="text-[13px] leading-[1.3]" style={{ color: T.muted }}>{n.hint}</div>
                  </th>
                  {roles.map((i) => {
                    const on = !!rows[n.key][i];
                    return (
                      <td key={i} className={`${cell} text-center !px-2 lg:!px-4`} style={line}>
                        {editing && (!allowed || allowed[n.key][i]) ? (
                          <Checkbox checked={on} onChange={() => toggle(n.key, i)} label={`${n.label}: email ${ROLES[i]}`} />
                        ) : on ? (
                          <Check size={18} strokeWidth={2.5} color={T.primary} className="inline" aria-label="Gets an email" />
                        ) : (
                          <span style={{ color: T.gray400 }} aria-label="No email">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="flex items-center justify-between gap-2.5 px-6 py-4 rounded-b" style={{ borderTop: `1px solid ${T.border}`, background: "var(--page-background)" }}>
          <button
            type="button"
            onClick={() => setDraft(defaults)}
            disabled={isDefault}
            className="text-[15px] disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ color: T.primary }}
          >
            {resetLabel}
          </button>
          <div className="flex gap-2.5">
            <Btn variant="secondary" onClick={() => setEditing(false)}>Cancel</Btn>
            <Btn onClick={save}>Save</Btn>
          </div>
        </div>
      )}
    </section>
  );
}
