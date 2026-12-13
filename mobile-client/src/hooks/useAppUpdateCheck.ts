import { useState, useEffect, useCallback } from 'react';
import { Linking, Platform } from 'react-native';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

const GITHUB_RELEASES_API =
  'https://api.github.com/repos/TreakerDearg/BarProyectoV.2/releases?per_page=5';
const DISMISS_STORAGE_KEY = '@nebula_apk_update_dismissed';
const DISMISS_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export interface MobileApkUpdateInfo {
  currentVersion: string;
  latestVersion: string;
  sizeLabel: string;
  apkUrl: string;
  releaseNotes: string;
  releaseTag: string;
}

interface GitHubReleaseAsset {
  name?: string;
  size?: number;
  browser_download_url?: string;
}

interface GitHubReleaseItem {
  tag_name?: string;
  name?: string;
  body?: string;
  draft?: boolean;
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

function compareSemver(a: string, b: string): number {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const na = pa[i] ?? 0;
    const nb = pb[i] ?? 0;
    if (na > nb) return 1;
    if (na < nb) return -1;
  }
  return 0;
}

export function useAppUpdateCheck() {
  const [updateInfo, setUpdateInfo] = useState<MobileApkUpdateInfo | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'android') return;

    let cancelled = false;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    async function checkForApkUpdate() {
      try {
        const currentVersion = Constants.expoConfig?.version ?? '1.3.0';

        const res = await fetch(GITHUB_RELEASES_API, {
          headers: {
            Accept: 'application/vnd.github+json',
            'User-Agent': 'NebulaBar-MobileClient',
          },
          signal: controller.signal,
        });

        if (!res.ok) return;
        const releases = (await res.json()) as GitHubReleaseItem[];
        if (!Array.isArray(releases)) return;

        for (const release of releases) {
          if (release.draft) continue;

          const apkAsset = release.assets?.find(
            (asset) =>
              typeof asset.name === 'string' &&
              asset.name.toLowerCase().endsWith('.apk') &&
              typeof asset.browser_download_url === 'string',
          );

          if (!apkAsset?.browser_download_url) continue;

          const latestVersion = extractSemver(
            apkAsset.name,
            release.tag_name,
            release.name,
          );
          if (!latestVersion) continue;

          // Solo notificar si la release de GitHub es estrictamente más nueva
          if (compareSemver(latestVersion, currentVersion) <= 0) {
            return;
          }

          // Respetar cooldown de 24h si el usuario pospuso esta misma versión
          const rawDismissed = await AsyncStorage.getItem(DISMISS_STORAGE_KEY);
          if (rawDismissed) {
            const parsed = JSON.parse(rawDismissed) as {
              version?: string;
              until?: number;
            };
            if (
              parsed?.version === latestVersion &&
              typeof parsed.until === 'number' &&
              Date.now() < parsed.until
            ) {
              return;
            }
          }

          if (cancelled) return;

          const sizeLabel =
            apkAsset.size && apkAsset.size > 0
              ? `${Math.round(apkAsset.size / (1024 * 1024))} MB`
              : 'APK Android';

          setUpdateInfo({
            currentVersion,
            latestVersion,
            sizeLabel,
            apkUrl: apkAsset.browser_download_url,
            releaseNotes: release.body?.trim() || '',
            releaseTag: release.tag_name || `v${latestVersion}`,
          });
          setVisible(true);
          return;
        }
      } catch {
        // Silencioso si está sin conexión o timeout
      } finally {
        clearTimeout(timeoutId);
      }
    }

    void checkForApkUpdate();

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);

  const dismissUpdate = useCallback(async () => {
    setVisible(false);
    if (!updateInfo) return;
    try {
      await AsyncStorage.setItem(
        DISMISS_STORAGE_KEY,
        JSON.stringify({
          version: updateInfo.latestVersion,
          until: Date.now() + DISMISS_COOLDOWN_MS,
        }),
      );
    } catch {
      // ignore storage failure
    }
  }, [updateInfo]);

  const openDownload = useCallback(async () => {
    if (!updateInfo?.apkUrl) return;
    setVisible(false);
    await Linking.openURL(updateInfo.apkUrl);
  }, [updateInfo]);

  return {
    updateInfo,
    visible,
    dismissUpdate,
    openDownload,
  };
}
