import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { ChevronDown, X } from "lucide-react";
import { T } from "./tokens.js";
import { Btn } from "./MeetingSettings.jsx";
import { ROLES, NOTIFICATIONS, DEFAULTS, EmailNotificationsCard } from "./Notifications.jsx";

// Account settings, opened from the profile menu (top right) › Settings.
// Profile, Language and Password follow the current product screens. Notifications is the user's
// side of Care unit manager › Other settings › Notifications.

export const ACCOUNT_TABS = ["Profile", "Language", "Password", "Notifications"];

export const INITIAL_PROFILE = {
  title: "Prof. Dr.",
  firstName: "Johan",
  lastName: "Muller",
  jobTitle: "Oncology",
  organisation: "Vallee des fleurs clinique",
  phone: "",
  email: "johan.muller@example.com",
};
export const fullName = (p) => [p.title, p.firstName, p.lastName].filter(Boolean).join(" ");

const JOB_TITLES = ["Oncology", "Surgery-general", "Radiology", "Pathology", "Cardiology", "Nurse specialist"];
const LANGUAGES = ["English (United Kingdom)", "Nederlands (Nederland)", "Français (Belgique)", "Deutsch (Deutschland)"];

// The example user's care units. Cardiology is the one configured in Care unit manager in this prototype;
// Oncology has its own (fixed) settings.
const ONCOLOGY = { ...DEFAULTS, agenda: [0, 0, 1, 0, 1], meeting_cancelled: [0, 0, 1, 0, 1] };
const CARE_UNITS = [
  { id: "cardiology", name: "Cardiology" },
  { id: "oncology", name: "Oncology", settings: ONCOLOGY },
];
// The example user's roles per care unit, as indexes into ROLES.
const MY_ROLES = { cardiology: [1, 2], oncology: [0, 4] };

// The care unit decides which role gets which email; the user can only turn those off (or back on).
// `own` holds the ones the user turned off, by "notification.role". Everything else follows the care unit.
const effective = (unit, own) =>
  Object.fromEntries(NOTIFICATIONS.map((n) => [n.key, ROLES.map((_, i) => (unit[n.key][i] && !own[`${n.key}.${i}`] ? 1 : 0))]));

/* ------------------------------------------------------------ pieces */

function Card({ title, children }) {
  return (
    <section className="p-6 rounded bg-[var(--default-background)]" style={{ border: `1px solid ${T.cardBorder}` }}>
      <h2 className="text-[20px] font-semibold leading-[1.2]">{title}</h2>
      {children}
    </section>
  );
}

const inputCls = "w-full h-8 px-2.5 rounded text-[15px] outline-none focus:ring-2 disabled:cursor-not-allowed";
const inputStyle = (disabled, invalid) => ({
  border: `1px solid ${invalid ? T.danger : T.gray400}`,
  background: disabled ? "var(--subtle-background)" : "var(--default-background)",
  color: T.bodyText,
  "--tw-ring-color": "rgba(0,128,163,0.25)",
});

function Field({ id, label, required, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="block text-[14px] font-semibold leading-6">
        {label} {required && <span style={{ color: T.danger }} aria-hidden="true">*</span>}
      </label>
      {children}
      {error && <p id={`${id}-error`} className="mt-1 text-[13px]" style={{ color: "var(--danger-text)" }}>{error}</p>}
    </div>
  );
}

function TextField({ id, label, required, error, value, onChange, disabled, ...props }) {
  return (
    <Field id={id} label={label} required={required} error={error}>
      <input
        id={id}
        value={value}
        disabled={disabled}
        required={required}
        aria-invalid={!!error || undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => onChange?.(e.target.value)}
        className={inputCls}
        style={inputStyle(disabled, error)}
        {...props}
      />
    </Field>
  );
}

function SelectField({ id, label, required, value, onChange, options }) {
  return (
    <Field id={id} label={label} required={required}>
      <div className="relative">
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={`${inputCls} appearance-none pr-9`} style={inputStyle(false)}>
          {options.map((o) => <option key={o}>{o}</option>)}
        </select>
        <ChevronDown size={18} color={T.primary} className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
      </div>
    </Field>
  );
}

