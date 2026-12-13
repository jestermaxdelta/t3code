import {
  GitHubChatRepositoryName,
  type OrchestrationV2Checkpoint,
  type ThreadId,
} from "@t3tools/contracts";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import * as ServerConfig from "../config.ts";
import * as GitVcsDriver from "../vcs/GitVcsDriver.ts";

export const validChatRepository = Schema.is(GitHubChatRepositoryName);
export const githubChatHead = "refs/t3-github-chat/last-push";
export const validChatId = (id: string) => /^[a-zA-Z0-9-]{1,80}$/.test(id);

interface Publication {
  readonly cwd: string;
  readonly threadId: ThreadId;
  readonly checkpoint: Pick<OrchestrationV2Checkpoint, "ref" | "ordinalWithinScope" | "status">;
}

interface Notice {
  readonly level: "info" | "warning";
  readonly message: string;
}

export class GitHubChatPublisher extends Context.Reference<
  (input: Publication) => Effect.Effect<Notice | undefined>
>("t3/sourceControl/GitHubChatPublisher", { defaultValue: () => () => Effect.undefined }) {}

export const makePublisher = Effect.gen(function* () {
  const git = yield* GitVcsDriver.GitVcsDriver;
  const path = yield* Path.Path;
  const { stateDir } = yield* ServerConfig.ServerConfig;
  const root = path.join(stateDir, "github-chats");

  return Effect.fn("GitHubChat.publish")(function* ({ cwd, threadId, checkpoint }: Publication) {
    if (!cwd.startsWith(root + path.sep) || !validChatId(threadId)) return;
    const [folder, owner, repo, ...extra] = path.relative(root, cwd).split(path.sep);
    if (
      folder?.slice(0, folder.lastIndexOf("-")) !== threadId ||
      !owner ||
      !repo ||
      extra.length > 0
    )
      return;
    const repository = `${owner}/${repo}`;
    if (!validChatRepository(repository)) return;
    const failure: Notice = {
      level: "warning",
      message: `GitHub could not publish turn ${checkpoint.ordinalWithinScope} to ${repository}. Your edits remain in the workspace. Check Git access and push manually or retry in the next turn.`,
    };
    if (checkpoint.status !== "ready") return failure;
    const command = (args: string[], allowNonZeroExit = false) =>
      git
        .execute({
          operation: "GitHubChat.publish",
          cwd,
          args,
          allowNonZeroExit,
          timeoutMs: 60_000,
        })
        .pipe(Effect.map((result) => result.stdout.trim()));

    const publish = Effect.gen(function* () {
      const remote = yield* command(["remote", "get-url", "--push", "origin"]);
      if (
        remote !== `https://github.com/${repository}.git` &&
        remote !== `git@github.com:${repository}.git`
      )
        return failure;
      // Publish only the captured tree. Checkpoint commits have private parents and metadata.
      const tree = yield* command(["rev-parse", "--verify", `${checkpoint.ref}^{tree}`]);
      const parent = yield* command(["rev-parse", "--verify", "--quiet", githubChatHead], true);
      if (parent && tree === (yield* command(["rev-parse", `${parent}^{tree}`]))) return;
      if (!parent && !(yield* command(["ls-tree", "--name-only", tree]))) return;
      const branch = `t3/${folder}/turn-${checkpoint.ordinalWithinScope}-${tree.slice(0, 10)}`;
      const ref = `refs/heads/${branch}`;
      const commit = yield* command([
        "-c",
        "user.name=T3 Code",
        "-c",
        "user.email=t3-code@users.noreply.github.com",
        "commit-tree",
        tree,
        ...(parent ? ["-p", parent] : []),
        "-m",
        `GitHub chat turn ${checkpoint.ordinalWithinScope}`,
      ]);
      yield* command(["update-ref", ref, commit]);
      // An empty expected value only allows creation, even if another writer won the race.
      yield* command([
        "push",
        "--no-follow-tags",
        `--force-with-lease=${ref}:`,
        "--",
        remote,
        `${commit}:${ref}`,
      ]);
      yield* command(["update-ref", githubChatHead, commit, parent]);
      yield* git.invalidateRefs(cwd);
      return {
        level: "info" as const,
        message: `Pushed to https://github.com/${repository}/tree/${branch}`,
      };
    });
    return yield* publish.pipe(Effect.orElseSucceed(() => failure));
  });
});

export const layer = Layer.effect(GitHubChatPublisher, makePublisher);
