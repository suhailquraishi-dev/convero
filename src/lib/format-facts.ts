/**
 * Plain facts about each format and each engine, used for the explanatory sections on tool pages.
 * Only write things here that are true of the format in general, or of how Convero's
 * in-browser engine actually handles it (see src/lib/engines). No statistics.
 */
import type { Tool } from "./registry";

export interface FormatFacts {
  /** How the format stores data. */
  compression: string;
  transparency: string;
  animation: string;
  /** What it is usually used for. */
  typicalUse: string;
  /** One sentence on when to choose it as an output. */
  chooseWhen: string;
}

export const FORMAT_FACTS: Record<string, FormatFacts> = {
  png: {
    compression: "Lossless",
    transparency: "Yes, full alpha channel",
    animation: "Only in the separate APNG variant",
    typicalUse: "Screenshots, logos, diagrams and graphics with text or sharp edges",
    chooseWhen: "Choose PNG when every pixel must stay exact, or when you need a transparent background.",
  },
  jpg: {
    compression: "Lossy",
    transparency: "No",
    animation: "No",
    typicalUse: "Photos, and images that need to open in almost any app or upload form",
    chooseWhen: "Choose JPG for photos that need to be small and open everywhere, when transparency is not needed.",
  },
  webp: {
    compression: "Lossy or lossless",
    transparency: "Yes, full alpha channel",
    animation: "Yes",
    typicalUse: "Images on websites, where smaller files load faster",
    chooseWhen: "Choose WebP for images on the web: it usually gives smaller files than JPG or PNG at similar quality, and current browsers all display it.",
  },
  gif: {
    compression: "Lossless, but limited to 256 colours per frame",
    transparency: "On or off per pixel, no partial transparency",
    animation: "Yes",
    typicalUse: "Short simple animations and small graphics with few colours",
    chooseWhen: "GIF is mainly useful for simple animations; for still images PNG or WebP are better.",
  },
  bmp: {
    compression: "Usually uncompressed",
    transparency: "Rarely supported",
    animation: "No",
    typicalUse: "Older Windows software and some hardware that expects raw bitmaps",
    chooseWhen: "BMP files are large, so they are usually worth converting to something smaller.",
  },
  svg: {
    compression: "Vector shapes stored as XML text",
    transparency: "Yes",
    animation: "Possible with CSS or SMIL",
    typicalUse: "Logos, icons and illustrations that must stay sharp at any size",
    chooseWhen: "SVG stays sharp at any size, but many apps and upload forms only accept pixel images.",
  },
  avif: {
    compression: "Lossy or lossless",
    transparency: "Yes, full alpha channel",
    animation: "Yes",
    typicalUse: "Modern websites that want very small image files",
    chooseWhen: "AVIF is efficient, but older software and some editors cannot open it yet.",
  },
  ico: {
    compression: "A container holding one or more small images",
    transparency: "Yes",
    animation: "No",
    typicalUse: "Website favicons and Windows icons",
    chooseWhen: "ICO is only needed where software specifically asks for an icon file.",
  },
  pdf: {
    compression: "Varies: pages can hold text, vector graphics and images",
    transparency: "Not applicable",
    animation: "No",
    typicalUse: "Documents that should look the same on every device and printer",
    chooseWhen: "Choose PDF to share or print pages with a fixed layout.",
  },
  txt: {
    compression: "None, plain characters",
    transparency: "Not applicable",
    animation: "No",
    typicalUse: "Raw text for searching, editing, notes or feeding into other tools",
    chooseWhen: "Choose plain text when you only need the words, not the layout.",
  },
  wav: {
    compression: "Usually uncompressed PCM",
    transparency: "Not applicable",
    animation: "Not applicable",
    typicalUse: "Audio editing, sampling and archiving, where quality matters more than size",
    chooseWhen: "Choose WAV for editing or for software that needs uncompressed audio. Files are much larger than MP3 or AAC.",
  },
  mp3: {
    compression: "Lossy",
    transparency: "Not applicable",
    animation: "Not applicable",
    typicalUse: "Music and podcasts on almost any player",
    chooseWhen: "MP3 plays nearly everywhere, at a small size.",
  },
  ogg: {
    compression: "Lossy (usually Vorbis or Opus inside an Ogg container)",
    transparency: "Not applicable",
    animation: "Not applicable",
    typicalUse: "Games, open source software and web audio",
    chooseWhen: "Ogg is an open format, but some players and editors do not support it.",
  },
  flac: {
    compression: "Lossless",
    transparency: "Not applicable",
    animation: "Not applicable",
    typicalUse: "Archiving music without losing quality, at a smaller size than WAV",
    chooseWhen: "FLAC keeps full quality, but some editors and devices cannot open it.",
  },
  m4a: {
    compression: "Usually lossy AAC, sometimes lossless ALAC",
    transparency: "Not applicable",
    animation: "Not applicable",
    typicalUse: "Music from Apple devices and voice memos",
    chooseWhen: "M4A is common on Apple devices, but not every editor reads it.",
  },
  aac: {
    compression: "Lossy",
    transparency: "Not applicable",
    animation: "Not applicable",
    typicalUse: "Raw AAC audio streams, often exported from video or broadcast tools",
    chooseWhen: "Raw AAC files are less widely supported than AAC inside M4A or MP4.",
  },
  mp4: {
    compression: "Video container, usually with lossy H.264 or H.265 video and AAC audio",
    transparency: "Rarely",
    animation: "Video",
    typicalUse: "Video on phones, cameras and the web",
    chooseWhen: "MP4 is the most widely supported video container.",
  },
  webm: {
    compression: "Video container, usually with VP9 or AV1 video and Opus or Vorbis audio",
    transparency: "Supported by some codecs",
    animation: "Video",
    typicalUse: "Video on the web and screen recordings made in browsers",
    chooseWhen: "WebM is common for web video and browser recordings.",
  },
  mov: {
    compression: "Apple QuickTime container, often with H.264 or HEVC video and AAC audio",
    transparency: "Supported by some codecs",
    animation: "Video",
    typicalUse: "Video recorded on iPhones and Macs, and editing workflows",
    chooseWhen: "MOV is common on Apple devices and in video editing.",
  },
  json: {
    compression: "None, structured text",
    transparency: "Not applicable",
    animation: "Not applicable",
    typicalUse: "Data exchanged between programs, APIs and configuration files",
    chooseWhen: "Choose JSON when data will be read by code, or has nested structure.",
  },
  csv: {
    compression: "None, rows of text separated by commas or another delimiter",
    transparency: "Not applicable",
    animation: "Not applicable",
    typicalUse: "Spreadsheets, database exports and imports",
    chooseWhen: "Choose CSV to open data in Excel, Google Sheets or Numbers, or to import it into a database.",
  },
  zip: {
    compression: "Lossless, each file compressed separately (or stored)",
    transparency: "Not applicable",
    animation: "Not applicable",
    typicalUse: "Sending or archiving several files as one",
    chooseWhen: "ZIP opens on Windows, macOS, Linux, iOS and Android without extra software.",
  },
};

