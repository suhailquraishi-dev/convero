/**
 * Guides and research: short, factual articles that link to the working tools they describe.
 * Every number in a "research" guide comes from docs/growth/research/image-benchmark-2026-12-06.json,
 * measured with scripts/benchmarks/image-benchmark.js. Links use [text](/path) and must point at real pages
 * (tests/unit/seo.spec.ts checks this). Dates change only when the content really changes.
 */

export interface GuideTable {
  caption: string;
  head: string[];
  rows: (string | number)[][];
}

export interface GuideSection {
  heading: string;
  /** Paragraphs. Inline links: [text](/path). */
  body?: string[];
  list?: string[];
  table?: GuideTable;
}

export interface Guide {
  slug: string;
  kind: "guide" | "research";
  title: string;
  /** Meta description and intro line. */
  description: string;
  /** The direct answer, shown first. */
  answer: string;
  published: string;
  updated: string;
  sections: GuideSection[];
  /** Tools this guide is about, linked at the end. */
  tools: string[];
}

const TEST_SETUP =
  "Measured on 6 December 2026 in a Chromium 156 browser on a 10-core Mac, using the browser's own canvas encoder, which is what Convero's image tools use. The three test images are generated from a fixed seed by scripts/benchmarks/image-benchmark.js in Convero's public repository, so anyone can run the same test. They are synthetic: the photo stand-in has strong fine grain, which makes lossless formats look worse than they would on a clean photo. Other browsers ship different encoders and will give different numbers.";

