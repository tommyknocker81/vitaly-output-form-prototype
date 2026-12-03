# Vitaly output form prototype

Interactive prototype of the PDF output form configurator (Figma: OpenLine-Vitaly, node 14002:280778).

- Left: form data sections. Each field can be shown or hidden; drag the dot handles to reorder fields and sections.
- Right: live PDF preview reflecting visibility and order. Hover a field to highlight it in the preview.

```
npm install
npm run dev   # http://localhost:5182
```

Live: https://tommyknocker81.github.io/vitaly-output-form-prototype/

## Direct links

Each tab has its own link (the address bar follows as you click; Back/Forward work):

| Page | Link |
| --- | --- |
| Basic information | https://tommyknocker81.github.io/vitaly-output-form-prototype/#/basic-information |
| Forms › Output documents › MDT final report (PDF) | https://tommyknocker81.github.io/vitaly-output-form-prototype/#/forms/mdt-report |
| Forms › Output documents › MDT final report (EMR) | https://tommyknocker81.github.io/vitaly-output-form-prototype/#/forms/mdt-report/emr |
| Forms › Output documents › GP summary letter | https://tommyknocker81.github.io/vitaly-output-form-prototype/#/forms/gp-letter |
| Forms › Output documents › Attendance record | https://tommyknocker81.github.io/vitaly-output-form-prototype/#/forms/attendance |
| Other settings › Report form pre-population | https://tommyknocker81.github.io/vitaly-output-form-prototype/#/other-settings/pre-population |
| Meeting › Meeting dates | https://tommyknocker81.github.io/vitaly-output-form-prototype/#/meeting/meeting-dates |
| Meeting › Video conferencing | https://tommyknocker81.github.io/vitaly-output-form-prototype/#/meeting/video-conferencing |
| Other settings › Agenda columns | https://tommyknocker81.github.io/vitaly-output-form-prototype/#/other-settings/agenda-columns |
| Other settings › Past MDTs fields | https://tommyknocker81.github.io/vitaly-output-form-prototype/#/other-settings/past-mdts-fields |

## Positive and negative flow

A floating switch at the bottom of the page toggles between two scenarios (default: Positive).

- **Positive flow** – everything is up to date.
- **Negative flow** (`?flow=negative`) – new request and report form versions are waiting. Fields they removed are still in use, so output documents, agenda columns and Past MDTs fields (e.g. Clinical study) need review.

Switching starts the prototype over in that scenario and keeps the open page.
