import { Lock, MonitorSmartphone, Upload, Zap, SlidersHorizontal, Download } from "lucide-react";

export function HowItWorks() {
  const steps = [
    { icon: Upload, title: "Add your files", text: "Drop, paste or browse. Convero reads the real file type from its contents, not just the extension." },
    { icon: SlidersHorizontal, title: "Pick an output", text: "Each file gets its own target and options. Set one action for every file in a single click." },
    { icon: Download, title: "Download the result", text: "See the actual before and after size, download files one by one, or grab everything as a ZIP." },
  ];
  const points = [
    { icon: Lock, title: "Files stay on your device", text: "Every tool marked ready runs inside your browser. Nothing is uploaded." },
    { icon: Zap, title: "No queue, no wait", text: "Conversion starts the moment you press the button, using your own device." },
    { icon: MonitorSmartphone, title: "Works on any screen", text: "Desktop, tablet or phone. Paste screenshots straight from the clipboard." },
  ];
  return (
    <section aria-labelledby="how-title" className="dark-surface rounded-panel bg-ink-2 p-6 text-on-dark sm:p-10 md:p-12">
      <div className="grid gap-12 lg:grid-cols-[1fr_1fr]">
        <div>
          <h2 id="how-title" className="text-[28px] font-medium leading-[1.2] tracking-[-0.02em] md:text-[32px]">
            Three steps, one workspace.
          </h2>
          <p className="mt-3 max-w-md text-[15px] leading-6 text-on-dark-2">You stay on the same screen from choosing files to downloading results.</p>
          <ol className="mt-8 space-y-0">
            {steps.map((s, i) => (
              <li key={s.title} className="relative flex gap-4 pb-8 last:pb-0">
                {i < steps.length - 1 && <span className="absolute left-[19px] top-11 h-[calc(100%-44px)] w-px bg-line-dark" aria-hidden="true" />}
                <span className="grid size-10 shrink-0 place-items-center rounded-[12px] border border-line-dark bg-white/5">
                  <s.icon size={18} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[13px] text-on-dark-2">Step {i + 1}</p>
                  <h3 className="text-[18px] font-medium leading-7">{s.title}</h3>
                  <p className="mt-1 max-w-sm text-[14px] leading-[22px] text-on-dark-2">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="grid content-start gap-px overflow-hidden rounded-card border border-line-dark bg-line-dark sm:grid-cols-1">
          {points.map((p) => (
            <div key={p.title} className="bg-ink-2 p-6">
              <span className="grid size-10 place-items-center rounded-[12px] border border-line-dark bg-white/5">
                <p.icon size={18} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-[17px] font-medium">{p.title}</h3>
              <p className="mt-1 text-[14px] leading-[22px] text-on-dark-2">{p.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export const HOME_FAQ = [
  { q: "Are my files uploaded anywhere?", a: "No. Every tool that is marked as ready runs inside your browser using your device's own processing. The files never leave your computer or phone. Tools marked Soon are not available yet." },
  { q: "Do I need an account?", a: "No. Add files, convert and download. There is nothing to sign up for." },
  { q: "Is there a file size limit?", a: "Each tool shows its limit, for example 80 MB for images and 300 MB for PDFs. The real limit is your device's memory, so very large files work best on a computer." },
  { q: "Why is my converted file larger than the original?", a: "That happens when converting to a format with less compression, such as JPG to PNG, which is lossless. Convero always shows the real before and after sizes so you can choose another format." },
  { q: "Can I convert many files at once?", a: "Yes. Add up to 100 files, choose an output for each or set one action for all, and download everything as a single ZIP." },
  { q: "Which browsers are supported?", a: "Recent versions of Chrome, Edge, Firefox and Safari. Some formats, such as AVIF input, depend on what your browser can decode, and Convero tells you when a file can't be read." },
];

export function Faq({ items, title = "Questions" }: { items: { q: string; a: string }[]; title?: string }) {
  return (
    <section aria-labelledby="faq-title" className="grid gap-8 lg:grid-cols-[320px_1fr]">
      <h2 id="faq-title" className="text-[28px] font-medium leading-[1.2] tracking-[-0.02em]">
        {title}
      </h2>
      <div className="divide-y divide-line rounded-panel border border-line bg-surface px-5 shadow-card sm:px-6">
        {items.map((f) => (
          <details key={f.q} className="group py-1">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-medium [&::-webkit-details-marker]:hidden">
              {f.q}
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-sunken text-fg-2 transition-transform duration-200 group-open:rotate-45" aria-hidden="true">
                +
              </span>
            </summary>
            <p className="max-w-[68ch] pb-5 text-[15px] leading-6 text-fg-2">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
