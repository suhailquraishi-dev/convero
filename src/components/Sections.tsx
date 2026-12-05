import { Download, Lock, SlidersHorizontal, Upload, WifiOff, Eye } from "lucide-react";

/** Section heading used across content pages. */
export function SectionHeading({ id, title, description, action }: { id: string; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <div className="max-w-2xl">
        <h2 id={id} className="text-h2-sm text-fg md:text-h2">
          {title}
        </h2>
        {description && <p className="mt-2 text-body text-fg-2">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function HowItWorks() {
  const steps = [
    { icon: Upload, title: "Add files", text: "Drop, paste or choose files. Convero reads the real type from the file contents, not only the extension." },
    { icon: SlidersHorizontal, title: "Choose the output", text: "Pick a format for each file, or set one for the whole batch. Adjust options where a tool has them." },
    { icon: Download, title: "Download", text: "See the real size before and after. Download files one at a time or all together as a ZIP." },
  ];
  return (
    <section aria-labelledby="how-title">
      <SectionHeading id="how-title" title="How it works" />
      <ol className="grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="bg-surface p-6">
            <div className="flex items-center gap-3">
              <span className="tabular grid size-8 place-items-center rounded-full bg-ink text-sm font-semibold text-white">{i + 1}</span>
              <s.icon size={20} strokeWidth={1.75} className="text-fg-3" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-h3 text-fg">{s.title}</h3>
            <p className="mt-1 text-sm text-fg-2">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Privacy() {
  const points = [
    { icon: Lock, title: "No uploads", text: "Every available tool runs inside your browser. Files are never sent to a server." },
    { icon: Eye, title: "No account, no tracking of files", text: "There is nothing to sign up for, and Convero never sees file names or contents." },
    { icon: WifiOff, title: "Keeps working offline", text: "Once a tool page has loaded, it converts without a connection. On the homepage, a tool is ready once your file is added." },
  ];
  return (
    <section aria-labelledby="privacy-title" className="dark-surface rounded-xl bg-ink px-6 py-10 text-on-dark sm:px-10 md:py-12">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div>
          <h2 id="privacy-title" className="text-h2-sm md:text-h2">
            Your files stay on your device
          </h2>
          <p className="mt-3 max-w-md text-body text-on-dark-2">
            Conversion happens in your browser using your own device. Close the tab and nothing is left behind.
          </p>
        </div>
        <ul className="grid gap-6 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
          {points.map((p) => (
            <li key={p.title}>
              <p.icon size={20} strokeWidth={1.75} aria-hidden="true" />
              <h3 className="mt-3 text-body font-semibold text-on-dark">{p.title}</h3>
              <p className="mt-1 text-sm text-on-dark-2">{p.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export const HOME_FAQ = [
  { q: "Are my files uploaded anywhere?", a: "No. Every available tool runs inside your browser using your device's own processing. Files never leave your computer or phone." },
  { q: "Do I need an account?", a: "No. Add files, convert and download. There is nothing to sign up for." },
  { q: "Is there a file size limit?", a: "Each tool shows its limit, for example 80 MB for images and 300 MB for PDFs. The real limit is your device's memory, so very large files work best on a computer." },
  { q: "Why is my converted file larger than the original?", a: "That happens when converting to a format with less compression, such as JPG to PNG. PNG is lossless, so it stores every pixel in full, but it cannot restore detail the JPG already lost. Convero always shows the real sizes before and after so you can choose another format." },
  { q: "Can I convert many files at once?", a: "Yes. Add up to 100 files, choose an output for each or set one for all, and download everything as a single ZIP." },
  { q: "Which browsers are supported?", a: "Recent versions of Chrome, Edge, Firefox and Safari. Some formats, such as AVIF input, depend on what your browser can decode, and Convero tells you when a file can't be read." },
];

export function Faq({ items, title = "Questions" }: { items: { q: string; a: string }[]; title?: string }) {
  return (
    <section aria-labelledby="faq-title" className="grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-12">
      <h2 id="faq-title" className="text-h2-sm text-fg md:text-h2">
        {title}
      </h2>
      <div className="divide-y divide-line border-y border-line">
        {items.map((f) => (
          <details key={f.q} className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-body font-semibold text-fg [&::-webkit-details-marker]:hidden">
              {f.q}
              <span className="relative size-4 shrink-0 text-fg-3" aria-hidden="true">
                <span className="absolute left-0 top-1/2 h-0.5 w-4 -translate-y-1/2 rounded bg-current" />
                <span className="absolute left-1/2 top-0 h-4 w-0.5 -translate-x-1/2 rounded bg-current transition-transform duration-150 group-open:scale-y-0" />
              </span>
            </summary>
            <p className="max-w-[68ch] pb-5 text-body text-fg-2">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