/** Facts that are true of a tool because of how its engine works, not just its formats. */
export function toolLimitations(tool: Tool): string[] {
  const list: string[] = [];
  const inputs = tool.inputs;
  const animatedIn = inputs.filter((f) => f === "gif" || f === "webp" || f === "avif");

  if (tool.engine === "image") {
    if (animatedIn.length) list.push(`Animated ${animatedIn.map((f) => f.toUpperCase()).join(" or ")} files are read as a single still frame; the output is not animated.`);
    if (inputs.includes("svg")) list.push("SVG files are turned into pixels at their own width and height. External images or fonts the SVG links to may not be loaded.");
    if (inputs.includes("avif")) list.push("Reading AVIF depends on your browser. Current Chrome, Edge, Firefox and Safari can do it; older versions may not.");
    if (inputs.includes("ico")) list.push("An ICO file can hold several sizes; the browser decodes one of them.");
    if (tool.output === "jpg") list.push("JPG cannot store transparency, so transparent areas are filled with a background colour you choose.");
    if (tool.output === "webp") list.push("Saving as WebP needs a browser that can encode it. Convero checks first and tells you if yours cannot.");
    if (tool.slug !== "remove-image-metadata") list.push("The image is redrawn in your browser, so metadata such as camera details and GPS location is not copied to the result.");
    if (tool.output === "jpg" || tool.output === "webp" || tool.op === "compress") list.push("Lossy output discards some detail every time it is saved. Keep your original if you may need to edit it again.");
  }
  if (tool.engine === "pdf") {
    list.push("Password-protected PDFs cannot be opened. Remove the password first.");
    if (tool.op !== "images") list.push("Pages are copied as they are. The text is not re-typeset, and pages are not compressed.");
    else list.push("Each image becomes one page. Very large images can make a large PDF, so resize them first if size matters.");
  }
  if (tool.engine === "pdfjs") {
    if (tool.op === "render") {
      list.push("Each page becomes a picture, so text in the result can no longer be selected or searched.");
      list.push("Higher resolution gives sharper pages but larger files, and uses more memory on long documents.");
    }
    if (tool.op === "text") {
      list.push("Only text stored in the PDF is extracted. Scanned pages are images, and there is no OCR, so they produce no text.");
      list.push("Layout such as columns, tables and fonts is not kept; you get the words in reading order as far as the PDF allows.");
    }
  }
  if (tool.engine === "audio") {
    list.push("Decoding uses your browser's own audio support, so a file only works if your browser can play that codec.");
    list.push("The result is 16-bit WAV, which is much larger than the compressed original.");
    list.push("Tags such as artist, title and cover art are not copied to the WAV file.");
    if (FORMAT_FACTS[inputs[0]]?.animation === "Video") list.push("Only the soundtrack is saved; the picture is discarded.");
  }
  if (tool.engine === "data") {
    if (tool.op === "json-csv") list.push("Nested objects and arrays are written into a single cell as JSON text, not spread over extra columns.");
    if (tool.op === "csv-json") list.push("CSV has no data types. Numbers are detected only if you turn that option on; everything else stays text.");
    if (tool.op === "json-format") list.push("The file must be valid JSON. Comments and trailing commas are not allowed by the JSON standard.");
  }
  if (tool.engine === "zip") {
    if (tool.op === "extract") list.push("Password-protected (encrypted) ZIP files cannot be opened.");
    if (tool.op === "create") list.push("Files that are already compressed, such as JPG, MP4 or other ZIPs, get little smaller inside a ZIP.");
  }
  list.push(`Files up to ${tool.maxSizeMB} MB are supported. Everything happens in your device's memory, so phones may struggle sooner than computers.`);
  return list;
}