export const GUIDES: Guide[] = [
  {
    slug: "jpg-vs-png",
    kind: "guide",
    title: "JPG vs PNG: which format should you use?",
    description: "When to save an image as JPG and when as PNG, with measured file sizes for a photo, a graphic and a screenshot.",
    answer:
      "Use JPG for photographs and anything with smooth colour changes, where a small file matters more than perfect pixels. Use PNG for logos, diagrams, screenshots with sharp text, and anything that needs a transparent background. Converting a JPG to PNG does not improve its quality.",
    published: "2026-12-06",
    updated: "2026-12-06",
    sections: [
      {
        heading: "The short difference",
        list: [
          "JPG is lossy: it throws away detail the eye is unlikely to notice, and you choose how much with a quality setting.",
          "PNG is lossless: every pixel is stored exactly, and it supports full transparency.",
          "JPG has no transparency. Transparent areas must be filled with a colour when you save as JPG.",
          "Every time a JPG is edited and saved again, a little more detail is lost. A PNG can be saved again without loss.",
        ],
      },
      {
        heading: "Measured file sizes",
        body: ["The same 1920 × 1080 images saved in each format. Smaller is better; PSNR measures how close the result is to the original (higher is closer, and lossless formats are exact)."],
        table: {
          caption: "File size by format, 1920 × 1080, Chromium canvas encoder",
          head: ["Image", "PNG", "JPG quality 90", "JPG quality 75"],
          rows: [
            ["Photo stand-in", "4,631 KB", "653 KB", "287 KB"],
            ["Flat graphic", "133 KB", "99 KB", "70 KB"],
            ["Screenshot with text", "314 KB", "313 KB", "218 KB"],
          ],
        },
      },
      {
        heading: "What the numbers show",
        body: [
          "For the photo stand-in, PNG was about seven times larger than JPG at quality 90. That is why photos are almost always shared as JPG (or WebP).",
          "For the screenshot, PNG and JPG at quality 90 were the same size, but the PNG keeps text perfectly sharp while JPG adds faint blur and halos around letters. For screenshots and diagrams, PNG is usually the better choice.",
          "For the flat graphic, JPG was smaller, but flat colours and hard edges are exactly where JPG artefacts are most visible.",
        ],
      },
      {
        heading: "Does converting JPG to PNG improve quality?",
        body: [
          "No. PNG stores the pixels it is given without further loss, but the detail JPG compression already removed cannot be brought back, and no transparency is added. The PNG is usually larger. Converting is still useful when you want to edit an image several times without adding more JPG loss, or when software only accepts PNG.",
        ],
      },
      { heading: "How this was measured", body: [TEST_SETUP, "Full results: [image format benchmark](/guides/image-format-size-benchmark)."] },
    ],
    tools: ["jpg-to-png", "png-to-jpg", "compress-image", "png-to-webp"],
  },
  {
    slug: "webp-vs-jpg",
    kind: "guide",
    title: "WebP vs JPG: file size, quality and compatibility",
    description: "How WebP compares with JPG in measured file size and fidelity, which browsers support it, and when JPG is still the safer choice.",
    answer:
      "WebP usually gives a smaller file than JPG for graphics and screenshots, and higher fidelity than JPG at the same quality number for photos. It also supports transparency. JPG remains the safer choice when a file must open in older software, email clients or upload forms that only accept JPG.",
    published: "2026-12-06",
    updated: "2026-12-06",
    sections: [
      {
        heading: "Measured results",
        table: {
          caption: "Size and PSNR (fidelity to the original, higher is closer), 1920 × 1080, Chromium canvas encoder",
          head: ["Image", "JPG q90", "WebP q90", "JPG q75", "WebP q75"],
          rows: [
            ["Photo stand-in", "653 KB, 36.0 dB", "660 KB, 40.8 dB", "287 KB, 31.7 dB", "326 KB, 33.9 dB"],
            ["Flat graphic", "99 KB, 38.3 dB", "43 KB, 38.7 dB", "70 KB, 36.8 dB", "30 KB, 38.0 dB"],
            ["Screenshot with text", "313 KB, 39.0 dB", "204 KB, 40.2 dB", "218 KB, 35.4 dB", "141 KB, 38.1 dB"],
          ],
        },
      },
      {
        heading: "What the numbers show",
        list: [
          "For the graphic, WebP was less than half the size of JPG at the same quality setting, with equal or better fidelity.",
          "For the screenshot, WebP was about a third smaller and closer to the original.",
          "For the photo stand-in, sizes were similar at quality 90, but WebP was measurably closer to the original. Quality numbers are not comparable between formats, so compare sizes at the quality you find acceptable by eye.",
          "WebP took longer to encode: about 144 ms against 14 ms for JPG on the photo. For a few images this is not noticeable.",
          "In Chromium, WebP at quality 100 switches to lossless mode, which makes a much larger file (2,489 KB for the photo).",
        ],
      },
      {
        heading: "Compatibility",
        body: [
          "Current versions of Chrome, Edge, Firefox and Safari can display WebP. Some older desktop software, email clients and upload forms still accept only JPG or PNG. If you are not sure where an image will end up, JPG is the most widely accepted.",
        ],
      },
      { heading: "How this was measured", body: [TEST_SETUP, "Full results: [image format benchmark](/guides/image-format-size-benchmark)."] },
    ],
    tools: ["jpg-to-webp", "webp-to-jpg", "png-to-webp", "webp-to-png", "convert-to-webp"],
  },
  {
    slug: "compress-image-to-file-size",
    kind: "research",
    title: "How to compress an image to a specific file size",
    description: "How target-size compression works, measured results for 20 KB to 500 KB targets, and what to do when a target cannot be reached.",
    answer:
      "Open the compressor with a target size, such as 100 KB, and it lowers the JPG or WebP quality step by step until the file fits. If the image is very large, even the lowest quality may not fit; then reduce its dimensions too. PNG cannot be compressed to a target size because it is lossless.",
    published: "2026-12-06",
    updated: "2026-12-06",
    sections: [
      {
        heading: "How the target is reached",
        body: [
          "Convero first saves the image at quality 90. If that is over the target, it runs an eight-step binary search on the quality setting and keeps the highest quality that fits. The image is never enlarged, and the page shows the real final size.",
          "Presets open the compressor ready to use: [20 KB](/compress-image-to-20kb), [50 KB](/compress-image-to-50kb), [100 KB](/compress-image-to-100kb), [200 KB](/compress-image-to-200kb), [500 KB](/compress-image-to-500kb) and [1 MB](/compress-image-to-1mb).",
        ],
      },
      {
        heading: "Measured results",
        table: {
          caption: "Target-size search on the photo stand-in, saved as JPG, Chromium on a 10-core Mac",
          head: ["Image size", "Target", "Result", "Reached", "Quality used", "Time"],
          rows: [
            ["1920 × 1080", "20 KB", "19.7 KB", "Yes", "15", "68 ms"],
            ["1920 × 1080", "50 KB", "47.7 KB", "Yes", "25", "53 ms"],
            ["1920 × 1080", "100 KB", "98.6 KB", "Yes", "39", "58 ms"],
            ["1920 × 1080", "200 KB", "199.6 KB", "Yes", "65", "68 ms"],
            ["1920 × 1080", "500 KB", "479.7 KB", "Yes", "85", "84 ms"],
            ["4000 × 3000", "20 KB", "72.9 KB", "No", "2", "401 ms"],
            ["4000 × 3000", "50 KB", "72.9 KB", "No", "2", "302 ms"],
            ["4000 × 3000", "100 KB", "94.7 KB", "Yes", "14", "273 ms"],
            ["4000 × 3000", "200 KB", "196.0 KB", "Yes", "22", "279 ms"],
            ["4000 × 3000", "500 KB", "497.3 KB", "Yes", "37", "335 ms"],
          ],
        },
      },
      {
        heading: "When a target cannot be reached",
        body: [
          "A 12-megapixel image (4000 × 3000) could not get below 72.9 KB even at the lowest quality, so the 20 KB and 50 KB targets failed. Convero reports the smallest size it reached instead of pretending. The fix is to make the image smaller first with [Resize image](/resize-image), then compress it again. Small targets on large images also cost visible quality: at 20 KB the 1080p result had a PSNR (a measure of closeness to the original) of 29 dB and showed clear blockiness.",
        ],
      },
      { heading: "How this was measured", body: [TEST_SETUP] },
    ],
    tools: ["compress-image", "resize-image", "compress-image-to-100kb", "compress-image-to-50kb"],
  },
  {
    slug: "image-format-size-benchmark",
    kind: "research",
    title: "PNG, JPG and WebP compared: a file size benchmark",
    description: "Reproducible measurements of file size, fidelity and encode time for PNG, JPG and WebP at several quality settings, in a browser.",
    answer:
      "In this test, JPG and WebP files were several times smaller than PNG for a photographic image, WebP was the smallest for graphics and screenshots, and raising quality from 90 to 100 roughly tripled JPG size. The method and script are public so the numbers can be checked.",
    published: "2026-12-06",
    updated: "2026-12-06",
    sections: [
      { heading: "Test setup", body: [TEST_SETUP, "Fidelity is reported as PSNR in decibels against the original pixels. Higher is closer; above about 40 dB differences are hard to see, and lossless formats are exact."] },
      {
        heading: "Study 1: the same image in each format",
        table: {
          caption: "1920 × 1080, size (encode time, PSNR)",
          head: ["Format", "Photo stand-in", "Flat graphic", "Screenshot"],
          rows: [
            ["PNG", "4,631 KB (59 ms, exact)", "133 KB (13 ms, exact)", "314 KB (10 ms, exact)"],
            ["JPG q90", "653 KB (14 ms, 36.0 dB)", "99 KB (8 ms, 38.3 dB)", "313 KB (11 ms, 39.0 dB)"],
            ["JPG q75", "287 KB (9 ms, 31.7 dB)", "70 KB (6 ms, 36.8 dB)", "218 KB (5 ms, 35.4 dB)"],
            ["WebP q90", "660 KB (144 ms, 40.8 dB)", "43 KB (52 ms, 38.7 dB)", "204 KB (71 ms, 40.2 dB)"],
            ["WebP q75", "326 KB (118 ms, 33.9 dB)", "30 KB (51 ms, 38.0 dB)", "141 KB (67 ms, 38.1 dB)"],
          ],
        },
      },
      {
        heading: "Study 2: quality setting against size",
        table: {
          caption: "Photo stand-in, 1920 × 1080",
          head: ["Quality", "JPG size", "JPG PSNR", "WebP size", "WebP PSNR"],
          rows: [
            [10, "15 KB", "28.3 dB", "15 KB", "29.5 dB"],
            [30, "66 KB", "29.9 dB", "85 KB", "30.2 dB"],
            [50, "134 KB", "30.6 dB", "186 KB", "31.5 dB"],
            [60, "172 KB", "30.9 dB", "230 KB", "32.2 dB"],
            [70, "238 KB", "31.4 dB", "302 KB", "33.4 dB"],
            [80, "368 KB", "32.4 dB", "413 KB", "35.9 dB"],
            [90, "653 KB", "36.0 dB", "660 KB", "40.8 dB"],
            [100, "2,044 KB", "50.7 dB", "2,489 KB", "exact (lossless)"],
          ],
        },
      },
      {
        heading: "Findings",
        list: [
          "Quality 100 is rarely worth it: JPG grew from 653 KB at quality 90 to 2,044 KB at quality 100.",
          "Between quality 50 and 80, JPG size almost tripled while PSNR rose by under 2 dB on this grainy image.",
          "WebP gave the smallest files for flat graphics and screenshots by a wide margin.",
          "PNG is a poor fit for photographs and grain: 4.6 MB against 287 KB for JPG at quality 75.",
          "Results come from one browser and synthetic images; real photos without heavy grain compress better in every format.",
        ],
      },
      {
        heading: "Reproduce it",
        body: [
          "Open any page in a browser, open the developer console, paste the contents of scripts/benchmarks/image-benchmark.js from Convero's public repository and run it. It returns the same tables as JSON. Nothing is uploaded. The raw results of this run are in docs/growth/research/image-benchmark-2026-12-06.json in the same repository.",
        ],
      },
    ],
    tools: ["compress-image", "convert-to-webp", "convert-to-jpg", "convert-to-png"],
  },
  {
    slug: "browser-vs-server-file-conversion",
    kind: "guide",
    title: "Browser-side vs server-side file conversion",
    description: "How in-browser file conversion works, how it differs from upload-based converters, its real limits, and how to check that files are not uploaded.",
    answer:
      "A browser-side converter downloads its code to your device and processes files in the browser, so the files are not sent to a server. Upload-based converters send files to their servers, which can handle more formats and larger jobs. Browser-side conversion is limited by your device's memory and by the formats your browser can decode.",
    published: "2026-12-06",
    updated: "2026-12-06",
    sections: [
      {
        heading: "How Convero converts files in the browser",
        list: [
          "Images are decoded and redrawn with the browser's canvas, then saved with the browser's own JPG, PNG or WebP encoder.",
          "PDFs are combined, split and rotated with the open-source pdf-lib library, and rendered to images or text with Mozilla's pdf.js.",
          "Audio is decoded with the browser's Web Audio API and written as 16-bit WAV.",
          "ZIP files are created and opened with the open-source JSZip library. CSV and JSON are parsed in plain JavaScript.",
        ],
      },
      {
        heading: "Trade-offs",
        table: {
          caption: "Browser-side and upload-based conversion compared",
          head: ["", "Browser-side (Convero)", "Upload-based services"],
          rows: [
            ["Where files go", "Stay on your device", "Sent to the service's servers"],
            ["Formats", "What the browser and bundled libraries can read and write", "Usually many more, including video and office documents"],
            ["Large files", "Limited by device memory; phones run out sooner", "Limited by the service's plans and upload speed"],
            ["Speed", "No upload or download wait; depends on your device", "Depends on upload speed and server load"],
            ["Works offline", "Once the page has loaded, processing needs no connection", "No"],
          ],
        },
      },
      {
        heading: "How to check that a file is not uploaded",
        body: [
          "Open your browser's developer tools, choose the Network tab, then convert a file. You will see the page and its code load, but no request that carries your file. You can also load a tool, turn off your connection, and convert a file. The [file processing and security](/security) page describes this in more detail.",
        ],
      },
      {
        heading: "Limits to know about",
        list: [
          "Image tools accept files up to 80 MB, PDF tools up to 300 MB, and audio tools up to 200 or 300 MB, but a phone may run out of memory before that.",
          "AVIF images and the audio inside video files open only if your browser can decode them.",
          "Video conversion, office documents and HEIC photos are not available yet.",
        ],
      },
    ],
    tools: ["convert-to-png", "merge-pdf", "compress-image", "convert-to-wav"],
  },
  {
    slug: "remove-image-metadata",
    kind: "guide",
    title: "How to remove metadata (EXIF and GPS) from a photo",
    description: "What image metadata contains, why GPS location in photos matters, and how to strip it in your browser without uploading the photo.",
    answer:
      "Re-save the photo from its pixels only. Convero's Remove image metadata tool redraws a JPG, PNG or WebP image in your browser and saves a new file, which drops EXIF data such as GPS location, camera model and capture time. The photo is not uploaded.",
    published: "2026-12-06",
    updated: "2026-12-06",
    sections: [
      {
        heading: "What metadata a photo can carry",
        list: [
          "GPS coordinates of where the photo was taken, if location was on.",
          "Camera or phone make and model, lens and exposure settings.",
          "Date and time of capture, and sometimes the editing software used.",
          "An orientation flag that tells viewers which way up to show the image.",
        ],
      },
      {
        heading: "How the tool removes it",
        body: [
          "The image is decoded, drawn onto a blank canvas and saved again. Only pixels are copied, so EXIF and other embedded data are left behind. Camera orientation is applied to the pixels first, so the photo still displays the right way up.",
        ],
      },
      {
        heading: "Things to know",
        list: [
          "JPG and WebP are saved again with lossy compression (quality 95 by default), so there is a very small loss of detail. PNG is saved without loss.",
          "Embedded colour profiles are not kept. Most photos use standard sRGB and look the same; wide-gamut photos may shift slightly in colour.",
          "Metadata is only one privacy risk. Faces, documents, street signs or screens in the picture are not changed.",
        ],
      },
    ],
    tools: ["remove-image-metadata", "compress-image", "resize-image"],
  },
  {
    slug: "resize-image-without-stretching",
    kind: "guide",
    title: "How to resize an image without stretching it",
    description: "The difference between cover, contain and stretch when resizing to exact dimensions, and when an image will be enlarged.",
    answer:
      "Keep the aspect ratio. To fill an exact size such as 1920 × 1080, choose Cover: the image is scaled to fill the frame and the overflow is trimmed. To keep the whole image, choose Contain: it fits inside the frame and one side may be shorter. Stretch forces the exact size and distorts the picture.",
    published: "2026-12-06",
    updated: "2026-12-06",
    sections: [
      {
        heading: "Cover, contain and stretch",
        table: {
          caption: "Fit modes in Resize image",
          head: ["Mode", "What happens", "Use it when"],
          rows: [
            ["Cover", "Fills the whole frame; edges that do not fit are trimmed", "A site or form needs exact dimensions"],
            ["Contain", "Whole image kept; one side may be shorter than asked", "Nothing may be cut off"],
            ["Stretch", "Exact size, with the image distorted to fit", "Rarely; only when distortion does not matter"],
          ],
        },
      },
      {
        heading: "Resizing by percentage",
        body: ["Resizing by a percentage scales width and height together, so the picture is never stretched. This is the simplest way to make a large photo smaller before sending it."],
      },
      {
        heading: "Making an image larger",
        body: [
          "If you ask for dimensions bigger than the original, the image is enlarged, which makes it softer. Resizing cannot add detail that was not captured. Ready-made sizes: [1920 × 1080](/resize-image-to-1920x1080) and [1080 × 1080](/resize-image-to-1080x1080). To change the shape without scaling, use [Crop image](/crop-image).",
        ],
      },
    ],
    tools: ["resize-image", "resize-image-to-1920x1080", "resize-image-to-1080x1080", "crop-image"],
  },
  {
    slug: "merge-pdf-without-uploading",
    kind: "guide",
    title: "How to merge PDF files without uploading them",
    description: "Combine PDFs into one document in your browser, so private documents never leave your device, and what does and does not carry over.",
    answer:
      "Open Merge PDF, add two or more PDFs, put them in order and press Merge. The pages are copied into a new PDF inside your browser with the open-source pdf-lib library, so the documents are not sent anywhere. Password-protected PDFs must be unlocked first.",
    published: "2026-12-06",
    updated: "2026-12-06",
    sections: [
      {
        heading: "Steps",
        list: [
          "Open [Merge PDF](/merge-pdf) and drop in your files, or choose them.",
          "Reorder them with the arrow buttons. The first file's pages come first.",
          "Optionally set the file name, then press Merge into one PDF and download the result.",
        ],
      },
      {
        heading: "What carries over",
        list: [
          "Pages are copied as they are: text stays selectable, and nothing is re-typeset or compressed.",
          "Files up to 300 MB each are accepted; long documents use more memory, especially on phones.",
          "Password-protected PDFs cannot be opened until the password is removed.",
        ],
      },
      {
        heading: "Related PDF tasks",
        body: ["Need only part of a file? Use [Extract pages](/extract-pdf-pages) or [Split PDF](/split-pdf). To turn photos of documents into a PDF first, use [Images to PDF](/images-to-pdf)."],
      },
    ],
    tools: ["merge-pdf", "split-pdf", "extract-pdf-pages", "images-to-pdf"],
  },
];

export function getGuide(slug: string) {
  return GUIDES.find((g) => g.slug === slug);
}

/** Guides that link to a tool, for "Learn more" links on tool pages. */
export function guidesForTool(slug: string) {
  return GUIDES.filter((g) => g.tools.includes(slug));
}

/** Every internal path a guide links to (body links and tools), for tests. */
export function guideLinks(g: Guide) {
  const text = g.sections.flatMap((s) => [...(s.body ?? []), ...(s.list ?? [])]).join(" ");
  return [...[...text.matchAll(/\]\((\/[^)]*)\)/g)].map((m) => m[1]), ...g.tools.map((t) => `/${t}`)];
}