/* ------------------------------------------------------------ tabs */

function Profile({ saved, onSave }) {
  const [d, setD] = useState(saved);
  const set = (k) => (v) => setD((x) => ({ ...x, [k]: v }));
  const missing = (k) => (d[k].trim() ? null : "This field is required.");
  const dirty = Object.keys(d).some((k) => d[k] !== saved[k]);
  const invalid = !!missing("firstName") || !!missing("lastName");
  return (
    <Card title="Personal data">
      <form noValidate onSubmit={(e) => { e.preventDefault(); if (dirty && !invalid) onSave(d); }}>
        <div className="mt-6 grid sm:grid-cols-2 gap-x-2.5 gap-y-3 max-w-[704px]">
          <TextField id="acc-title" label="Title" value={d.title} onChange={set("title")} />
          <span className="hidden sm:block" />
          <TextField id="acc-first" label="First name" required value={d.firstName} onChange={set("firstName")} error={missing("firstName")} autoComplete="off" />
          <TextField id="acc-last" label="Last name" required value={d.lastName} onChange={set("lastName")} error={missing("lastName")} autoComplete="off" />
          <SelectField id="acc-job" label="Job title" required value={d.jobTitle} onChange={set("jobTitle")} options={JOB_TITLES} />
          <TextField id="acc-org" label="Organisation" value={d.organisation} disabled />
        </div>
        <h2 className="mt-6 text-[20px] font-semibold leading-[1.2]">Contact information</h2>
        <div className="mt-6 grid sm:grid-cols-2 gap-x-2.5 gap-y-3 max-w-[704px]">
          <TextField id="acc-phone" label="Telephone number" type="tel" placeholder="Telephone number" value={d.phone} onChange={set("phone")} autoComplete="off" />
          <TextField id="acc-email" label="Email address" value={d.email} disabled />
        </div>
        <Btn type="submit" className="mt-6" disabled={!dirty || invalid}>Update</Btn>
      </form>
    </Card>
  );
}

function Language({ saved, onSave }) {
  const [lang, setLang] = useState(saved);
  return (
    <Card title="Language preferences">
      <div className="mt-6 max-w-[460px]">
        <p className="mb-3 text-[15px] leading-[1.5]" style={{ color: T.muted }}>
          To change your language preferences, click on the drop-down menu below and select a preferred language.
        </p>
        <SelectField id="acc-lang" label="Language" value={lang} onChange={setLang} options={LANGUAGES} />
        <Btn className="mt-4" disabled={lang === saved} onClick={() => onSave(lang)}>Update</Btn>
      </div>
    </Card>
  );
}

function PasswordDialog({ onClose, onDone }) {
  const [d, setD] = useState({ current: "", next: "", repeat: "" });
  const set = (k) => (v) => setD((x) => ({ ...x, [k]: v }));
  const mismatch = d.repeat && d.next !== d.repeat ? "The passwords don't match." : null;
  const ready = d.current && d.next && d.next === d.repeat;

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <motion.div
      className="fixed inset-0 z-50 flex items-start justify-center px-6 pt-[140px] pb-6"
      style={{ background: "rgba(0,37,50,0.45)", fontFamily: T.fontFamily, color: T.bodyText }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="pw-h"
        noValidate
        onSubmit={(e) => { e.preventDefault(); if (ready) onDone(); }}
        className="w-full max-w-[500px] max-h-[calc(100vh-164px)] overflow-y-auto p-6 rounded shadow-xl bg-[var(--default-background)]"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id="pw-h" className="text-[20px] font-semibold leading-[1.2]">Change password</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="w-8 h-8 -mr-1 flex items-center justify-center rounded hover:bg-[var(--primary-10)]" style={{ color: T.primary }}>
            <X size={22} />
          </button>
        </div>
        <div className="mt-4 flex flex-col gap-3">
          <TextField id="pw-current" type="password" label="Current password" required value={d.current} onChange={set("current")} autoComplete="off" autoFocus />
          <TextField id="pw-next" type="password" label="New password" required value={d.next} onChange={set("next")} autoComplete="new-password" />
          <TextField id="pw-repeat" type="password" label="Repeat new password" required value={d.repeat} onChange={set("repeat")} error={mismatch} autoComplete="new-password" />
        </div>
        <div className="mt-6 flex justify-end gap-2.5">
          <Btn variant="outline" onClick={onClose}>Close</Btn>
          <Btn type="submit" disabled={!ready}>Save</Btn>
        </div>
      </form>
    </motion.div>,
    document.body
  );
}

