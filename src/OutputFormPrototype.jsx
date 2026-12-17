import { useState, useEffect, useRef, useMemo, createContext, useContext } from "react";
import { motion, AnimatePresence, Reorder, useDragControls, LayoutGroup } from "framer-motion";
import { ChevronDown, ChevronLeft, Star, Bell, User, RotateCcw, AlertTriangle, CheckCircle2, Moon, LogOut, Settings, MonitorOff } from "lucide-react";

import { T } from "./tokens.js";
import BasicInformation from "./BasicInformation.jsx";
import MeetingSettings, { Btn, FormMissing } from "./MeetingSettings.jsx";
import { DEFAULTS as NOTIFICATION_DEFAULTS } from "./Notifications.jsx";
import OtherSettings from "./OtherSettings.jsx";
import AccountSettings, { INITIAL_PROFILE, fullName } from "./AccountSettings.jsx";
import HelpDrawer from "./HelpDrawer.jsx";
import GripIcon from "./GripIcon.jsx";
import { SECTION_SOURCE, SOURCE_FORMS, FORM_DIFFS, versionOf, bumpVersion, impactOf, applyDiff, publishSections, agendaImpact, fieldByKey, prepopImpact, pastMdtImpact } from "./formVersions.js";

/*
 * Form data model. Every section is a card on the left and a block in the
 * preview; every field is a toggleable row and one element of that block.
 *
 * kind:   meta | patient | contact | content — how the preview renders it
 * layout: half sections pair up side by side when they are adjacent
 * field.type (content sections):
 *   line  – a single line of text
 *   para  – a paragraph
 *   list  – optional lead line + bullet list
 *   item  – one bullet; consecutive items merge into one list
 * gapAfter adds a paragraph gap below the element.
 */
const INITIAL_SECTIONS = [
  {
    id: "general",
    title: "General info",
    kind: "meta",
    fields: [
      { key: "meeting.name", label: "Meeting name", on: true, prefix: "for", value: "COLORECTAL MDT" },
      { key: "meeting.date", label: "Meeting date", on: true, prefix: "on", value: "18/5/2025" },
      { key: "meeting.time", label: "Meeting time", on: true, prefix: "at", value: "14:30" },
    ],
  },
  {
    id: "patient",
    title: "Patient details",
    kind: "patient",
    fields: [
      { key: "patient.name", label: "Patient name", on: true, value: "BAUER, Ana" },
      { key: "patient.bsn", label: "BSN", on: true, value: "ID 161 885  4347" },
      { key: "patient.birth_date", label: "Birthdate", on: true, value: "16.08.1957 (67yrs)" },
      { key: "patient.gender", label: "Gender", on: true, value: "Female" },
    ],
  },
  {
    id: "clinician",
    title: "Main treating clinican",
    kind: "contact",
    layout: "half",
    fields: [
      { key: "clinician.name", label: "Clinician name", on: true, value: "Dr. CAMPBEL, Sara", strong: true },
      { key: "clinician.specialty", label: "Specialty", on: false, value: "Colorectal surgeon" },
      { key: "clinician.email", label: "Email", on: true, value: "sara.campbel@hospital.com" },
      { key: "clinician.phone", label: "Phone", on: true, value: "+385 544 30 40" },
    ],
  },
  {
    id: "hospital",
    title: "Reffering hospital",
    kind: "contact",
    layout: "half",
    fields: [
      { key: "hospital.name", label: "Hospital name", on: true, value: "Silver River Memorial Hospital", strong: true },
      { key: "hospital.email", label: "Email", on: true, value: "mike.myers@silver-river-hospital.co.uk" },
      { key: "hospital.phone", label: "Phone", on: true, value: "+385 544 30 40" },
    ],
  },
  {
    id: "summary",
    title: "Summary",
    kind: "content",
    fields: [
      {
        key: "summary.presentation", label: "Clinical presentation", on: true, type: "para",
        value: "67-year-old female with moderately differentiated adenocarcinoma of the sigmoid colon, confirmed on colonoscopy biopsy.",
      },
      { key: "summary.comorbidities", label: "Comorbidities", on: true, type: "para", value: "Comorbidities: controlled hypertension, Type 2 diabetes." },
    ],
  },
  {
    id: "radiology",
    title: "Radiology",
    kind: "content",
    layout: "half",
    fields: [
      { key: "radiology.modality", label: "Modality", on: true, type: "line", value: "CT Abdomen/Pelvis, 01/05/2025" },
      {
        key: "radiology.findings", label: "Findings", on: true, type: "list",
        items: [
          "4.8 cm sigmoid lesion, no obstruction",
          "Pericolic lymph nodes (largest 9 mm)",
          "No distant metastases",
        ],
      },
      { key: "radiology.staging", label: "Staging proposal", on: true, type: "line", value: "Staging: T3 N1 M0" },
    ],
  },
  {
    id: "pathology",
    title: "Pathology",
    kind: "content",
    layout: "half",
    fields: [
      { key: "pathology.specimen", label: "Specimen", on: true, type: "line", value: "Specimen: Colonoscopy biopsy" },
      { key: "pathology.tumor_type", label: "Tumor type", on: true, type: "item", value: "Adenocarcinoma, grade 2" },
      { key: "pathology.mmr", label: "MMR / MSI", on: true, type: "item", value: "MMR intact, MSS" },
      { key: "pathology.kras", label: "KRAS / NRAS / BRAF", on: true, type: "item", value: "KRAS/NRAS/BRAF: Wild type" },
    ],
  },
  {
    id: "mdt",
    title: "MDT decision",
    kind: "content",
    fields: [
      { key: "mdt.diagnosis", label: "Diagnosis", on: true, type: "line", value: "Diagnosis: Sigmoid adenocarcinoma, Stage IIIB" },
      { key: "mdt.intent", label: "Treatment intent", on: true, type: "line", value: "Intent: Curative" },
      {
        key: "mdt.plan", label: "Recommended plan", on: true, type: "list", lead: "Plan:",
        items: [
          "Laparoscopic anterior resection",
          "Adjuvant CAPOX 6–8 weeks post-op",
        ],
      },
      { key: "mdt.fitness", label: "Patient fitness", on: true, type: "line", value: "Fitness: WHO PS 1" },
    ],
  },
  {
    id: "next_steps",
    title: "Next steps",
    kind: "content",
    ordered: true,
    fields: [
      { key: "next_steps.surgery", label: "Surgical scheduling", on: true, type: "item", value: "Schedule surgery – Dr. Olivia Foster" },
      { key: "next_steps.oncology", label: "Oncology review", on: true, type: "item", value: "Post-op oncology review – Dr. Claire Dubois" },
      { key: "next_steps.coordinator", label: "GP report", on: true, type: "item", value: "Send report to GP" },
    ],
  },
  {
    id: "attendees",
    title: "MDT attendees",
    kind: "content",
    fields: [
      { key: "attendees.chair", label: "Chair", on: true, type: "item", value: "Prof. Dr. Johan Muller – Oncologist (Chair)" },
      { key: "attendees.surgeon", label: "Surgeon", on: true, type: "item", value: "Dr. Olivia Foster – Surgeon" },
      { key: "attendees.radiologist", label: "Radiologist", on: true, type: "item", value: "Dr. Elise van den Berg – Radiologist" },
      { key: "attendees.pathologist", label: "Pathologist", on: true, type: "item", value: "Dr. Lukas Schmidt – Pathologist" },
    ],
  },
];

const DEFAULT_EXPANDED = ["general", "patient"];

const visibleFields = (s) => s.fields.filter((f) => f.on);

/* ---------------------------------------------------------------- icons */

// 4×4 dot grid used as the drag handle in the Figma cards.
// Drag handle in a 24px slot so rows and section headers keep their alignment.
function DragDots({ color = T.primary }) {
  return (
    <span className="w-6 h-6 flex items-center justify-center">
      <GripIcon color={color} />
    </span>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className="relative flex items-center rounded-[32px] w-8 h-4 p-[2px] transition-colors duration-200 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
      style={{
        background: checked ? T.primary : "var(--default-background)",
        border: checked ? `1px solid ${T.primary}` : "1px solid var(--control-border)",
        "--tw-ring-color": T.primary,
      }}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 600, damping: 35 }}
        className="block w-3 h-3 rounded-full"
        style={{ background: checked ? "#fff" : "var(--control-border)", marginLeft: checked ? "auto" : 0 }}
      />
    </button>
  );
}

/* ------------------------------------------------------------ chrome */

