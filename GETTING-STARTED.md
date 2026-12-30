# Getting started

[Bahasa Indonesia](GETTING-STARTED.id.md)

TrespassCheck answers one question: **can one user of your app read another user's data?** It logs in as two test users, opens the same records as each of them and as a visitor without login, and reports who could read what.

## Before you start

- Node.js 18.17 or newer and Git, on Linux x64, macOS on Apple silicon, or Windows x64.
- Your app running locally or on staging, with dummy data. Only test apps you own or are authorized to test.
- An OpenAPI 3 or Swagger 2 description of your API, as a file or an address such as `/docs-json`.
- Two test accounts with the same role. **Give each account some data of its own**, such as one order each. Without data there is nothing to compare, and the check is reported as not tested.
- Use the permissions of an ordinary user for both accounts. An account that is allowed to see everything, such as an admin or supervisor, makes normal access look like a leak.

Apart from login, only GET requests are sent. A GET that changes something in your app will still do so: list it under `skip`.

## 1. Create the config

```bash
npx github:iqtwkl/trespasscheck-launcher init
```

Open `trespasscheck.toml` and set:

| Setting | What to enter |
|---|---|
| `base_url` | Address of your API, such as `http://localhost:3000` |
| `openapi` | File, or path on your API, of the OpenAPI description |
| `[login]` `path`, `body` | Login address and the fields it expects |
| `token_path` | Where the token is in the login response. Remove the line if your app uses session cookies |
| `allowed_hosts` | Needed only when the app is not on localhost |

## 2. Set the test accounts

Usernames and passwords are read from environment variables, never from the config file.

macOS and Linux:

```bash
export VA_USER_A='first@example.test' VA_PASS_A='...'
export VA_USER_B='second@example.test' VA_PASS_B='...'
```

Windows PowerShell:

```powershell
$env:VA_USER_A='first@example.test'; $env:VA_PASS_A='...'
$env:VA_USER_B='second@example.test'; $env:VA_PASS_B='...'
```

## 3. Run the test

```bash
npx github:iqtwkl/trespasscheck-launcher scan --live --no-repo --html report.html --output trespasscheck-report.json
```

Open `report.html` in a browser.

| Result | Meaning |
|---|---|
| Confirmed | The response proves the problem |
| Needs review | Something looks wrong, but only you know if it is intended |
| Not tested | It could not be checked. This is not a pass |

A clean report does not prove that your app is secure.

## 4. Say what is private

When the second user can read a record of the first, the tool may ask whether that is intended. Answer in the config, then scan again:

```toml
[rules]
private = ["/orders/{id}"]   # only the owner may read this
shared = ["/boards/{id}"]    # every user may read this
```

A leak on a private endpoint is then reported as confirmed.

## 5. Fix and test again

```bash
npx github:iqtwkl/trespasscheck-launcher retest <finding id>
```

The id is next to each finding, such as `VA-1.2-9028551f`. It says `FIXED`, `STILL PRESENT` or `COULD NOT TEST`.

## Scan the source code too

```bash
npx github:iqtwkl/trespasscheck-launcher scan
```

This looks for secrets, vulnerable and malicious packages, and hidden instructions in AI rule files. **The first run needs downloads:** about 220 MB, plus 226 MB for npm projects. Unpacked, they take about 2 GB of disk space. You see the list and the sizes first, and nothing is downloaded until you answer `y`. If you say no, the scan still runs and reports the checks that need them as not tested.

The data is updated at most once a day, and you are asked again each time. Add `--download` to allow downloads without a question, for example in CI, or `--offline` to never download.

## Trial and license

Everything works for 14 days from your first scan. After that, `scan` and `retest` need a license. To buy one, write to iqtwkl@gmail.com. You receive a license file; install it with:

```bash
npx github:iqtwkl/trespasscheck-launcher license install my.license
npx github:iqtwkl/trespasscheck-launcher license status
```

## Privacy

Your code, test accounts and results stay on your computer. There is no telemetry and no account. Downloads go to the sources of the scanning tools and their data.

## When something goes wrong

| Message | What to do |
|---|---|
| `environment variable VA_PASS_A is not set` | Repeat step 2 in the same terminal window |
| `the 14-day trial is over` | Buy a license from iqtwkl@gmail.com and install it |
| Exit code 3 | Nothing could be tested. Check that the app runs and that `openapi` points to the right place |
