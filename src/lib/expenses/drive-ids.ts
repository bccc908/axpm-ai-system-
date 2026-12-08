/** Extract and compare Google Drive file ids from links. Used to skip already-imported files. */

const ID_PATTERNS = [
  /\/(?:spreadsheets|document|file|presentation|forms)\/d\/([a-zA-Z0-9_-]+)/,
  /\/folders\/([a-zA-Z0-9_-]+)/,
  /[?&]id=([a-zA-Z0-9_-]+)/,
];

const BARE_ID = /^[a-zA-Z0-9_-]{25,}$/;

export function extractDriveFileId(value: string | null | undefined): string | null {
  if (!value) return null;
  const text = value.trim();
  if (!text) return null;
  for (const pattern of ID_PATTERNS) {
    const match = text.match(pattern);
    if (match?.[1]) return match[1];
  }
  if (BARE_ID.test(text)) return text;
  return null;
}

export function driveFileUrl(id: string, mimeType?: string | null): string {
  if (mimeType === "application/vnd.google-apps.spreadsheet") {
    return `https://docs.google.com/spreadsheets/d/${id}/edit`;
  }
  if (mimeType === "application/vnd.google-apps.document") {
    return `https://docs.google.com/document/d/${id}/edit`;
  }
  return `https://drive.google.com/file/d/${id}/view`;
}

export type DriveIdSource = {
  entries?: Array<{ sourceUrl?: string | null; evidenceUrl?: string | null }>;
  evidence?: Array<{ url?: string | null }>;
  unusedSources?: Array<{ url?: string | null }>;
  extraUrls?: Array<string | null | undefined>;
};

export function collectKnownDriveIds(input: DriveIdSource): Set<string> {
  const ids = new Set<string>();
  const add = (url?: string | null) => {
    const id = extractDriveFileId(url);
    if (id) ids.add(id);
  };
  for (const entry of input.entries ?? []) {
    add(entry.sourceUrl);
    add(entry.evidenceUrl);
  }
  for (const file of input.evidence ?? []) add(file.url);
  for (const file of input.unusedSources ?? []) add(file.url);
  for (const url of input.extraUrls ?? []) add(url);
  return ids;
}

export function sameDriveFile(a: string | null | undefined, b: string | null | undefined): boolean {
  const left = extractDriveFileId(a);
  const right = extractDriveFileId(b);
  return Boolean(left && right && left === right);
}