// Condensed primary navigation ("Expanded-nav" 14002:280777). Icons are the Figma exports in ./nav:
// 00 = logo, 01–11 = main items, 12–13 = bottom items.
const NAV_ICONS = import.meta.glob("./nav/*.svg", { eager: true, query: "?url", import: "default" });
const navIcon = (n) => NAV_ICONS[`./nav/${String(n).padStart(2, "0")}.svg`];
const NAV_ACTIVE = 7; // Care unit manager
// Page names follow the Figma icon names; the design has no labels for them yet.
const NAV_PAGES = [
  { n: 1, slug: "patient-search", label: "Patient search" },
  { n: 2, slug: "requests", label: "Requests" },
  { n: 3, slug: "subcategories", label: "Subcategories" },
  { n: 4, slug: "calendar", label: "Calendar" },
  { n: 5, slug: "board", label: "Board" },
  { n: 6, slug: "notifications", label: "Notifications" },
  { n: NAV_ACTIVE, slug: null, label: "Care unit manager" },
  { n: 8, slug: "list", label: "List" },
  { n: 9, slug: "users", label: "Users" },
  { n: 10, slug: "system", label: "System" },
  { n: 11, slug: "reports", label: "Reports" },
  { n: 12, slug: "history", label: "History" },
];

function NavItem({ n, label, active, expanded, bg = "#002532", flip, ...props }) {
  return (
    <button
      type="button"
      className="w-full h-12 px-4 flex items-center gap-4 transition-colors hover:brightness-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
      style={{ background: active ? T.primary : bg }}
      aria-current={active ? "page" : undefined}
      aria-label={label}
      title={expanded ? undefined : label}
      {...props}
    >
      <img src={navIcon(n)} alt="" className={`w-6 h-6 shrink-0 ${flip ? "rotate-180" : ""}`} />
      {expanded && <span className="text-[15px] text-white whitespace-nowrap">{label}</span>}
    </button>
  );
}

// `current` is the open page's slug, null for the care unit, or undefined when none applies (Account settings).
function SideNav({ current, onOpen }) {
  const [expanded, setExpanded] = useState(false);
  const item = (p) => <NavItem key={p.n} n={p.n} label={p.label} expanded={expanded} active={current === p.slug} onClick={() => onOpen(p.slug)} />;
  return (
    <aside className={`${expanded ? "w-60" : "w-14"} shrink-0 sticky top-0 h-screen flex flex-col justify-between overflow-y-auto overflow-x-hidden transition-[width] duration-200`} style={{ background: "#002532" }}>
      <div>
        <div className="h-[108px] px-4 pt-6">
          <img src={navIcon(0)} alt="OpenLine Vitaly" className="w-[25px] h-6" />
        </div>
        <nav aria-label="Main">{NAV_PAGES.slice(0, 11).map(item)}</nav>
      </div>
      <div>
        {item(NAV_PAGES[11])}
        <NavItem n={13} bg="#001922" label={expanded ? "Collapse menu" : "Expand menu"} expanded={expanded} flip={expanded} aria-expanded={expanded} onClick={() => setExpanded((e) => !e)} />
      </div>
    </aside>
  );
}

// Empty state for the navigation items that are not part of this prototype.
function NoPrototype({ page, onOpenUnit }) {
  return (
    <main className="p-6">
      <section className="p-6 rounded bg-[var(--default-background)]" style={{ border: `1px solid ${T.cardBorder}` }}>
        <div className="px-4 py-16 rounded text-center flex flex-col items-center" style={{ border: `1px dashed ${T.gray400}` }}>
          <MonitorOff size={28} color={T.muted} aria-hidden="true" />
          <p className="mt-3 font-semibold">No prototype for this page yet</p>
          <p className="mt-1 mb-4 max-w-[460px] text-[14px] leading-[1.5]" style={{ color: T.muted }}>
            {page.label} is not part of this prototype. You can explore Care unit manager instead.
          </p>
          <Btn variant="outline" onClick={onOpenUnit}>Go to Care unit manager</Btn>
        </div>
      </section>
    </main>
  );
}

function TopHeader({ title, name, onOpenSettings }) {
  return (
    <header className="h-16 bg-[var(--default-background)] flex items-center justify-between px-8" style={{ borderBottom: `1px solid ${T.border}` }}>
      <h1 className="text-[22px] font-semibold" style={{ color: T.bodyText }}>{title}</h1>
      <div className="flex items-center gap-6">
        <Star size={22} fill={T.primary} color={T.primary} />
        <span className="relative">
          <Bell size={22} fill={T.primary} color={T.primary} />
          <span className="absolute -top-0.5 right-0 w-1.5 h-1.5 rounded-full" style={{ background: T.danger }} />
        </span>
        <span className="w-px h-6" style={{ background: T.border }} />
        <ProfileMenu name={name} onOpenSettings={onOpenSettings} />
      </div>
    </header>
  );
}

function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === "dark");
  useEffect(() => {
    if (dark) document.documentElement.dataset.theme = "dark";
    else delete document.documentElement.dataset.theme;
    try { localStorage.setItem("vitaly-theme", dark ? "dark" : "light"); } catch (e) {}
  }, [dark]);
  return [dark, setDark];
}

function ProfileMenu({ name, onOpenSettings }) {
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useTheme();
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} className="flex items-center gap-3">
        <span className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "var(--avatar-background)" }}>
          <User size={18} color={T.primary} fill={T.primary} />
        </span>
        <span className="max-w-[160px] truncate text-[14px] font-semibold" style={{ color: T.bodyText }}>{name}</span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} className="flex"><ChevronDown size={18} color={T.primary} /></motion.span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-[calc(100%+12px)] z-50 w-[240px] rounded shadow-lg py-1"
            style={{ background: "var(--default-background)", border: `1px solid ${T.border}` }}
          >
            <div className="px-4 py-2.5" style={{ borderBottom: `1px solid ${T.border}` }}>
              <p className="text-[14px] font-semibold" style={{ color: T.bodyText }}>{name}</p>
              <p className="text-[13px]" style={{ color: T.muted }}>Care unit manager</p>
            </div>
            <div
              role="menuitemcheckbox"
              aria-checked={dark}
              tabIndex={0}
              onClick={() => setDark((d) => !d)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setDark((d) => !d); } }}
              className="flex items-center justify-between gap-3 px-4 py-2.5 cursor-pointer hover:bg-[var(--primary-5)]"
            >
              <span className="flex items-center gap-2 text-[14px]" style={{ color: T.bodyText }}>
                <Moon size={16} color={T.primary} /> Dark mode
              </span>
              <span className="pointer-events-none"><Toggle checked={dark} onChange={() => {}} label="Dark mode" /></span>
            </div>
            <button type="button" role="menuitem" onClick={() => { setOpen(false); onOpenSettings(); }} className="w-full flex items-center gap-2 px-4 py-2.5 text-[14px] text-left hover:bg-[var(--primary-5)]" style={{ color: T.bodyText }}>
              <Settings size={16} color={T.primary} /> Settings
            </button>
            <button type="button" role="menuitem" className="w-full flex items-center gap-2 px-4 py-2.5 text-[14px] text-left hover:bg-[var(--primary-5)]" style={{ color: T.bodyText }}>
              <LogOut size={16} color={T.primary} /> Log out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const UNIT_TABS = ["Basic information", "Forms", "Meeting", "Other settings", "Members", "Scheduling"];
// Display order: Other settings sits last. Indices (routes, flags) stay as above.
const UNIT_TAB_ORDER = [0, 1, 2, 4, 3];

