import { useState } from "react";
import { motion, AnimatePresence, Reorder } from "framer-motion";
import { Pencil, Plus, ChevronDown, FileText, History } from "lucide-react";
import { T } from "./tokens.js";
import Prepopulation from "./Prepopulation.jsx";
import Notifications from "./Notifications.jsx";
import { previewValue } from "./lorem.js";
import { AgendaColumns, AMBER, Chip, TypeChip, Btn, EditRow, FieldPicker, UnavailableNotice, EditIconButton, CardTabs, FormMissing } from "./MeetingSettings.jsx";
import { FORM_DIFFS, fieldByKey, versionOf, pastMdtFieldByKey, pastMdtFieldsFor } from "./formVersions.js";

// Care unit › Other settings: Agenda columns (moved from Meeting) and Past MDTs fields
// (requirement 3 – Past MDTs fields configuration, VS-16817 / VS-16818).

export const OTHER_TABS = ["Agenda columns", "Past MDTs fields", "Report form pre-population", "Notifications"];

/* ------------------------------------------------ past MDTs preview data */

// Previous MDT reports of a re-discussed patient, newest first. Values per report form field.
const PAST_REPORTS = [
  { title: "Final report name", date: "18/08/2026" },
  { title: "Final report name", date: "13/08/2026" },
  // Answered on an earlier report form version: keeps that version's fields.
  { title: "Final report name", date: "11/06/2026", legacy: ["rep.conclusion"] },
];


