# TrespassCheck

**Find out if one user of your app can read another user's data.**

TrespassCheck is a command-line security check for web apps and APIs, made for developers who build with AI tools and want proof before they launch. It logs in to your running app as two test users, opens the same records as each of them and as a visitor without login, and reports who could read what. It can also scan your source code for common mistakes.

It uses fixed rules, not AI, and it runs on your computer.

> Early development: version 0.1.1 is a pre-release. It is not on npm yet, so run it from this repository as shown below.

## What it checks

| Area | Running app (`scan --live`) | Source code (`scan`) |
|---|---|---|
| Access control | Pages and data open without login, one user reading another user's data, ordinary users opening admin functions | |
| Sessions | Session cookies without `HttpOnly`, `Secure` or `SameSite` | |
| Data exposure | Sensitive fields in responses, error messages that reveal internals | |
| Configuration | Unsafe CORS, missing security headers, open API docs in production, no HTTPS | |
| Secrets | AI provider keys sent to the browser | Secrets in code and Git history, credentials in Git remotes, exposed `.env` files |
| Dependencies | | Known vulnerabilities, known malicious packages, missing lockfile |
| Hidden risks | | Addresses your code sends data to, hidden instructions in AI rule files |

Each finding is **confirmed** (the response or file proves it) or **needs review** (only you know if it is intended). Everything that could not be checked is listed as **not tested**.

### What it does not check

Version 0.1.1 automates 20 of the 43 controls in its checklist. Among others, it does not test for:

- users changing or deleting other users' data (it only reads),
- SQL injection, script injection and file uploads,
- login attempt limits and password storage,
- business logic, such as a user setting their own price.

A clean report does not prove that your app is secure, and it does not replace a review by a security specialist.

## Is it safe to run?

- **It only reads.** Apart from login, it sends only GET requests. If a GET in your app changes something, that change still happens, so use a local or staging app with dummy data and list such addresses under `skip`.
- **It stays on your app.** It calls only localhost and the hosts you list in `allowed_hosts`, and does not follow redirects.
- **Your data stays with you.** Your code, test accounts and results are not uploaded. There is no telemetry and no sign-up. The source code scan downloads Gitleaks, Trivy and lists of known bad packages from their own sources, after asking you.
- **Passwords are not stored.** They are read from environment variables, not from the config file.
- **Keep the report private.** It describes the weak spots of your app.

Only test apps you own or have permission to test.

The scanner itself is closed source. This repository holds the launcher: the small, open part that downloads the scanner and checks it against a pinned SHA-256 before running it.

## Download

**With npx (recommended).** Nothing to download by hand: the first command fetches the binary for your system, checks it, and keeps it in a cache. Needs Node.js 18.17 or newer and Git.

```bash
npx github:iqtwkl/trespasscheck-launcher --version
```

**By hand, without Node.js.** Get the file for your system from the [v0.1.1 release](https://github.com/iqtwkl/trespasscheck-launcher/releases/tag/v0.1.1):

| System | File |
|---|---|
| Linux x64 | [trespasscheck-linux-x64](https://github.com/iqtwkl/trespasscheck-launcher/releases/download/v0.1.1/trespasscheck-linux-x64) |
| macOS, Apple silicon | [trespasscheck-darwin-arm64](https://github.com/iqtwkl/trespasscheck-launcher/releases/download/v0.1.1/trespasscheck-darwin-arm64) |
| Windows x64 | [trespasscheck-win32-x64.exe](https://github.com/iqtwkl/trespasscheck-launcher/releases/download/v0.1.1/trespasscheck-win32-x64.exe) |

Linux (on macOS, use the `darwin-arm64` file and `shasum -a 256`):

```bash
curl -fL -o trespasscheck https://github.com/iqtwkl/trespasscheck-launcher/releases/download/v0.1.1/trespasscheck-linux-x64
sha256sum trespasscheck
chmod +x trespasscheck
./trespasscheck --version
```

Windows PowerShell:

```powershell
Invoke-WebRequest -OutFile trespasscheck.exe https://github.com/iqtwkl/trespasscheck-launcher/releases/download/v0.1.1/trespasscheck-win32-x64.exe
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

The second command tests your running app and downloads nothing more. To check your source code, run this in your project folder:

```bash
npx github:iqtwkl/trespasscheck-launcher scan
```

The first time, it asks before downloading about 220 MB, plus 226 MB for npm projects (about 2 GB on disk). If you say no, it runs without the checks that need the downloads. `--offline` never downloads and never asks; `--download` allows it without asking, for example in CI.

New here? Follow the guide in [English](GETTING-STARTED.md) or [Bahasa Indonesia](GETTING-STARTED.id.md).

Arguments, output and exit code come straight from the engine. The launcher prints its own messages to stderr only, so `--json` output on stdout stays clean for CI.

Supported: Linux x64, macOS arm64, Windows x64.

## Trial and license

Everything works for 14 days from your first scan. After that, `scan` and `retest` need a license. To buy one, write to iqtwkl@gmail.com.

## What the launcher does

1. Picks the file for your OS and CPU.
2. Looks for it in the cache. A cached file is hashed on every run and re-downloaded if it does not match.
3. Otherwise downloads `<baseUrl>/v<version>/<file>` to a temporary file, hashes it while it streams, and moves it into place only if the hash matches `release.json`.
4. Runs it and passes the exit code through.

The hashes live in `release.json`, inside the npm package, not on the download server. A compromised download server can serve a file, but not one the launcher accepts.

## Launcher safety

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

Upload the binaries and `THIRD-PARTY-LICENSES.txt` to `<base-url>/v<version>/`, then publish the package. Set `version` in `package.json` to match. Update the version in the download links above.

## Development

```bash
npm test
```

The tests run the launcher against a local HTTP server with a stub binary. They cover the first download, the cache, a wrong checksum, a tampered cache file, refused plain HTTP, an unreachable server, and the absence of install scripts. They need a POSIX shell for the stub, so the download tests are skipped on Windows.

## Licenses

- **This launcher** is open source under the [MIT License](LICENSE).
- **The scanner binary** is not covered by that license. It is proprietary: free for the 14-day trial, then under a paid license.
- **Open source components** in the scanner keep their own licenses, listed in [THIRD-PARTY-LICENSES.txt](https://github.com/iqtwkl/trespasscheck-launcher/releases/download/v0.1.1/THIRD-PARTY-LICENSES.txt).