function UnitHeader({ activeTab, onChange, flags = [] }) {
  // On narrow screens the tab bar scrolls; keep the active tab in view (horizontal scroll only).
  const navRef = useRef(null);
  useEffect(() => {
    const nav = navRef.current;
    const tab = nav?.querySelector("[data-active]");
    if (!nav || !tab) return;
    if (tab.offsetLeft + tab.offsetWidth > nav.scrollLeft + nav.clientWidth) nav.scrollLeft = tab.offsetLeft + tab.offsetWidth - nav.clientWidth + 32;
    else if (tab.offsetLeft < nav.scrollLeft) nav.scrollLeft = tab.offsetLeft;
  }, [activeTab]);
  return (
    <div className="h-[94px] bg-[var(--default-background)] flex items-stretch justify-between gap-4" style={{ borderBottom: `1px solid ${T.border}` }}>
      <div className="flex items-stretch shrink-0">
        <button className="w-8 flex items-center justify-center" aria-label="Back">
          <ChevronLeft size={20} color={T.primary} />
        </button>
        <div className="flex items-center gap-3 px-6" style={{ borderLeft: `1px solid ${T.border}`, borderRight: `1px solid ${T.border}` }}>
          <span className="w-[58px] h-[58px] rounded-full flex items-center justify-center" style={{ border: `1px solid ${T.primary}` }}>
            <span className="w-14 h-14 rounded-full flex items-end justify-center overflow-hidden" style={{ background: "var(--avatar-background)", border: "1px solid var(--avatar-border)" }}>
              <User size={44} color={T.primary} fill={T.primary} strokeWidth={1} className="-mb-1.5" />
            </span>
          </span>
          <div className="leading-tight">
            <div className="text-[14px] font-semibold" style={{ color: T.bodyText }}>Care unit name</div>
            <div className="text-[15px] mt-0.5" style={{ color: T.gray600 }}>Cardiology</div>
          </div>
        </div>
      </div>
      <nav ref={navRef} className="relative flex items-stretch pr-8 min-w-0 overflow-x-auto [scrollbar-width:none]">
        {UNIT_TAB_ORDER.map((i) => {
          const t = UNIT_TABS[i];
          const active = i === activeTab;
          const enabled = i !== 4; // Members is not mocked
          return (
            <button
              key={t}
              data-active={active || undefined}
              onClick={() => enabled && onChange(i)}
              className={`relative shrink-0 2xl:min-w-[145px] px-3 xl:px-4 whitespace-nowrap flex items-center justify-center text-[13px] uppercase ${enabled ? "cursor-pointer" : "cursor-default"}`}
              style={{
                color: active ? T.primary : T.bodyText,
                fontWeight: active ? 700 : 400,
                borderBottom: active ? `2px solid ${T.primary}` : "2px solid transparent",
              }}
            >
              {t}
              {flags[i] && <span className="ml-1.5 w-2 h-2 rounded-full" style={{ background: "#FFB853" }} aria-label="Needs review" />}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

/* ------------------------------------------------------------ editor */

// Review markers for fields touched by a source-form version change.
const STATUS = {
  new: { label: "New", bg: "var(--primary-10)", fg: T.primary },
  changed: { label: "Changed", bg: "var(--warning-background)", fg: "var(--warning-text)" },
  removed: { label: "Removed", bg: "var(--danger-background)", fg: T.danger },
};

function Chip({ bg, fg, children, mono }) {
  return (
    <span
      className="inline-flex items-center px-1.5 rounded text-[11px] leading-[18px] font-semibold uppercase tracking-[0.5px] shrink-0"
      style={{ background: bg, color: fg, fontFamily: mono ? T.mono : undefined, letterSpacing: mono ? 0 : undefined }}
    >
      {children}
    </span>
  );
}

function FieldRow({ field, sourceTag, onToggle, onHover }) {
  const status = field.status && STATUS[field.status];
  const removed = field.status === "removed";
  const controls = useDragControls();
  return (
    <Reorder.Item
      value={field}
      dragListener={false}
      dragControls={controls}
      onMouseEnter={() => onHover(field.key)}
      onMouseLeave={() => onHover(null)}
      whileDrag={{ scale: 1.01, boxShadow: "0 6px 16px rgba(0,0,0,0.12)", zIndex: 10 }}
      className="relative flex items-center justify-between rounded px-3 py-1.5 select-none"
      style={{ background: status ? status.bg : T.light, boxShadow: status ? `inset 3px 0 0 ${status.fg}` : "none" }}
    >
      <div className="flex items-start gap-1 min-w-0">
        <span
          onPointerDown={(e) => controls.start(e)}
          className="w-8 py-2 flex justify-center cursor-grab active:cursor-grabbing touch-none"
          title="Drag to reorder"
        >
          <DragDots />
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[12px] leading-[1.5] truncate" style={{ fontFamily: T.mono, color: T.muted, opacity: field.on ? 1 : 0.6 }}>
              {field.key}
            </span>
            {sourceTag && <Chip bg="var(--default-background)" fg={T.muted} mono>{sourceTag}</Chip>}
            {status && <Chip bg="var(--default-background)" fg={status.fg}>{status.label}</Chip>}
          </div>
          <div
            className="text-[15px] leading-6 font-semibold truncate transition-colors"
            style={{ color: field.on && !removed ? T.bodyText : T.gray600, textDecoration: removed ? "line-through" : "none" }}
          >
            {field.label}
            {field.status === "changed" && field.was !== field.label && (
              <span className="ml-2 text-[13px] font-normal" style={{ color: T.muted }}>was “{field.was}”</span>
            )}
          </div>
        </div>
      </div>
      <div className="px-2 flex items-center">
        {removed ? (
          <span className="text-[13px] text-right leading-tight max-w-[150px]" style={{ color: T.danger }}>Dropped when you publish</span>
        ) : (
          <Toggle checked={field.on} onChange={() => onToggle(field.key)} label={`Show ${field.label}`} />
        )}
      </div>
    </Reorder.Item>
  );
}

function SectionCard({ section, sourceTag, expanded, onToggleExpand, onReorderFields, onToggleField, onHover }) {
  const controls = useDragControls();
  const shown = visibleFields(section).length;
  const total = section.fields.length;
  const changes = section.fields.filter((f) => f.status).length;

  const handle = (
    <span
      onPointerDown={(e) => controls.start(e)}
      onClick={(e) => e.stopPropagation()}
      className="cursor-grab active:cursor-grabbing touch-none flex"
      title="Drag to reorder section"
    >
      <DragDots color={T.primary} />
    </span>
  );

  return (
    <Reorder.Item
      value={section}
      dragListener={false}
      dragControls={controls}
      whileDrag={{ boxShadow: "0 10px 24px rgba(0,0,0,0.14)", zIndex: 20 }}
      className="relative bg-[var(--default-background)] rounded"
      style={{ border: `1px solid ${T.cardBorder}` }}
    >
      <div
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        onClick={onToggleExpand}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onToggleExpand())}
        onMouseEnter={() => onHover(section.id)}
        onMouseLeave={() => onHover(null)}
        className="flex items-center justify-between p-6 cursor-pointer select-none"
      >
        <div className="flex items-center gap-2 pr-2">
          {handle}
          <span className="text-[16px] font-bold uppercase tracking-[1px] leading-[1.2]" style={{ color: T.bodyText }}>
            {section.title}
          </span>
          <span
            className="ml-2 text-[13px] tabular-nums"
            style={{ color: shown ? T.muted : T.danger }}
          >
            {shown ? `${shown}/${total} visible` : "Hidden in output"}
          </span>
          {changes > 0 && <Chip bg="var(--warning-background)" fg="var(--warning-text)">{changes} to review</Chip>}
        </div>
        <motion.span initial={false} animate={{ rotate: expanded ? 180 : 0 }} transition={{ duration: 0.2 }} className="flex">
          <ChevronDown size={22} color={T.primary} />
        </motion.span>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
            className="overflow-hidden"
          >
            <Reorder.Group
              axis="y"
              values={section.fields}
              onReorder={(f) => onReorderFields(section.id, f)}
              className="flex flex-col gap-2 px-6 pb-6"
            >
              {section.fields.map((f) => (
                <FieldRow key={f.key} field={f} sourceTag={sourceTag} onToggle={onToggleField} onHover={onHover} />
              ))}
            </Reorder.Group>
          </motion.div>
        )}
      </AnimatePresence>
    </Reorder.Item>
  );
}

/* ----------------------------------------------------------- preview */

// Hover state from the editor, so preview elements can light up.
const HoverCtx = createContext({ hover: null });

function useLit(...keys) {
  const { hover } = useContext(HoverCtx);
  return hover != null && keys.includes(hover);
}

const litStyle = (lit) => ({
  background: lit ? "rgba(0,128,163,0.10)" : "transparent",
  boxShadow: lit ? `0 0 0 3px rgba(0,128,163,0.10)` : "none",
  borderRadius: 2,
  transition: "background .15s, box-shadow .15s",
});

const FLASH = { backgroundColor: ["rgba(0,128,163,0.22)", "rgba(0,128,163,0)"] };
const blockMotion = {
  initial: { height: 0, opacity: 0 },
  animate: { height: "auto", opacity: 1, ...FLASH },
  exit: { height: 0, opacity: 0 },
  transition: { duration: 0.28, ease: [0.4, 0, 0.2, 1], backgroundColor: { duration: 1.4 } },
};

// A block-level preview element bound to one field key.
function Bit({ k, sectionId, as = "div", className = "", children, style }) {
  const lit = useLit(k, sectionId);
  const M = motion[as];
  return (
    <M data-k={k} {...blockMotion} className={`overflow-hidden ${className}`} style={style}>
      <div style={litStyle(lit)}>{children}</div>
    </M>
  );
}

// An inline preview element (used where several fields share one line).
function InlineBit({ k, sectionId, children }) {
  const lit = useLit(k, sectionId);
  return (
    <motion.span
      data-k={k}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, ...FLASH }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, backgroundColor: { duration: 1.4 } }}
    >
      <span style={litStyle(lit)}>{children}</span>
    </motion.span>
  );
}

function MetaLine({ section }) {
  const fields = visibleFields(section);
  return (
    <p className="text-[15px] leading-[1.5]" style={{ color: "var(--strong-text)" }}>
      Final report
      <AnimatePresence initial={false}>
        {fields.map((f) => (
          <InlineBit key={f.key} k={f.key} sectionId={section.id}>
            {" "}{f.prefix} {f.value}
          </InlineBit>
        ))}
      </AnimatePresence>
    </p>
  );
}

