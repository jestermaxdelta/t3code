# GitHub branches for T3 Code (unofficial fork)

[T3 Code](https://github.com/pingdotgg/t3code) is an app by T3 Tools, Inc. that runs coding agents such as Claude Code and Codex on your own computer. This fork adds two things to it:

- **Open from GitHub.** Choose one of your repositories in a new chat and the app clones it for you.
- **A branch for every turn.** When the agent finishes a turn and files changed, the result is pushed to a new branch. Your default branch is not touched.

This fork is not made, endorsed or supported by T3 Tools, Inc. If you do not need these two features, [get the original](https://t3.codes/download).

[Get this fork](#get-this-fork) · [Use it](#use-it) · [Limits](#limits) · [Problems](#if-something-goes-wrong) · [About the original](#about-the-original)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./.github/readme/turns-dark.png">
  <img src="./.github/readme/turns-light.png" width="838" alt="A chat with two requests. After each answer a line says Pushed to, followed by the address of a new branch on GitHub.">
</picture>

<sub>The app's own screen with sample data. The second line was clicked to show the full address.</sub>

## Get this fork

There is no installer, so you build it from source. You need:

- [Git](https://git-scm.com/downloads) and [GitHub CLI](https://cli.github.com/) 2.81.0 or newer. Run `gh auth login`, choose HTTPS, and answer yes when it offers to sign in Git as well.
- One coding agent, installed and signed in. For [Claude Code](https://claude.com/product/claude-code) run `claude auth login`, for [Codex CLI](https://developers.openai.com/codex/cli) run `codex login`. [Other agents](./docs/user/install.md#providers) work too.

**1. Install [Vite+](https://viteplus.dev/guide/)**, the build tool. Let it manage Node.js, because this repository needs version 26.14.0. Then open a new terminal.

```bash
# macOS and Linux
curl -fsSL https://vite.plus | bash
```

```powershell
# Windows, in PowerShell
irm https://vite.plus/ps1 | iex
```

**2. Download and build.** `--depth 1` skips the old history, which makes the download about 150 MB instead of 1.8 GB.

```bash
git clone --depth 1 -c core.longpaths=true https://github.com/jestermaxdelta/t3code.git
cd t3code
vp i
vp run build:desktop
```

**3. Start it.**

```bash
node apps/server/dist/bin.mjs --base-dir "~/.t3-fork"
```

**4. Open the address after `pairingUrl:`** in the terminal. It works once and signs your browser in. Use it instead of the page that opens by itself, which asks for a code.

`--base-dir` gives the fork its own data folder. Without it, it uses the original app's folder and database in `~/.t3`.

To update, stop the server and run `git pull`, `vp i` and `vp run build:desktop`. Do not use `t3 update`, which installs the original.

## Use it

**1. Start a new chat and click Open from GitHub**, under the heading.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./.github/readme/new-chat-dark.png">
  <img src="./.github/readme/new-chat-light.png" width="700" alt="The new chat screen. Open from GitHub is a link between the heading and the message box.">
</picture>

**2. Choose a repository.** The list has the ones you can push to, most recently pushed first. A lock marks a private one. Search looks through the names already loaded, and **Load more** fetches the next page.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./.github/readme/picker-dark.png">
  <img src="./.github/readme/picker-light.png" width="480" alt="The Open from GitHub window with a search box and five sample repositories, three of them private.">
</picture>

The app clones the default branch into a new folder. Anything you already typed in the message box stays there.

**3. Send your request.** When the turn is done, a line starting with **Pushed to** appears in the chat. Click it to see the full address.

**4. Open a pull request on GitHub** from the newest branch when you are happy. Each branch builds on the one before, so the newest has everything:

```text
main                    not touched
└ turn-1-8c41d07ea2     request 1
  └ turn-2-f3917b60cd   requests 1, 2
```

Branch names start with `t3/` and the chat's id. A turn that changes no files makes no branch.

## Limits

- **Every file that Git does not ignore is pushed**, including new ones. Put secrets in `.gitignore` before you start.
- **Only the chat you opened from GitHub pushes.** Another thread in the same project does not, and neither do side chats or turns that were stopped or failed.
- **Nothing is cleaned up.** Branches stay on GitHub and clones stay in `~/.t3-fork/userdata/github-chats` until you delete them.
- **A push can start GitHub Actions** if your workflows run on every branch.
- **It works with github.com only**, and always starts from the default branch.
- **The phone apps and app.t3.codes do not have the button.** Use the page this server opens.
- **It is based on T3 Code 0.1.16** from 13 December 2026. Later changes to the original are not in it.

## If something goes wrong

| You see                                             | Do this                                                                                                                                                                                                             |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| An error instead of the repository list             | Run `gh auth status` on the computer that runs the server, and `gh auth login` if you are signed out. Then press **Retry**.                                                                                         |
| The clone fails, or "GitHub could not publish turn" | Git itself is not signed in. Run `gh auth setup-git`. A token saved in the app's settings covers the list, but not cloning and pushing. Your edits are still in the folder, and the next finished turn tries again. |
| "A T3 Code server is already running"               | Stop the other server, or start this one with a different `--base-dir`.                                                                                                                                             |
| No **Open from GitHub** link                        | You are in the original app, or your browser was paired without permission to change source control.                                                                                                                |

## About the original

Everything else here is T3 Code as T3 Tools wrote it. It drives the agents you are already signed in to: Claude Code, Codex, OpenCode, Grok Build, Antigravity, Kiro, Pi, Muse Code, fx and any [ACP](./docs/user/providers-acp.md) agent. Their guides also apply here:

- [Remote access from a phone or another machine](./docs/user/remote-access.md)
- [Permission modes](./docs/user/permission-modes.md)
- [Source control](./docs/user/source-control.md)
- [Connect outside agents over MCP](./docs/user/outside-agents.md)
- [FAQ](./docs/user/faq.md) and [all docs](./docs/README.md)
- [Development runbook](./docs/operations/00_development.md) and [architecture](./docs/internals/01_architecture.md)

<details>
<summary><strong>Install the original T3 Code instead</strong></summary>

These commands install the official app, without the two features above.

| Platform       | Command                                                              |
| -------------- | -------------------------------------------------------------------- |
| macOS          | `brew install --cask t3-code`                                        |
| Windows        | `winget install T3Tools.T3Code` or `scoop install extras/t3code`     |
| Arch Linux     | `yay -S t3code-bin`                                                  |
| Nix            | `nix profile add github:NixOS/nixpkgs/nixos-unstable#t3code`         |
| Debian, Ubuntu | `.deb` from [Releases](https://github.com/pingdotgg/t3code/releases) |

For Scoop, run `scoop bucket add extras` first. For the `t3` command alone, run `curl -fsSL https://t3.codes/install.sh | sh`, or `irm https://t3.codes/install.ps1 | iex` in PowerShell. To try it once without installing, run `npx t3@latest`. The phone apps are on the [App Store](https://apps.apple.com/us/app/t3-code-remote-claude-more/id6787819824) and [Google Play](https://play.google.com/store/apps/details?id=com.t3tools.t3code).

</details>

Please do not report problems with this fork to T3 Tools. If a bug also happens in the original app, read their [contribution rules](./CONTRIBUTING.md) first.

## License and trademarks

The source code is under the [MIT License](./LICENSE), copyright T3 Tools Inc.

The license does not cover the T3 Code name, wordmark, logos or application icons, which belong to T3 Tools, Inc. If you publish your own fork or build, use your own branding and make clear that it is unofficial. The full policy is in [TRADEMARK.md](./TRADEMARK.md).
