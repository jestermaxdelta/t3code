# GitHub branches for T3 Code (unofficial fork)

[T3 Code](https://github.com/pingdotgg/t3code) is an app by T3 Tools, Inc. that runs coding agents such as Claude Code and Codex on your own computer. This fork lets you open one of your GitHub repositories from a new chat, and saves each step of the work there as its own branch.

> [!WARNING]
> **Pushing is automatic.** In a chat opened from GitHub, every finished turn that changed files is pushed to a new branch without asking you. New files are included unless Git ignores them. Files Git already tracks are included even if `.gitignore` lists them. On a public repository anyone can read the branch, and a push can start your GitHub Actions. Your default branch is not touched.

There is no installer. [Build it from source](#set-it-up) in four steps, or take the [source ZIP](https://github.com/jestermaxdelta/t3code/archive/refs/heads/main.zip), which needs the same build.

This fork is not made, endorsed or supported by T3 Tools, Inc. The [original app](https://t3.codes/download) has an installer, but not this feature.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./.github/readme/turns-dark.png">
  <img src="./.github/readme/turns-light.png" width="838" alt="A chat with two requests. After each answer a line says Pushed to, followed by the address of a new branch on GitHub.">
</picture>

<sub>The app's own screen with sample data.</sub>

## Set it up

You need:

- [Git](https://git-scm.com/downloads) and [GitHub CLI](https://cli.github.com/) 2.81.0 or newer. Run `gh auth login`, choose HTTPS, and say yes when it offers to sign in Git as well.
- A coding agent that is installed and signed in, for example [Claude Code](https://claude.com/product/claude-code) with `claude auth login` or [Codex CLI](https://developers.openai.com/codex/cli) with `codex login`. [Others work too](./docs/user/install.md#providers).

**1. Install [Vite+](https://viteplus.dev/guide/)**, the build tool, and let it manage Node.js. Then open a new terminal.

```bash
# macOS and Linux
curl -fsSL https://vite.plus | bash
```

```powershell
# Windows, in PowerShell
irm https://vite.plus/ps1 | iex
```

**2. Download and build.** `--depth 1` keeps the download near 150 MB. The full history is 1.8 GB.

```bash
git clone --depth 1 -c core.longpaths=true https://github.com/jestermaxdelta/t3code.git
cd t3code
vp i
vp run build:desktop
```

**3. Start it** with its own data folder, so it stays away from an original T3 Code on the same computer.

```bash
node apps/server/dist/bin.mjs --base-dir "~/.t3-fork"
```

**4. Open the address after `pairingUrl:`** in the terminal. It signs your browser in, once. The page that opens by itself only asks for a code.

To update, stop the server, run `git pull`, `vp i` and `vp run build:desktop`, then start it again. `t3 update` would install the original.

## Use it

1. Start a new chat and click **Open from GitHub**, under the heading.
2. Choose a repository. The app clones its default branch into a new folder.

   <picture>
     <source media="(prefers-color-scheme: dark)" srcset="./.github/readme/picker-dark.png">
     <img src="./.github/readme/picker-light.png" width="440" alt="The Open from GitHub window with a search box and five sample repositories, three of them private.">
   </picture>

3. Send your request. New chats start with **Full access**, so the agent runs commands without asking. You can [change that](./docs/user/permission-modes.md) under the message box.
4. Click a **Pushed to** line to see the whole address.
5. When you are happy, open a pull request on GitHub from the newest branch. It contains the earlier turns too.

Only that chat pushes. For another one, use **Open from GitHub** again.

## If something goes wrong

- **The clone fails, or "GitHub could not publish turn":** often Git is not signed in, so run `gh auth setup-git` first. A changed remote or a rejected push gives the same message. Your edits are still in the folder, and the next finished turn tries again.
- **"A T3 Code server is already running":** stop it, or use a different `--base-dir`.

The [guide](./docs/user/source-control.md#open-from-github-this-fork-only) covers branch names, cleaning up, limits and other problems.

## Credits and licence

Everything else is T3 Code 0.1.16 as T3 Tools wrote it, from 13 December 2026, and [its docs](./docs/README.md) apply here. Please do not report problems with this fork to them.

The code is under the [MIT License](./LICENSE), copyright T3 Tools Inc. The licence does not cover the T3 Code name, wordmark, logos or icons. If you publish your own fork, use your own branding: see [TRADEMARK.md](./TRADEMARK.md).