function Logo() {
  return (
    <div className="relative w-[173px] h-[44px] overflow-hidden shrink-0">
      <img
        src={`${import.meta.env.BASE_URL}umc-utrecht.png`}
        alt="UMC Utrecht"
        className="absolute left-0 w-full max-w-none"
        style={{ height: "154.55%", top: "-27.27%" }}
      />
    </div>
  );
}

function PatientBlock({ section }) {
  const fields = visibleFields(section);
  const name = fields.find((f) => f.key === "patient.name");
  // Name is the heading; everything else joins into the ID line in field order.
  const rest = fields.filter((f) => f !== name);
  return (
    <div>
      <AnimatePresence initial={false}>
        {name && (
          <Bit key={name.key} k={name.key} sectionId={section.id}>
            <h2 className="text-[24px] leading-[1.2] font-semibold pb-1.5" style={{ color: "var(--strong-text)" }}>{name.value}</h2>
          </Bit>
        )}
      </AnimatePresence>
      {rest.length > 0 && (
        <p className="text-[15px] leading-[1.5]" style={{ color: "var(--strong-text)" }}>
          <AnimatePresence initial={false}>
            {rest.map((f, i) => (
              <InlineBit key={f.key} k={f.key} sectionId={section.id}>
                {i > 0 && " - "}{f.value}
              </InlineBit>
            ))}
          </AnimatePresence>
        </p>
      )}
    </div>
  );
}

function ContactBlock({ section }) {
  const lit = useLit(section.id);
  return (
    <div>
      <h3 className="text-[16px] font-bold uppercase tracking-[1px] leading-[1.2] mb-1" style={{ color: "var(--strong-text)", ...litStyle(lit) }}>
        {section.title}
      </h3>
      <AnimatePresence initial={false}>
        {visibleFields(section).map((f) => (
          <Bit key={f.key} k={f.key} sectionId={section.id}>
            <div className={`text-[15px] leading-6 ${f.strong ? "font-semibold" : ""}`} style={{ color: f.strong ? T.bodyText : "var(--strong-text)" }}>
              <Val f={f} />
            </div>
          </Bit>
        ))}
      </AnimatePresence>
    </div>
  );
}

function SectionHeading({ section }) {
  const lit = useLit(section.id);
  return (
    <div className="flex items-center gap-2 mb-[15px]">
      <h3 className="text-[16px] font-bold uppercase tracking-[1px] leading-[1.2] whitespace-nowrap" style={{ color: "var(--strong-text)", ...litStyle(lit) }}>
        {section.title}
      </h3>
      <span className="flex-1 h-px" style={{ background: T.border }} />
    </div>
  );
}

// Groups consecutive `item` fields into a single list so bullets/numbering flow.
function groupFields(fields) {
  const groups = [];
  for (const f of fields) {
    const last = groups[groups.length - 1];
    if (f.type === "item" && last?.type === "items") last.fields.push(f);
    else if (f.type === "item") groups.push({ type: "items", id: f.key, fields: [f] });
    else groups.push({ type: "single", id: f.key, field: f });
  }
  return groups;
}

const textCls = "text-[15px] leading-[1.5]";

