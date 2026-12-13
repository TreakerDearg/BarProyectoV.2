export interface ApkReleaseInfo {
  version: string;
  sizeLabel: string;
  apkUrl: string;
  releasesUrl: string;
  releaseTag: string;
  releaseNotes: string;
  publishedAt: string;
  assetName: string;
}

const GITHUB_OWNER = "TreakerDearg";
const GITHUB_REPO = "BarProyectoV.2";
const RELEASES_PAGE_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`;

export const FALLBACK_APK_RELEASE: ApkReleaseInfo = {
  version: "1.2.0",
  sizeLabel: "127 MB",
  apkUrl:
    process.env.NEXT_PUBLIC_APK_URL?.trim() ||
    `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/download/AppV2/nebula-cliente-v1.2.0.apk`,
  releasesUrl: RELEASES_PAGE_URL,
  releaseTag: "AppV2",
  releaseNotes: "",
  publishedAt: "",
  assetName: "nebula-cliente-v1.2.0.apk",
};

interface GitHubReleaseAsset {
  name?: string;
  size?: number;
  browser_download_url?: string;
}

interface GitHubRelease {
  tag_name?: string;
  name?: string;
  body?: string;
  draft?: boolean;
  html_url?: string;
  published_at?: string;
  assets?: GitHubReleaseAsset[];
}

function extractSemver(...candidates: Array<string | undefined>): string | null {
  for (const text of candidates) {
    if (!text) continue;
    const match = text.match(/v?(\d+\.\d+\.\d+)/i);
    if (match?.[1]) return match[1];
  }
  return null;
}

function formatBytesToMb(bytes: number | undefined): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) {
    return FALLBACK_APK_RELEASE.sizeLabel;
  }
  return `${Math.round(bytes / (1024 * 1024))} MB`;
}

export async function getLatestApkRelease(): Promise<ApkReleaseInfo> {
  // Si se fuerza explícitamente una URL por env var y no se quiere override, igual usamos GitHub como fuente viva salvo error
  try {
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "User-Agent": "NebulaBar-Web-Client",
    };
    const token = process.env.GITHUB_TOKEN?.trim();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(
      `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases?per_page=10`,
      {
        headers,
        next: { revalidate: 300 },
      }
    );

    if (!res.ok) {
      return FALLBACK_APK_RELEASE;
    }

    const releases = (await res.json()) as GitHubRelease[];
    if (!Array.isArray(releases)) {
      return FALLBACK_APK_RELEASE;
    }

    for (const release of releases) {
      if (release.draft) continue;

      const apkAsset = release.assets?.find(
        (asset) =>
          typeof asset.name === "string" &&
          asset.name.toLowerCase().endsWith(".apk") &&
          typeof asset.browser_download_url === "string"
      );

      if (!apkAsset?.browser_download_url) continue;

      const version =
        extractSemver(apkAsset.name, release.tag_name, release.name) ??
        release.tag_name?.replace(/^v/i, "") ??
        FALLBACK_APK_RELEASE.version;

      return {
        version,
        sizeLabel: formatBytesToMb(apkAsset.size),
        apkUrl: apkAsset.browser_download_url,
        releasesUrl: release.html_url || RELEASES_PAGE_URL,
        releaseTag: release.tag_name || version,
        releaseNotes: release.body?.trim() || "",
        publishedAt: release.published_at || "",
        assetName: apkAsset.name || `nebula-bar-${version}.apk`,
      };
    }

    return FALLBACK_APK_RELEASE;
  } catch {
    return FALLBACK_APK_RELEASE;
  }
}
