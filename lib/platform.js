const SUPPORTED = {
  'linux-x64': 'vibe-audit-linux-x64',
  'darwin-arm64': 'vibe-audit-darwin-arm64',
  'win32-x64': 'vibe-audit-win32-x64.exe',
};

export function currentPlatform(platform = process.platform, arch = process.arch) {
  const key = `${platform}-${arch}`;
  const file = SUPPORTED[key];
  if (!file) {
    const list = Object.keys(SUPPORTED).join(', ');
    throw new Error(`${key} is not supported yet. Supported: ${list}.`);
  }
  return { key, file };
}

export function cacheRoot(env = process.env, platform = process.platform) {
  const set = (name) => (env[name] ? env[name] : undefined);
  if (set('VIBE_AUDIT_CACHE')) return env.VIBE_AUDIT_CACHE;
  const base =
    platform === 'win32'
      ? set('LOCALAPPDATA')
      : platform === 'darwin'
        ? set('HOME') && `${env.HOME}/Library/Caches`
        : set('XDG_CACHE_HOME') ?? (set('HOME') && `${env.HOME}/.cache`);
  if (!base) throw new Error('no cache folder found; set VIBE_AUDIT_CACHE');
  return `${base}${platform === 'win32' ? '\\' : '/'}vibe-audit`;
}