/** Practical, tool-specific uses. Kept short and concrete. */
export function toolUseCases(tool: Tool): string[] {
  const out = tool.output;
  const byOp: Record<string, string[]> = {
    compress: ["Make photos small enough for email attachments or upload limits", "Speed up a website by shrinking its images", "Reach a target file size for a form that rejects large files"],
    merge: ["Combine scanned pages into a single document", "Join a cover letter, CV and certificates into one PDF for an application", "Put several invoices or receipts into one file"],
    split: ["Send only the chapter or section someone needs", "Break a large scan into separate documents"],
    rotate: ["Fix scanned pages that came out sideways or upside down"],
    extract: ["Pull a few pages out of a long report to share"],
    delete: ["Remove blank, duplicate or private pages before sharing"],
    images: ["Turn phone photos of documents into one PDF", "Bundle screenshots into a single file to send"],
    render: ["Use a PDF page as an image in a presentation or post", "Make a preview image of a document"],
    text: ["Copy the text from a PDF to edit or quote it", "Search or analyse the words in a document"],
    "json-format": ["Read a minified API response", "Tidy a configuration file before committing it", "Minify JSON to save space"],
    "csv-json": ["Load a spreadsheet export into a web app or script", "Turn a table into data for an API"],
    "json-csv": ["Open API data in Excel or Google Sheets", "Import records into a database or CRM"],
    create: ["Send many files as one attachment", "Archive a folder of project files"],
  };
  if (tool.engine === "zip" && tool.op === "extract") return ["Get files out of a ZIP on a phone or a computer without an archive app", "Download just the files you need from an archive"];
  if (tool.engine === "audio") {
    const base = ["Load audio into an editor that does not read the original format", "Prepare clips for sampling or sound design"];
    if (FORMAT_FACTS[tool.inputs[0]]?.animation === "Video") return ["Get the audio from a recording of a talk or lesson", ...base];
    if (tool.slug === "trim-audio") return ["Cut a clip out of a longer recording", "Remove silence at the start or end of a file"];
    return base;
  }
  if (byOp[tool.op]) return byOp[tool.op];
  if (tool.slug === "remove-image-metadata") return ["Remove GPS location from photos before posting them online", "Strip camera details from images you share publicly"];
  if (tool.slug === "resize-image") return ["Fit an image to the exact size a website, profile or form asks for", "Make large photos smaller before sending them"];
  if (tool.slug === "crop-image") return ["Cut an image to a square for a profile picture", "Remove unwanted edges from a screenshot"];
  if (tool.slug === "rotate-image" || tool.slug === "flip-image") return ["Fix photos that display the wrong way round", "Mirror a selfie or a scanned image"];
  if (out === "png") return ["Get a lossless copy to edit without adding more compression", "Use an image in software that does not read the original format"];
  if (out === "jpg") return ["Upload to sites and forms that only accept JPG", "Make a photo smaller and easy to share"];
  if (out === "webp") return ["Make images for a website load faster", "Reduce the size of images stored in a web project"];
  return [];
}