function HistoricalMdts({ fields, added }) {
  const [open, setOpen] = useState(0);
  return (
    <section className="bg-[var(--default-background)] rounded overflow-hidden" style={{ border: `1px solid ${T.cardBorder}`, boxShadow: "0 1px 3px rgba(0,37,50,.06)" }} aria-label="Past MDTs preview">
      {/* The clinician's patient panel: only the Historical MDTs tab is part of this preview. */}
      <CardTabs
        label="Patient panel tabs"
        active="history"
        onChange={() => {}}
        tabs={[["history", <>Historical MDTs <span className="font-normal">({PAST_REPORTS.length})</span></>], ["material", "Consultation material"], ["notes", "My notes"]]}
      />
      <ul className="px-6">
        {PAST_REPORTS.map((r, i) => {
          const shown = r.legacy ?? fields;
          // Nothing to show: a plain row with title and date, no chevron and nothing to expand.
          const expandable = shown.length > 0;
          const isOpen = expandable && open === i;
          const head = (
            <>
              <FileText size={22} color="var(--default-background)" fill={T.primary} strokeWidth={1.5} className="shrink-0 mt-px" />
              <span className="flex-1 min-w-0">
                <span className="block text-[16px] font-semibold leading-[1.3]">{r.title}</span>
                <span className="block text-[14px] italic mt-0.5" style={{ color: T.gray600 }}>{r.date}</span>
              </span>
            </>
          );
          return (
            <li key={i} style={{ borderBottom: i < PAST_REPORTS.length - 1 ? `1px solid ${T.border}` : "none" }}>
              {expandable ? (
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="w-full flex items-start gap-2.5 py-3.5 text-left"
                >
                  {head}
                  <motion.span initial={false} animate={{ rotate: isOpen ? 180 : 0 }} className="flex shrink-0 mt-1">
                    <ChevronDown size={20} color={T.primary} />
                  </motion.span>
                </button>
              ) : (
                <div className="w-full flex items-start gap-2.5 py-3.5">{head}</div>
              )}
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="overflow-hidden"
                  >
                    <div className="mb-4 px-4 py-4 rounded-sm flex flex-col gap-3.5" style={{ background: "var(--primary-10)" }}>
                      {shown.map((k) => {
                        const isAdded = !r.legacy && added.includes(k);
                        return (
                          <motion.div
                            key={k}
                            layout="position"
                            initial={isAdded ? { backgroundColor: "rgba(0,128,163,0.18)" } : false}
                            animate={{ backgroundColor: "rgba(0,128,163,0)" }}
                            transition={{ duration: 1.2 }}
                            className="rounded-sm -mx-1.5 px-1.5"
                            style={isAdded ? { boxShadow: `inset 2px 0 0 ${T.primary}` } : undefined}
                          >
                            <p className="text-[14px] font-semibold">{pastMdtFieldByKey(k)?.label}</p>
                            <p className="text-[15px] mt-0.5">{previewValue(pastMdtFieldByKey(k))}</p>
                          </motion.div>
                        );
                      })}
                      {r.legacy && (
                        <p className="text-[13px] italic pt-2" style={{ color: T.gray600, borderTop: "1px solid var(--divider)" }}>
                          Answered on an earlier report form version, so it keeps that version's fields.
                        </p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------ config card */

function PastMdtFields({ pastMdt, setPastMdt, onConfirmReview }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(pastMdt.fields);
  const [picker, setPicker] = useState(false);

  const review = pastMdt.review;
  const removedInReview = review ? pastMdt.fields.filter((k) => FORM_DIFFS[review.to].removed.includes(k)) : [];
  // While a review is pending the live form is still the old one; edit against it.
  const available = pastMdtFieldsFor(pastMdt.builtOn).filter((f) => !draft.includes(f.key));
  const added = editing ? draft.filter((k) => !pastMdt.fields.includes(k)) : [];
  // Unavailable fields are left out straight away; the notice names them until it's acknowledged.
  const visible = pastMdt.fields.filter((k) => !removedInReview.includes(k));
  const previewFields = editing ? draft : visible;

  const startEdit = (withPicker = false) => {
    setDraft(visible);
    setEditing(true);
    setPicker(withPicker);
  };
  const save = () => {
    // Unavailable fields stay stored (hidden) until the notice is acknowledged.
    setPastMdt((p) => ({ ...p, fields: [...draft, ...removedInReview] }));
    setEditing(false);
    setPicker(false);
  };

  const status = editing ? (
    null
  ) : removedInReview.length ? (
    <Chip bg={AMBER.chipBg} fg={AMBER.chipFg}>Change</Chip>
  ) : visible.length ? null : (
    <Chip bg="var(--subtle-background)" fg="var(--default-text)">Not set up</Chip>
  );

  const kept = visible.length;

  return (
    <div className="flex flex-col lg:flex-row gap-6 items-start">
      <section
        className="bg-[var(--default-background)] rounded w-full lg:w-[440px] shrink-0"
        style={{ border: editing ? `2px solid ${T.primary}` : `1px solid ${T.cardBorder}`, margin: editing ? 0 : 1 }}
        aria-labelledby="past-h"
      >
        <div className="flex items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-2.5 flex-wrap">
              <h3 id="past-h" className="text-[16px] font-bold uppercase tracking-[1px] leading-[1.2]">Past MDTs fields</h3>
            {status}
          </div>
            {!editing && pastMdt.fields.length > 0 && (
              <EditIconButton label="Edit Past MDTs fields" onClick={() => startEdit(false)} />
            )}
        </div>

        <div className="px-6 pb-6 pt-2">
          <p className="text-[13px]" style={{ color: T.muted }}>
            Fields from {pastMdt.builtOn}{editing && " · drag to reorder"}
          </p>
          {!editing && removedInReview.length > 0 && (
            <UnavailableNotice form="report" labels={removedInReview.map((k) => pastMdtFieldByKey(k).label)} onAcknowledge={() => onConfirmReview(visible)} />
          )}

          {!editing && visible.length === 0 ? (
            <div className="mt-5 px-6 py-10 rounded flex flex-col items-center text-center" style={{ border: `1px dashed ${T.gray400}`, background: "var(--page-background)" }}>
              <span className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: "var(--primary-10)" }}>
                <History size={22} color={T.primary} />
              </span>
              <p className="mt-3 text-[16px] font-semibold">No fields configured</p>
              <p className="mt-1 mb-4 text-[14px] leading-[1.5] max-w-[340px]" style={{ color: T.muted }}>
                When a patient is re-discussed, previous MDT reports show only their title and date. Choose report form fields to show with them.
              </p>
              <Btn onClick={() => startEdit(true)}><Pencil size={15} /> Configure fields</Btn>
            </div>
          ) : (
            <>
              {!editing && (
                <p className="mt-3.5 text-[14px] leading-[1.5]">
                  Shown when a patient is re-discussed: each previous MDT report lists these fields, stacked in this order.
                </p>
              )}
              <p className="mt-3 text-[13px]" style={{ color: "var(--default-text)" }}>
                {editing ? `${draft.length} field${draft.length === 1 ? "" : "s"} selected` : `${kept} field${kept === 1 ? "" : "s"} in use`}
              </p>

              {editing ? (
                <Reorder.Group axis="y" values={draft} onReorder={setDraft} className="mt-2.5 flex flex-col gap-1.5">
                  {draft.map((k, i) => (
                    <EditRow
                      key={k}
                      k={k}
                      n={i + 1}
                      field={pastMdtFieldByKey(k)}
                      isNew={added.includes(k)}
                      onRemove={(x) => setDraft((d) => d.filter((y) => y !== x))}
                    />
                  ))}
                </Reorder.Group>
              ) : (
                <ol className="mt-2.5 flex flex-col gap-1.5">
                  {visible.map((k, i) => {
                    const f = pastMdtFieldByKey(k);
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
                    onClick={() => setPicker((p) => !p)}
                    className="mt-3 w-full min-h-10 inline-flex items-center justify-center gap-1.5 rounded font-semibold text-[15px]"
                    style={{ border: `1px dashed ${T.primary}`, color: T.primary }}
                  >
                    <Plus size={16} /> Add field
                  </button>
                  <AnimatePresence>
                    {picker && (
                      <FieldPicker
                        label="Report form fields"
                        available={available}
                        full={false}
                        onClose={() => setPicker(false)}
                        onAdd={(k) => setDraft((d) => [...d, k])}
                      />
                    )}
                  </AnimatePresence>
                  </div>
                  <p className="mt-3 text-[13px]" style={{ color: T.muted }}>
                    No limit on the number of fields; every data type can be shown.
                  </p>
                </>
              )}
            </>
          )}
        </div>

        {editing && (
          <div className="flex justify-end gap-2.5 px-6 py-4 rounded-b" style={{ borderTop: `1px solid ${T.border}`, background: "var(--page-background)" }}>
            <Btn variant="secondary" onClick={() => { setEditing(false); setPicker(false); }}>Cancel</Btn>
            <Btn onClick={save}>Save fields</Btn>
          </div>
        )}
      </section>

      <div className="flex-1 min-w-0 w-full max-w-[720px]">
        <HistoricalMdts fields={previewFields} added={added} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ page */

export default function OtherSettings({ tab, setTab, agenda, setAgenda, requestForm, reportForm, onGoBasic, onConfirmAgendaReview, pastMdt, setPastMdt, onConfirmPastMdtReview, prepop, setPrepop, onConfirmPrepopReview, notifications, setNotifications }) {
  // A dot only while something critical is on screen: a pending review or a column whose field is gone.
  // Which forms each tab takes its fields from; without them the tab shows an empty state.
  const needs = [["request"], ["report"], ["request", "report"], []];
  const missing = needs[tab].filter((f) => !(f === "request" ? requestForm : reportForm));
  const flags = [!!agenda.review || agenda.columns.some((k) => fieldByKey(k)?.retired), !!pastMdt.review, prepop.reviews.length > 0, false];
  return (
    <main className="px-8 pt-6 pb-10">
      <h2 className="text-[22px] font-semibold leading-[1.2]">Other settings</h2>
      <div className="mt-6 flex gap-6" style={{ borderBottom: `1px solid ${T.border}` }}>
        {OTHER_TABS.map((t, i) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(i)}
            className="pb-2 text-[15px] -mb-px flex items-center gap-1.5"
            style={{ fontWeight: tab === i ? 600 : 400, borderBottom: tab === i ? `2px solid ${T.primary}` : "2px solid transparent" }}
          >
            {t}
            {flags[i] && <span className="w-2 h-2 rounded-full" style={{ background: AMBER.border }} aria-label="Needs review" />}
          </button>
        ))}
      </div>
      <div className="mt-6">
        {missing.length > 0 ? (
          <FormMissing title={OTHER_TABS[tab]} missing={missing} onGoBasic={onGoBasic} />
        ) : tab === 0 ? (
          <AgendaColumns agenda={agenda} setAgenda={setAgenda} requestForm={requestForm} onConfirmReview={onConfirmAgendaReview} />
        ) : tab === 1 ? (
          <PastMdtFields pastMdt={pastMdt} setPastMdt={setPastMdt} onConfirmReview={onConfirmPastMdtReview} />
        ) : tab === 2 ? (
          <Prepopulation prepop={prepop} setPrepop={setPrepop} onConfirmReview={onConfirmPrepopReview} />
        ) : (
          <Notifications saved={notifications} setSaved={setNotifications} />
        )}
      </div>
    </main>
  );
}
