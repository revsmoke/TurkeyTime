export interface InviteUrlInput {
  currentOrigin: string;
  hostname: string;
  lanUrl?: string;
  publicUrl?: string;
  roomCode?: string | null;
}

export interface InviteUrlResult {
  url: string;
  label: "INVITE" | "PUBLIC" | "LAN";
}

function isLocalHostname(hostname: string): boolean {
  const h = hostname.trim().toLowerCase();
  return (
    h === "localhost" ||
    h === "127.0.0.1" ||
    h === "0.0.0.0" ||
    h === "[::1]" ||
    h === "::1"
  );
}

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

export function resolveInviteUrl(input: InviteUrlInput): InviteUrlResult {
  const code = input.roomCode?.trim().toUpperCase();
  const suffix = code && /^[A-Z0-9]{4}$/.test(code) ? `/?join=${code}` : "";

  if (!isLocalHostname(input.hostname) && input.currentOrigin) {
    return {
      label: "INVITE",
      url: `${stripTrailingSlash(input.currentOrigin)}${suffix}`,
    };
  }

  if (input.publicUrl && input.publicUrl.trim().length > 0) {
    return {
      label: "PUBLIC",
      url: `${stripTrailingSlash(input.publicUrl.trim())}${suffix}`,
    };
  }

  const base = input.lanUrl?.trim() || input.currentOrigin;
  return {
    label: "LAN",
    url: `${stripTrailingSlash(base)}${suffix}`,
  };
}

export function parseJoinCodeFromSearch(search: string): string | null {
  const params = new URLSearchParams(search);
  const raw = params.get("join")?.trim().toUpperCase() ?? "";
  return /^[A-Z0-9]{4}$/.test(raw) ? raw : null;
}
