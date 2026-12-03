import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export interface YtDlpResult {
  title?: string;
  description?: string;
  uploader?: string;
  thumbnail?: string;
}

/**
 * Optional yt-dlp metadata extractor.
 * Invoked safely via execFile (never shell interpolation) and only after SSRF validation.
 */
export async function tryYtDlpMetadata(safeUrl: string): Promise<YtDlpResult | null> {
  const bin = process.env.YT_DLP_PATH?.trim() || 'yt-dlp';
  try {
    const { stdout } = await execFileAsync(
      bin,
      [
        '--dump-single-json',
        '--skip-download',
        '--no-playlist',
        '--no-warnings',
        '--socket-timeout',
        '8',
        safeUrl,
      ],
      {
        timeout: 14000,
        maxBuffer: 2 * 1024 * 1024,
      }
    );

    if (!stdout.trim()) return null;
    const parsed = JSON.parse(stdout) as Record<string, unknown>;
    return {
      title: typeof parsed.title === 'string' ? parsed.title : undefined,
      description: typeof parsed.description === 'string' ? parsed.description : undefined,
      uploader:
        typeof parsed.uploader === 'string'
          ? parsed.uploader
          : typeof parsed.channel === 'string'
            ? parsed.channel
            : undefined,
      thumbnail: typeof parsed.thumbnail === 'string' ? parsed.thumbnail : undefined,
    };
  } catch {
    // yt-dlp not installed or site rejected extraction — gracefully fall through
    return null;
  }
}
