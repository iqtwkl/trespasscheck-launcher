# TrespassCheck launcher

A small, open launcher for the TrespassCheck CLI. It downloads the engine binary for your operating system, checks it against a pinned SHA-256, and runs it. The engine itself is closed source; this package is the part you can read.

Early development: version 0.1.0 is a pre-release. It is not on npm yet, so run it from this repository as shown below.

## Download

**With npx (recommended).** Nothing to download by hand: the first command fetches the binary for your system, checks it, and keeps it in a cache. Needs Node.js 18.17 or newer and Git.

```bash
npx github:iqtwkl/trespasscheck-launcher --version
```

**By hand, without Node.js.** Get the file for your system from the [v0.1.0 release](https://github.com/iqtwkl/trespasscheck-launcher/releases/tag/v0.1.0):

| System | File |
|---|---|
| Linux x64 | [trespasscheck-linux-x64](https://github.com/iqtwkl/trespasscheck-launcher/releases/download/v0.1.0/trespasscheck-linux-x64) |
| macOS, Apple silicon | [trespasscheck-darwin-arm64](https://github.com/iqtwkl/trespasscheck-launcher/releases/download/v0.1.0/trespasscheck-darwin-arm64) |
| Windows x64 | [trespasscheck-win32-x64.exe](https://github.com/iqtwkl/trespasscheck-launcher/releases/download/v0.1.0/trespasscheck-win32-x64.exe) |

Linux (on macOS, use the `darwin-arm64` file and `shasum -a 256`):

```bash
curl -fL -o trespasscheck https://github.com/iqtwkl/trespasscheck-launcher/releases/download/v0.1.0/trespasscheck-linux-x64
sha256sum trespasscheck
chmod +x trespasscheck
./trespasscheck --version
```

Windows PowerShell:

```powershell
Invoke-WebRequest -OutFile trespasscheck.exe https://github.com/iqtwkl/trespasscheck-launcher/releases/download/v0.1.0/trespasscheck-win32-x64.exe
Get-FileHash trespasscheck.exe
.\trespasscheck.exe --version
```

Compare the hash with the `sha256` for your system in [release.json](release.json) before you run the file. The binaries are not signed by Apple or Microsoft yet, so your system may show a warning.

With a file you downloaded by hand, write `./trespasscheck` (or `.\trespasscheck.exe`) wherever the guides say `npx github:iqtwkl/trespasscheck-launcher`.

## Use

```bash
npx github:iqtwkl/trespasscheck-launcher init
npx github:iqtwkl/trespasscheck-launcher scan --live --no-repo
```

New here? Follow the guide in [English](GETTING-STARTED.md) or [Bahasa Indonesia](GETTING-STARTED.id.md).

Arguments, output and exit code come straight from the engine. The launcher prints its own messages to stderr only, so `--json` output on stdout stays clean for CI.

Supported: Linux x64, macOS arm64, Windows x64.

## What it does

1. Picks the file for your OS and CPU.
2. Looks for it in the cache. A cached file is hashed on every run and re-downloaded if it does not match.
3. Otherwise downloads `<baseUrl>/v<version>/<file>` to a temporary file, hashes it while it streams, and moves it into place only if the hash matches `release.json`.
4. Runs it and passes the exit code through.

The hashes live in `release.json`, inside the npm package, not on the download server. A compromised download server can serve a file, but not one the launcher accepts.

## Trust

- No install scripts and no dependencies.
- Downloads use HTTPS only; plain HTTP is accepted for loopback addresses (used by the tests).
- Files over 200 MB are refused.
- The launcher sends nothing except the download request for the binary.

## Settings

| Variable | Purpose |
|---|---|
| `TRESPASSCHECK_CACHE` | Cache folder. Defaults to the same folder the engine uses: `~/.cache/trespasscheck`, `~/Library/Caches/trespasscheck`, or `%LOCALAPPDATA%\trespasscheck`. |
| `TRESPASSCHECK_RELEASE_URL` | Download address instead of the one in `release.json`. The checksum is still enforced. |

## Making a release

Put the three binaries in one folder with these names, then write `release.json`:

```
trespasscheck-linux-x64
trespasscheck-darwin-arm64
trespasscheck-win32-x64.exe
```

```bash
node scripts/make-release.mjs <folder> <version> <base-url>
```

Upload the binaries to `<base-url>/v<version>/`, then publish the package. Set `version` in `package.json` to match. Update the version in the download links above.

## Development

```bash
npm test
```

The tests run the launcher against a local HTTP server with a stub binary. They cover the first download, the cache, a wrong checksum, a tampered cache file, refused plain HTTP, an unreachable server, and the absence of install scripts. They need a POSIX shell for the stub, so the download tests are skipped on Windows.
