const SUPPORTED = {
  'linux-x64': 'trespasscheck-linux-x64',
  'darwin-arm64': 'trespasscheck-darwin-arm64',
  'win32-x64': 'trespasscheck-win32-x64.exe',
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
  if (set('TRESPASSCHECK_CACHE')) return env.TRESPASSCHECK_CACHE;
  const base =
    platform === 'win32'
      ? set('LOCALAPPDATA')
      : platform === 'darwin'
        ? set('HOME') && `${env.HOME}/Library/Caches`
        : set('XDG_CACHE_HOME') ?? (set('HOME') && `${env.HOME}/.cache`);
  if (!base) throw new Error('no cache folder found; set TRESPASSCHECK_CACHE');
  return `${base}${platform === 'win32' ? '\\' : '/'}trespasscheck`;
}