// Field value in the preview, marked while its output form is under review.
function Val({ f, children }) {
  const content = children ?? f.value;
  if (f.status === "removed") {
    return (
      <span style={{ color: T.danger, textDecoration: "line-through" }} title="Removed in the new source form version">
        {content}
      </span>
    );
  }
  if (f.status === "changed" || f.status === "new") {
    const bg = f.status === "new" ? "rgba(0,128,163,0.12)" : "rgba(255,184,83,0.28)";
    return <span style={{ background: bg, borderRadius: 2, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>{content}</span>;
  }
  return content;
}

function ContentBlock({ section }) {
  const groups = groupFields(visibleFields(section));
  const ListTag = section.ordered ? "ol" : "ul";
  return (
    <div>
      <SectionHeading section={section} />
      <div style={{ color: "var(--strong-text)" }}>
        <AnimatePresence initial={false}>
          {groups.map((g, gi) => {
            const isLast = gi === groups.length - 1;
            if (g.type === "items") {
              return (
                <motion.div key={`grp-${section.id}`} layout="position">
                  {/* Markers are drawn by hand: native ones sit outside the box and get clipped by the height animation. */}
                  <ListTag className={textCls}>
                    <AnimatePresence initial={false}>
                      {g.fields.map((f, i) => (
                        <Bit key={f.key} k={f.key} sectionId={section.id} as="li">
                          <div className="flex">
                            <span className="w-[22px] shrink-0 pl-1.5 tabular-nums">{section.ordered ? `${i + 1}.` : "•"}</span>
                            <span><Val f={f} /></span>
                          </div>
                        </Bit>
                      ))}
                    </AnimatePresence>
                  </ListTag>
                </motion.div>
              );
            }
            const f = g.field;
            const gap = f.gapAfter && !isLast ? "pb-[23px]" : "";
            return (
              <Bit key={f.key} k={f.key} sectionId={section.id}>
                <div className={gap}>
                  {f.type === "list" ? (
                    <div className={textCls}>
                      {f.lead && <div><Val f={f}>{f.lead}</Val></div>}
                      <ul>
                        {f.items.map((it) => (
                          <li key={it} className="flex">
                            <span className="w-[22px] shrink-0 pl-1.5">•</span>
                            <span>{it}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className={textCls}><Val f={f} /></div>
                  )}
                </div>
              </Bit>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}

// Summary-style sections: paragraph fields flow together inline.
function ParagraphBlock({ section }) {
  return (
    <div>
      <SectionHeading section={section} />
      <p className={textCls} style={{ color: "var(--strong-text)" }}>
        <AnimatePresence initial={false}>
          {visibleFields(section).map((f, i) => (
            <InlineBit key={f.key} k={f.key} sectionId={section.id}>
              {i > 0 && " "}<Val f={f} />
            </InlineBit>
          ))}
        </AnimatePresence>
      </p>
    </div>
  );
}

function renderBlock(section) {
  switch (section.kind) {
    case "meta": return <MetaLine section={section} />;
    case "patient": return <PatientBlock section={section} />;
    case "contact": return <ContactBlock section={section} />;
    default:
      return section.fields.every((f) => f.type === "para")
        ? <ParagraphBlock section={section} />
        : <ContentBlock section={section} />;
  }
}

// Turns the ordered visible sections into rows; adjacent half-width sections pair up.
function buildRows(sections) {
  const rows = [];
  for (let i = 0; i < sections.length; i++) {
    const s = sections[i];
    const next = sections[i + 1];
    if (s.layout === "half" && next?.layout === "half") {
      rows.push([s, next]);
      i++;
    } else rows.push([s]);
  }
  return rows;
}

// Header-like sections are separated by full-width rules, as in the Figma letterhead.
const isFramed = (row) => row.some((s) => s.kind !== "content");

function Preview({ sections }) {
  const visible = sections.filter((s) => visibleFields(s).length > 0);
  const meta = visible.find((s) => s.kind === "meta");
  const metaFirst = visible[0]?.kind === "meta";
  const rows = buildRows(metaFirst ? visible.slice(1) : visible);

  return (
    <div className="bg-[var(--default-background)] mx-auto max-w-[976px] px-12 py-12 shadow-[0_1px_3px_rgba(0,0,0,0.06)]" style={{ fontFamily: T.fontFamily }}>
      {/* Letterhead */}
      <div className="flex items-center justify-between gap-6 min-h-[44px]">
        <div className="min-w-0">{metaFirst && <MetaLine section={meta} />}</div>
        <Logo />
      </div>
      <hr className="my-8 border-0 h-px" style={{ background: "var(--strong-text)" }} />

      <LayoutGroup>
        <AnimatePresence initial={false} mode="popLayout">
          {rows.map((row, ri) => {
            const isLast = ri === rows.length - 1;
            const framed = isFramed(row);
            const nextFramed = !isLast && isFramed(rows[ri + 1]);
            return (
              <motion.div
                key={row.map((s) => s.id).join("+")}
                layout="position"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto", ...FLASH }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1], backgroundColor: { duration: 1.4 } }}
                data-k={row.map((s) => s.id).join(" ")}
                className="overflow-hidden"
              >
                <div className={row.length === 2 ? "grid grid-cols-2 gap-6" : ""}>
                  {row.map((s) => <div key={s.id} className="min-w-0">{renderBlock(s)}</div>)}
                </div>
                {!isLast && (framed || nextFramed ? (
                  <hr className="my-8 border-0 h-px" style={{ background: framed ? "var(--strong-text)" : T.border }} />
                ) : (
                  <div className="h-6" />
                ))}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </LayoutGroup>

      {visible.length === 0 && (
        <p className="text-[15px] italic py-10 text-center" style={{ color: T.gray600 }}>
          All fields are hidden — nothing will be printed.
        </p>
      )}

      {/* Running footer */}
      <div className="flex items-center justify-between gap-6 mt-8 pt-0 min-h-[44px]">
        <div className="min-w-0">{meta && <MetaLine section={meta} />}</div>
        <Logo />
      </div>
    </div>
  );
}

// EMR output: the same report as a structured note sent to the EHR, not a styled letter.
function EmrValue({ f }) {
  if (f.type === "list") {
    return (
      <>
        {f.lead && <div><Val f={f}>{f.lead}</Val></div>}
        {f.items.map((it) => <div key={it}>- <Val f={f}>{it}</Val></div>)}
      </>
    );
  }
  return <Val f={f} />;
}

function EmrPreview({ sections }) {
  const visible = sections.filter((s) => visibleFields(s).length > 0);
  return (
    <div className="bg-[var(--default-background)] mx-auto max-w-[760px] shadow-[0_1px_3px_rgba(0,0,0,0.06)] rounded" style={{ fontFamily: T.fontFamily }}>
      <div className="flex items-center justify-between gap-4 px-6 py-3 rounded-t" style={{ background: "#002532", color: "#fff" }}>
        <span className="text-[13px] font-semibold uppercase tracking-[1px]">EMR note · MDT report</span>
        <span className="text-[12px]" style={{ color: "rgba(255,255,255,0.72)", fontFamily: T.mono }}>Composition · sent on publish</span>
      </div>
      <div className="px-6 py-5 flex flex-col gap-5 text-[14px] leading-[1.55]" style={{ color: T.bodyText }}>
        {visible.length === 0 && (
          <p className="italic text-center py-8" style={{ color: T.gray600 }}>All fields are hidden — nothing will be sent to the EMR.</p>
        )}
        {visible.map((s) => (
          <section key={s.id}>
            <h4 className="text-[12px] font-bold uppercase tracking-[1px] pb-1 mb-2" style={{ color: T.primary, borderBottom: `1px solid ${T.border}` }}>
              {s.title}
            </h4>
            {s.kind === "content" ? (
              <div className="flex flex-col gap-0.5">
                {visibleFields(s).map((f, i) => (
                  <div key={f.key}>
                    {f.type === "item" ? <>{s.ordered ? `${i + 1}.` : "-"} <Val f={f} /></> : <EmrValue f={f} />}
                  </div>
                ))}
              </div>
            ) : (
              <dl className="grid grid-cols-[180px_1fr] gap-x-4 gap-y-0.5">
                {visibleFields(s).map((f) => (
                  <div key={f.key} className="contents">
                    <dt style={{ color: T.muted }}>{f.label}</dt>
                    <dd><Val f={f} /></dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------- output forms */

const pick = (ids) => INITIAL_SECTIONS.filter((s) => ids.includes(s.id));
const INITIAL_BUILT_ON = { request: "CRC request form v1", report: "CRC report form v1" };

// The EMR output starts from the PDF set-up minus what a structured EHR note doesn't need.
const EMR_HIDDEN = ["meeting.time", "attendees.radiologist", "attendees.pathologist"];
function emrDefaults(sections) {
  return sections.map((s) => ({ ...s, fields: s.fields.map((f) => (EMR_HIDDEN.includes(f.key) ? { ...f, on: false } : f)) }));
}

// A care unit can own several output forms; each picks its own sections.
const INITIAL_OUTPUT_FORMS = [
  { id: "mdt-report", name: "MDT final report", version: "1.3", sections: INITIAL_SECTIONS },
  { id: "gp-letter", name: "GP summary letter", version: "2.1", sections: pick(["general", "patient", "clinician", "summary", "mdt", "next_steps"]) },
  { id: "attendance", name: "Attendance record", version: "1.0", sections: pick(["general", "attendees"]) },
].map((f) => {
  const emr = emrDefaults(f.sections);
  return { ...f, baseline: f.sections, emr: { sections: emr, baseline: emr }, builtOn: INITIAL_BUILT_ON, reviews: [], preReview: null };
});

const sourcesUsed = (sections) => [...new Set(sections.map((s) => SECTION_SOURCE[s.id]).filter((x) => x !== "system"))];

function sourceTagFor(form, sectionId) {
  const src = SECTION_SOURCE[sectionId];
  if (src === "system") return "SYSTEM";
  const review = form.reviews.find((r) => r.source === src);
  return `${SOURCE_FORMS[src].short.toUpperCase()} ${versionOf(review ? review.to : form.builtOn[src])}`;
}

function StatusChip({ form }) {
  return form.reviews.length ? (
    <Chip bg="var(--warning-background)" fg="var(--warning-text)">Review needed</Chip>
  ) : (
    <Chip bg="var(--success-background)" fg="var(--success-text)">Up to date</Chip>
  );
}

function OutputFormSwitcher({ forms, active, onSelect }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 text-left">
        <h3 className="text-[18px] font-semibold leading-[1.2]">{active.name} v{active.version}</h3>
        <ChevronDown size={20} color={T.primary} />
        <StatusChip form={active} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 top-9 z-30 w-[380px] bg-[var(--default-background)] rounded py-1 shadow-lg"
            style={{ border: `1px solid ${T.border}` }}
          >
            <li className="px-4 pt-2 pb-1 text-[12px] uppercase tracking-[1px] font-semibold" style={{ color: T.muted }}>
              Output forms of this care unit
            </li>
            {forms.map((f) => {
              const used = sourcesUsed(f.sections);
              return (
                <li key={f.id}>
                  <button
                    type="button"
                    onClick={() => { onSelect(f.id); setOpen(false); }}
                    className="w-full text-left px-4 py-2 hover:bg-[var(--page-background)]"
                    style={{ background: f.id === active.id ? "var(--primary-5)" : undefined }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[15px] font-semibold" style={{ color: T.bodyText }}>{f.name} v{f.version}</span>
                      <StatusChip form={f} />
                    </div>
                    <div className="text-[13px]" style={{ color: T.muted }}>
                      {used.length ? `Uses ${used.map((u) => f.builtOn[u]).join(" · ")}` : "System data only – not affected by form changes"}
                    </div>
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

function ReviewBanner({ form, onPublish }) {
  const all = form.sections.flatMap((s) => s.fields);
  const count = (st) => all.filter((f) => f.status === st).length;
  const [added, changed, removed] = [count("new"), count("changed"), count("removed")];
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-6 rounded p-4 flex items-start gap-3"
      style={{ background: "var(--warning-background)", border: "1px solid #FFB853" }}
    >
      <AlertTriangle size={20} color="var(--warning-text)" className="shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0 text-[15px] leading-[1.5]" style={{ color: T.bodyText }}>
        <div className="font-semibold">
          {form.reviews.map((r) => `${SOURCE_FORMS[r.source].label}: ${r.from} → ${versionOf(r.to)}`).join(" · ")}
        </div>
        <div>
          {[
            added && `${added} new field${added > 1 ? "s" : ""} (added hidden)`,
            changed && `${changed} changed`,
            removed && `${removed} removed`,
          ].filter(Boolean).join(", ")}
          . Check the marked fields below, then publish. Removed fields are dropped on publish.
        </div>
        <div className="text-[13px] mt-1" style={{ color: T.muted }}>
          The new form version goes live once every affected output form is published. Cases already in progress keep their current versions.
        </div>
      </div>
      <button
        type="button"
        onClick={onPublish}
        className="shrink-0 px-[13px] py-[7px] rounded text-[15px] text-white hover:opacity-90"
        style={{ background: T.primary }}
      >
        Publish v{bumpVersion(form.version)}
      </button>
    </motion.div>
  );
}

const CHANNELS = [
  ["pdf", "PDF output"],
  ["emr", "EMR output"],
];

function OutputFormEditor({ form, forms, onSelectForm, channel, setChannel, setSections, onPublish }) {
  // PDF and EMR each keep their own field visibility and order.
  const sections = channel === "emr" ? form.emr.sections : form.sections;
  const baseline = channel === "emr" ? form.emr.baseline : form.baseline;
  const [expanded, setExpanded] = useState(() => new Set(DEFAULT_EXPANDED));
  const [hover, setHover] = useState(null);
  const scrollRef = useRef(null);
  const pendingScroll = useRef(null);

  // Open every section that holds changes when a review starts.
  const reviewKey = form.reviews.map((r) => r.to).join();
  useEffect(() => {
    const ids = sections.filter((s) => s.fields.some((f) => f.status)).map((s) => s.id);
    if (ids.length) setExpanded((prev) => new Set([...prev, ...ids]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reviewKey]);

  const toggleField = (key) => {
    setSections((prev) =>
      prev.map((s) => ({
        ...s,
        fields: s.fields.map((f) => {
          if (f.key !== key) return f;
          if (!f.on) pendingScroll.current = key;
          return { ...f, on: !f.on };
        }),
      }))
    );
  };

  const reorderFields = (sectionId, fields) =>
    setSections((prev) => prev.map((s) => (s.id === sectionId ? { ...s, fields } : s)));

  const toggleExpand = (id) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  // Bring a field that was just switched on into view in the preview.
  useEffect(() => {
    const key = pendingScroll.current;
    if (!key || !scrollRef.current) return;
    pendingScroll.current = null;
    const t = setTimeout(() => {
      const el = scrollRef.current?.querySelector(`[data-k="${key}"]`);
      el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }, 320);
    return () => clearTimeout(t);
  }, [sections]);

  const isDirty = sections !== baseline;
  const used = sourcesUsed(sections);

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <OutputFormSwitcher forms={forms} active={form} onSelect={onSelectForm} />
          <div className="text-[13px] mt-1" style={{ color: T.muted }}>
            {used.length ? `Built on ${used.map((u) => form.builtOn[u]).join(" · ")}` : "Uses system data only"}
          </div>
        </div>
        <button
          onClick={() => setSections(baseline)}
          disabled={!isDirty}
          className="flex items-center gap-1.5 text-[14px] font-semibold disabled:opacity-0 transition-opacity mt-1"
          style={{ color: T.primary }}
        >
          <RotateCcw size={15} /> Reset changes
        </button>
      </div>

      {form.reviews.length > 0 && <ReviewBanner form={form} onPublish={onPublish} />}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <span className="text-[14px] font-semibold" style={{ color: T.bodyText }}>Output</span>
        <div role="group" aria-label="Output document" className="inline-flex rounded overflow-hidden" style={{ border: `1px solid ${T.gray400}` }}>
          {CHANNELS.map(([id, label], i) => (
            <button
              key={id}
              type="button"
              aria-pressed={channel === id}
              onClick={() => setChannel(id)}
              className="px-4 py-1.5 text-[14px]"
              style={{
                background: channel === id ? "var(--primary-10)" : "var(--default-background)",
                color: channel === id ? "var(--primary-text)" : "var(--default-text)",
                fontWeight: channel === id ? 600 : 400,
                borderLeft: i ? `1px solid ${T.gray400}` : "none",
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="text-[13px]" style={{ color: T.muted }}>
          {channel === "pdf" ? "The printable report (PDF)." : "The structured note sent to the patient's EHR."} Each output has its own field set-up.
        </span>
      </div>

      <div className="mt-6 grid gap-6 items-start grid-cols-1 lg:grid-cols-[minmax(420px,737fr)_minmax(0,1039fr)]">
        {/* Left: form data sections */}
        <Reorder.Group axis="y" values={sections} onReorder={setSections} className="flex flex-col gap-4">
          {sections.map((s) => (
            <SectionCard
              key={s.id}
              section={s}
              sourceTag={sourceTagFor(form, s.id)}
              expanded={expanded.has(s.id)}
              onToggleExpand={() => toggleExpand(s.id)}
              onReorderFields={reorderFields}
              onToggleField={toggleField}
              onHover={setHover}
            />
          ))}
        </Reorder.Group>

        {/* Right: live preview */}
        <section
          className="bg-[var(--default-background)] rounded flex flex-col lg:sticky lg:top-6 lg:max-h-[calc(100vh-48px)]"
          style={{ border: `1px solid ${T.cardBorder}` }}
        >
          <div className="p-6 flex items-center justify-between">
            <span className="text-[16px] font-bold uppercase tracking-[1px] leading-[1.2]">Preview · {channel === "emr" ? "EMR" : "PDF"}</span>
            <span className="text-[13px]" style={{ color: T.muted }}>
              {sections.reduce((n, s) => n + visibleFields(s).length, 0)} of{" "}
              {sections.reduce((n, s) => n + s.fields.length, 0)} fields shown
            </span>
          </div>
          <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto px-[30px] py-4" style={{ background: T.light }}>
            <HoverCtx.Provider value={{ hover }}>
              {channel === "emr" ? <EmrPreview sections={sections} /> : <Preview sections={sections} />}
            </HoverCtx.Provider>
          </div>
        </section>
      </div>
    </div>
  );
}

// Forms holds the output documents only (report form pre-population moved to Other settings).
function FormsPage({ children }) {
  return (
    <main className="px-8 pt-6 pb-10">
      <h2 className="text-[22px] font-semibold leading-[1.2] mb-6">Forms</h2>
      {children}
    </main>
  );
}

/* -------------------------------------------------------------- page */

/* ---------------------------------------------------------- deep links */

// Every tab has its own link, e.g. #/other-settings/past-mdts-fields, #/other-settings/pre-population or #/forms/gp-letter/emr.
const UNIT_SLUGS = ["basic-information", "forms", "meeting", "other-settings", null, "scheduling"];
const MEETING_SLUGS = ["meeting-dates", "video-conferencing"];
const ACCOUNT_SLUGS = ["profile", "language", "password", "notifications"];
const OTHER_SLUGS = ["agenda-columns", "past-mdts-fields", "pre-population", "notifications"];

function routeFromHash(hash = window.location.hash) {
  let [unit, sub] = hash.replace(/^#\/?/, "").split("/");
  if (unit === "page") return NAV_PAGES.some((p) => p.slug && p.slug === sub) ? { account: null, page: sub } : null;
  if (unit === "account-settings") return { page: null, account: Math.max(0, ACCOUNT_SLUGS.indexOf(sub)) };
  // Agenda columns used to live under Meeting; old links keep working.
  if (unit === "meeting" && sub === "agenda-columns") unit = "other-settings";
  // Pre-population used to live under Forms; old links keep working.
  if ((unit === "forms" || unit === "output-forms") && sub === "pre-population") unit = "other-settings";
  // Notifications was briefly a top-level tab; old links keep working.
  if (unit === "notifications") { unit = "other-settings"; sub = "notifications"; }
  // Scheduling was briefly a tab of its own; it is now a card in Basic information.
  if (unit === "scheduling") { unit = "basic-information"; sub = undefined; }
  // "output-forms" was the earlier name of the Forms tab; old links keep working.
  const unitTab = UNIT_SLUGS.indexOf(unit === "output-forms" ? "forms" : unit);
  if (unitTab < 0) return null;
  const channel = hash.split("/")[3];
  return {
    account: null,
    page: null,
    unitTab,
    meetingTab: unitTab === 2 ? Math.max(0, MEETING_SLUGS.indexOf(sub)) : undefined,
    otherTab: unitTab === 3 ? Math.max(0, OTHER_SLUGS.indexOf(sub)) : undefined,
    formId: unitTab === 1 && INITIAL_OUTPUT_FORMS.some((f) => f.id === sub) ? sub : undefined,
    channel: unitTab === 1 ? (channel === "emr" ? "emr" : "pdf") : undefined,
  };
}

function hashFor(unitTab, meetingTab, formId, channel, otherTab) {
  if (unitTab === 3) return `#/other-settings/${OTHER_SLUGS[otherTab]}`;
  if (unitTab === 1) return `#/forms/${formId}${channel === "emr" ? "/emr" : ""}`;
  if (unitTab === 2) return `#/meeting/${MEETING_SLUGS[meetingTab]}`;
  return `#/${UNIT_SLUGS[unitTab]}`;
}

/* ------------------------------------------------------- flow scenarios */

// A source form version change as a pure state update: affected items enter review,
// the new version waits as "pending" until they're all reviewed.
function applyFormChange(b, source, target) {
  const diff = FORM_DIFFS[target];
  const from = b.sourceForms[source].active;
  let affected = 0;
  const outputForms = b.outputForms.map((f) => {
    if (!impactOf(f.sections, diff).length) return f;
    affected++;
    const sections = applyDiff(f.sections, diff);
    const emr = applyDiff(f.emr.sections, diff);
    return {
      ...f,
      preReview: f.reviews.length ? f.preReview : { pdf: f.sections, emr: f.emr.sections },
      reviews: [...f.reviews, { source, from, to: target }],
      sections,
      baseline: sections,
      emr: { sections: emr, baseline: emr },
    };
  });
  let { prepop, agenda, pastMdt, sourceForms } = b;
  if (prepopImpact(prepop.mappings, diff, source).length) {
    affected++;
    prepop = { ...prepop, reviews: [...prepop.reviews, { source, from, to: target }] };
  }
  if (source === "request" && agendaImpact(agenda.columns, diff).length) {
    affected++;
    agenda = { ...agenda, review: { source, from, to: target } };
  }
  if (source === "report" && pastMdtImpact(pastMdt.fields, diff).length) {
    affected++;
    pastMdt = { ...pastMdt, review: { source, from, to: target } };
  }
  if (affected) sourceForms = { ...sourceForms, [source]: { ...sourceForms[source], pending: target } };
  return { outputForms, prepop, agenda, pastMdt, sourceForms, affected };
}

// Positive flow: everything up to date. Negative flow: new request and report form
// versions are waiting, and fields used by output documents, agenda columns and
// Past MDTs fields (e.g. Clinical study) no longer exist in them.
function initialState(flow) {
  let b = {
    outputForms: INITIAL_OUTPUT_FORMS,
    sourceForms: {
      request: { active: INITIAL_BUILT_ON.request, pending: null },
      report: { active: INITIAL_BUILT_ON.report, pending: null },
    },
    // Positive flow starts empty (the admin sets up the first mappings from the empty state).
    // Negative flow has mappings in place, two of which use fields the new form versions remove.
    prepop: {
      mappings:
        flow === "negative"
          ? [
              { from: "req.proposed_conclusion", to: "rep.conclusion" },
              { from: "req.proposed_policy", to: "rep.policy" }, // request v2 removes Proposed policy
              { from: "req.proposed_study", to: "rep.clinical_study" }, // report v2 removes Clinical study
              { from: "req.diagnosis", to: "rep.diagnosis" },
              { from: "req.diagnosis_date", to: "rep.diagnosis_date" },
            ]
          : [],
      builtOn: { ...INITIAL_BUILT_ON },
      reviews: [],
    },
    agenda: {
      // Referral source is no longer on the request form: only the negative flow keeps it.
      columns:
        flow === "negative"
          ? ["case.organ_type", "case.referral_source", "case.appointment_type", "case.prepared_by", "case.surgery_date"]
          : ["case.organ_type", "case.appointment_type", "case.prepared_by", "case.surgery_date"],
      builtOn: INITIAL_BUILT_ON.request,
      review: null,
    },
    // Default for every care unit (requirement 3): Conclusion and Policy.
    pastMdt: {
      fields: flow === "negative" ? ["rep.conclusion", "rep.policy", "rep.clinical_study"] : ["rep.conclusion", "rep.policy"],
      builtOn: INITIAL_BUILT_ON.report,
      review: null,
    },
  };
  // No forms: a new care unit where the request and report forms are not chosen yet,
  // so nothing that takes fields from them can be configured.
  if (flow === "noforms") {
    b = {
      ...b,
      sourceForms: { request: { active: null, pending: null }, report: { active: null, pending: null } },
      agenda: { ...b.agenda, columns: [] },
      pastMdt: { ...b.pastMdt, fields: [] },
    };
  }
  if (flow === "negative") {
    b = applyFormChange(b, "request", "CRC request form v2");
    b = applyFormChange(b, "report", "CRC report form v2");
  }
  return b;
}

const FLOWS = [
  ["positive", "Positive flow"],
  ["negative", "Negative flow"],
  ["noforms", "No forms"],
];
const flowFromUrl = () => {
  const f = new URLSearchParams(window.location.search).get("flow");
  return f === "negative" || f === "noforms" ? f : "positive";
};

// Floating switch between the two scenarios. Switching starts the prototype over in that scenario.
function FlowSwitch({ flow, setFlow }) {
  return (
    <div
      role="radiogroup"
      aria-label="Scenario"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1 p-1 rounded-full shadow-lg bg-[var(--default-background)]"
      style={{ border: `1px solid ${T.border}` }}
    >
      {FLOWS.map(([k, label]) => {
        const on = flow === k;
        const dot = k === "positive" ? "#62A752" : k === "negative" ? "#FFB853" : "#9AA5AB";
        return (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => setFlow(k)}
            className="relative h-9 px-4 rounded-full text-[14px] flex items-center gap-2 transition-colors"
            style={{ color: on ? "#fff" : T.bodyText, fontWeight: on ? 600 : 400 }}
          >
            {on && <motion.span layoutId="flow-pill" className="absolute inset-0 rounded-full" style={{ background: "var(--inverse-background)" }} transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
            <span className="relative w-2 h-2 rounded-full" style={{ background: dot }} />
            <span className="relative">{label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default function OutputFormPrototypeRoot() {
  const [flow, setFlowState] = useState(flowFromUrl);
  const setFlow = (f) => {
    if (f === flow) return;
    const url = new URL(window.location.href);
    if (f !== "positive") url.searchParams.set("flow", f);
    else url.searchParams.delete("flow");
    window.history.replaceState(null, "", url);
    setFlowState(f);
  };
  return (
    <>
      <OutputFormPrototype key={flow} flow={flow} />
      <FlowSwitch flow={flow} setFlow={setFlow} />
    </>
  );
}

function OutputFormPrototype({ flow }) {
  const initialRoute = useMemo(() => routeFromHash(), []);
  const initial = useMemo(() => initialState(flow), [flow]);
  const [unitTab, setUnitTab] = useState(initialRoute?.unitTab ?? 1); // 0 = Basic information, 1 = Output forms, 2 = Meeting
  const [outputForms, setOutputForms] = useState(initial.outputForms);
  const [activeId, setActiveId] = useState(initialRoute?.formId ?? INITIAL_OUTPUT_FORMS[0].id);
  const [sourceForms, setSourceForms] = useState(initial.sourceForms);
  const [toast, setToast] = useState(
    flow === "negative" ? "Negative flow: new request and report form versions removed fields in use. Review the items marked amber." : null
  );
  const [meetingTab, setMeetingTab] = useState(initialRoute?.meetingTab ?? 0);
  const [otherTab, setOtherTab] = useState(initialRoute?.otherTab ?? 0);
  const [channel, setChannel] = useState(initialRoute?.channel ?? "pdf");
  // Report pre-population maps request fields to report fields, so both forms' reviews can touch it.
  const [prepop, setPrepop] = useState(initial.prepop);
  const [notifications, setNotifications] = useState(NOTIFICATION_DEFAULTS);
  // Account settings (profile menu › Settings): null = closed, otherwise the open tab.
  const [account, setAccount] = useState(initialRoute?.account ?? null);
  // Navigation item without a prototype: its slug, or null.
  const [page, setPage] = useState(initialRoute?.page ?? null);
  const openPage = (slug) => { setAccount(null); setPage(slug); };
  const inUnit = account === null && page === null;
  const [profile, setProfile] = useState(INITIAL_PROFILE);
  const [language, setLanguage] = useState("English (United Kingdom)");
  const [ownNotifications, setOwnNotifications] = useState({});

  // Keep the address bar in step with the open tab (a history entry per change, so Back works)…
  useEffect(() => {
    const h = page !== null ? `#/page/${page}` : account !== null ? `#/account-settings/${ACCOUNT_SLUGS[account]}` : hashFor(unitTab, meetingTab, activeId, channel, otherTab);
    if (window.location.hash !== h) {
      if (window.location.hash) window.history.pushState(null, "", h);
      else window.history.replaceState(null, "", h);
    }
  }, [page, account, unitTab, meetingTab, activeId, channel, otherTab]);

  // …and follow the address bar when it changes (Back/Forward, a pasted link).
  useEffect(() => {
    const onNav = () => {
      const r = routeFromHash();
      if (!r) return;
      setAccount(r.account);
      setPage(r.page);
      if (r.account !== null || r.page !== null) return;
      setUnitTab(r.unitTab);
      if (r.meetingTab !== undefined) setMeetingTab(r.meetingTab);
      if (r.otherTab !== undefined) setOtherTab(r.otherTab);
      if (r.formId) setActiveId(r.formId);
      if (r.channel) setChannel(r.channel);
    };
    window.addEventListener("popstate", onNav);
    window.addEventListener("hashchange", onNav);
    return () => {
      window.removeEventListener("popstate", onNav);
      window.removeEventListener("hashchange", onNav);
    };
  }, []);
  // Agenda columns read request-form fields, so they take part in request form reviews.
  const [agenda, setAgenda] = useState(initial.agenda);

  // Past MDTs fields read report-form fields, so they take part in report form reviews.
  const [pastMdt, setPastMdt] = useState(initial.pastMdt);

  // A pending source version goes live once nothing that depends on it is still in review.
  const stillInReview = (source, forms, agendaState, prepopState = prepop, pastState = pastMdt) =>
    forms.some((f) => f.reviews.some((r) => r.source === source)) ||
    agendaState.review?.source === source ||
    prepopState.reviews.some((r) => r.source === source) ||
    pastState.review?.source === source;

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  const activeForm = outputForms.find((f) => f.id === activeId);

  const setSections = (upd) =>
    setOutputForms((fs) =>
      fs.map((f) => {
        if (f.id !== activeId) return f;
        if (channel === "emr") return { ...f, emr: { ...f.emr, sections: typeof upd === "function" ? upd(f.emr.sections) : upd } };
        return { ...f, sections: typeof upd === "function" ? upd(f.sections) : upd };
      })
    );

  // Forms the output documents take their fields from; missing ones block the Forms tab.
  const formsMissing = ["request", "report"].filter((f) => !sourceForms[f].active);

  const activate = (source, version) => {
    setSourceForms((sf) => ({ ...sf, [source]: { active: version, pending: null } }));
    setToast(`${version} is now active for new cases.`);
  };

  // Changing a source form: affected output forms enter review, the new version waits.
  const startChange = (source, target) => {
    const r = applyFormChange({ outputForms, prepop, agenda, pastMdt, sourceForms }, source, target);
    setOutputForms(r.outputForms);
    setPrepop(r.prepop);
    setAgenda(r.agenda);
    setPastMdt(r.pastMdt);
    if (r.affected) setSourceForms(r.sourceForms);
    else activate(source, target);
  };

  const cancelChange = (source) => {
    setOutputForms((fs) =>
      fs.map((f) => {
        if (!f.reviews.some((r) => r.source === source)) return f;
        const rest = f.reviews.filter((r) => r.source !== source);
        const sections = rest.reduce((acc, r) => applyDiff(acc, FORM_DIFFS[r.to]), f.preReview.pdf);
        const emr = rest.reduce((acc, r) => applyDiff(acc, FORM_DIFFS[r.to]), f.preReview.emr);
        return { ...f, reviews: rest, sections, baseline: sections, emr: { sections: emr, baseline: emr }, preReview: rest.length ? f.preReview : null };
      })
    );
    if (agenda.review?.source === source) setAgenda((a) => ({ ...a, review: null }));
    if (pastMdt.review?.source === source) setPastMdt((p) => ({ ...p, review: null }));
    setPrepop((p) => ({ ...p, reviews: p.reviews.filter((r) => r.source !== source) }));
    setSourceForms((sf) => ({ ...sf, [source]: { ...sf[source], pending: null } }));
    setToast("Form change cancelled. Everything is back as it was.");
  };

  const publish = () => {
    const done = activeForm.reviews;
    const next = outputForms.map((f) => {
      if (f.id !== activeId) return f;
      const sections = publishSections(f.sections);
      const emr = publishSections(f.emr.sections);
      const builtOn = { ...f.builtOn };
      done.forEach((r) => (builtOn[r.source] = r.to));
      return { ...f, sections, baseline: sections, emr: { sections: emr, baseline: emr }, version: bumpVersion(f.version), builtOn, reviews: [], preReview: null };
    });
    setOutputForms(next);
    let activated = false;
    for (const r of done) {
      if (!stillInReview(r.source, next, agenda)) {
        activate(r.source, r.to);
        activated = true;
      }
    }
    if (!activated) {
      const left = next.filter((f) => f.reviews.length).length + (agenda.review ? 1 : 0) + (prepop.reviews.length ? 1 : 0) + (pastMdt.review ? 1 : 0);
      setToast(`${activeForm.name} v${bumpVersion(activeForm.version)} published. ${left} item${left > 1 ? "s" : ""} still to review.`);
    }
  };

  const goReview = (source) => {
    const first = outputForms.find((f) => f.reviews.some((r) => r.source === source));
    if (first) {
      setActiveId(first.id);
      setUnitTab(1);
    } else if (agenda.review?.source === source) {
      setOtherTab(0);
      setUnitTab(3);
    } else if (prepop.reviews.some((r) => r.source === source)) {
      setOtherTab(2);
      setUnitTab(3);
    } else if (pastMdt.review?.source === source) {
      setOtherTab(1);
      setUnitTab(3);
    }
    window.scrollTo({ top: 0 });
  };

  const confirmPrepopReview = () => {
    const done = prepop.reviews;
    const broken = (m) =>
      done.some((r) => FORM_DIFFS[r.to].removed.includes(r.source === "request" ? m.from : m.to));
    const builtOn = { ...prepop.builtOn };
    done.forEach((r) => (builtOn[r.source] = r.to));
    const next = { mappings: prepop.mappings.filter((m) => !broken(m)), builtOn, reviews: [] };
    setPrepop(next);
    let activated = false;
    for (const r of done) {
      if (!stillInReview(r.source, outputForms, agenda, next)) {
        activate(r.source, r.to);
        activated = true;
      }
    }
    if (!activated) setToast("Pre-population confirmed. Other affected items are still to review.");
  };

  // `columns`/`fields` are passed when the admin removed the flagged items by hand in edit mode.
  const confirmAgendaReview = (columns = agenda.columns) => {
    const r = agenda.review;
    const removed = FORM_DIFFS[r.to].removed;
    const nextAgenda = { columns: columns.filter((k) => !removed.includes(k)), builtOn: r.to, review: null };
    setAgenda(nextAgenda);
    if (!stillInReview(r.source, outputForms, nextAgenda)) activate(r.source, r.to);
    else setToast("Agenda columns confirmed. Other affected items are still to review.");
  };

  const confirmPastMdtReview = (fields = pastMdt.fields) => {
    const r = pastMdt.review;
    const removed = FORM_DIFFS[r.to].removed;
    const next = { fields: fields.filter((k) => !removed.includes(k)), builtOn: r.to, review: null };
    setPastMdt(next);
    if (!stillInReview(r.source, outputForms, agenda, prepop, next)) activate(r.source, r.to);
    else setToast("Past MDTs fields confirmed. Other affected items are still to review.");
  };

  return (
    <div className="min-h-screen flex" style={{ fontFamily: T.fontFamily, color: T.bodyText, background: T.light }}>
      <SideNav current={account !== null ? undefined : page} onOpen={openPage} />
      <div className="flex-1 min-w-0">
        <TopHeader title={account !== null ? "Account settings" : NAV_PAGES.find((p) => p.slug === page).label} name={fullName(profile)} onOpenSettings={() => { setPage(null); setAccount(0); }} />
        {page !== null && <NoPrototype page={NAV_PAGES.find((p) => p.slug === page)} onOpenUnit={() => openPage(null)} />}
        {account !== null && (
          <AccountSettings
            tab={account}
            setTab={setAccount}
            profile={profile}
            setProfile={setProfile}
            language={language}
            setLanguage={setLanguage}
            unitNotifications={notifications}
            ownNotifications={ownNotifications}
            setOwnNotifications={setOwnNotifications}
            notify={setToast}
          />
        )}
        {/* The care unit stays mounted behind Account settings, so nothing is lost on the way back. */}
        <div className={inUnit ? "" : "hidden"}>
        <UnitHeader
          activeTab={unitTab}
          onChange={setUnitTab}
          flags={[false, outputForms.some((f) => f.reviews.length), false, !!agenda.review || agenda.columns.some((k) => fieldByKey(k)?.retired) || !!pastMdt.review || prepop.reviews.length > 0]}
        />

        {/* Both pages stay mounted so their state survives tab switches. */}
        <div className={unitTab === 0 ? "" : "hidden"}>
          <BasicInformation
            sourceForms={sourceForms}
            outputForms={outputForms}
            agenda={agenda}
            prepop={prepop}
            pastMdt={pastMdt}
            onStartChange={startChange}
            onDefine={activate}
            onCancelChange={cancelChange}
            onGoReview={goReview}
          />
        </div>
        <div className={unitTab === 1 ? "" : "hidden"}>
          <FormsPage>
            {formsMissing.length > 0 ? (
              <FormMissing missing={formsMissing} onGoBasic={() => setUnitTab(0)} />
            ) : (
            <OutputFormEditor
              key={`${activeId}-${channel}`}
              form={activeForm}
              forms={outputForms}
              onSelectForm={setActiveId}
              channel={channel}
              setChannel={setChannel}
              setSections={setSections}
              onPublish={publish}
            />
            )}
          </FormsPage>
        </div>
        <div className={unitTab === 2 ? "" : "hidden"}>
          <MeetingSettings tab={meetingTab} setTab={setMeetingTab} />
        </div>
        <div className={unitTab === 3 ? "" : "hidden"}>
          <OtherSettings
            tab={otherTab}
            setTab={setOtherTab}
            agenda={agenda}
            setAgenda={setAgenda}
            requestForm={sourceForms.request.active}
            reportForm={sourceForms.report.active}
            onGoBasic={() => setUnitTab(0)}
            onConfirmAgendaReview={confirmAgendaReview}
            pastMdt={pastMdt}
            setPastMdt={setPastMdt}
            onConfirmPastMdtReview={confirmPastMdtReview}
            prepop={prepop}
            setPrepop={setPrepop}
            onConfirmPrepopReview={confirmPrepopReview}
            notifications={notifications}
            setNotifications={setNotifications}
          />
        </div>
        </div>
      </div>

      {/* Page documentation; only pages with an entry in pageDocs.js get the button. */}
      <HelpDrawer
        page={
          !inUnit
            ? null
            : unitTab === 3
            ? ["other-settings/agenda-columns", "other-settings/past-mdts-fields", "other-settings/pre-population", null][otherTab]
            : unitTab === 0
                ? "basic-information"
                : null
        }
      />

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            style={{ background: "var(--inverse-background)", x: "-50%" }}
            className="fixed bottom-20 left-1/2 z-50 flex items-center gap-2 px-4 py-3 rounded shadow-lg text-[15px] text-white"
          >
            {toast.startsWith("Negative flow") ? <AlertTriangle size={18} color="#FFB853" /> : <CheckCircle2 size={18} color="#62A752" />} {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