function Password({ notify }) {
  const [open, setOpen] = useState(false);
  return (
    <Card title="Password & security">
      <p className="mt-6 text-[15px] leading-[1.5]" style={{ color: T.muted }}>
        To change your password click on the button below and fill out all the required fields.
      </p>
      <Btn className="mt-6" onClick={() => setOpen(true)}>Change password</Btn>
      {open && <PasswordDialog onClose={() => setOpen(false)} onDone={() => { setOpen(false); notify("Password changed."); }} />}
    </Card>
  );
}

function UnitNotifications({ name, unit, myRoles, own, setOwn, notify }) {
  // Only what applies to this user: rows and role columns without any email are left out.
  const rows = NOTIFICATIONS.filter((n) => myRoles.some((i) => unit[n.key][i]));
  const roles = myRoles.filter((i) => rows.some((n) => unit[n.key][i]));
  if (!rows.length) return null;
  const save = (draft) => {
    const off = rows.flatMap((n) => roles.filter((i) => unit[n.key][i] && !draft[n.key][i]).map((i) => [`${n.key}.${i}`, true]));
    setOwn(Object.fromEntries(off));
    notify(`${name}: notification settings updated.`);
  };
  return (
    <EmailNotificationsCard
      title={`${name} – Email notifications`}
      saved={effective(unit, own)}
      onSave={save}
      defaults={effective(unit, {})}
      resetLabel="Reset to care unit default"
      rows={rows}
      roles={roles}
      allowed={unit}
    />
  );
}

function MyNotifications({ unit, own, setOwn, notify }) {
  const cards = CARE_UNITS.map((u) => (
    <UnitNotifications
      key={u.id}
      name={u.name}
      unit={u.settings ?? unit}
      myRoles={MY_ROLES[u.id]}
      own={own[u.id] ?? {}}
      setOwn={(o) => setOwn({ ...own, [u.id]: o })}
      notify={notify}
    />
  ));
  return (
    <div className="pt-2">
      <p className="mb-6 text-[15px]" style={{ color: T.muted }}>
        Choose which emails you receive for each of your roles in each care unit. In-app notifications are always on.
      </p>
      <div className="flex flex-col gap-6">
        {cards}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ page */

export default function AccountSettings({ tab, setTab, profile, setProfile, language, setLanguage, unitNotifications, ownNotifications, setOwnNotifications, notify }) {
  return (
    <main className="px-6 pb-24">
      <nav aria-label="Account settings" className="flex gap-6 overflow-x-auto" style={{ borderBottom: `1px solid ${T.border}` }}>
        {ACCOUNT_TABS.map((t, i) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(i)}
            aria-current={tab === i ? "page" : undefined}
            className="h-[54px] shrink-0 text-[14px]"
            style={{ color: tab === i ? T.bodyText : T.muted, fontWeight: tab === i ? 600 : 400, borderBottom: `3px solid ${tab === i ? T.primary : "transparent"}` }}
          >
            {t}
          </button>
        ))}
      </nav>
      <div className="mt-4">
        {tab === 0 && <Profile saved={profile} onSave={(p) => { setProfile(p); notify("Profile updated."); }} />}
        {tab === 1 && <Language saved={language} onSave={(l) => { setLanguage(l); notify("Language preference updated."); }} />}
        {tab === 2 && <Password notify={notify} />}
        {tab === 3 && <MyNotifications unit={unitNotifications} own={ownNotifications} setOwn={setOwnNotifications} notify={notify} />}
      </div>
    </main>
  );
}
