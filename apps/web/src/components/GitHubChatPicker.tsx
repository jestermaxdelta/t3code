import { useNavigate } from "@tanstack/react-router";
import { scopeProjectRef } from "@t3tools/client-runtime/environment";
import { thrownErrorMessage } from "@t3tools/client-runtime/errors";
import { squashAtomCommandFailure } from "@t3tools/client-runtime/state/runtime";
import {
  AuthOrchestrationOperateScope,
  AuthSourceControlWriteScope,
  type EnvironmentId,
  type GitHubChatRepositories,
} from "@t3tools/contracts";
import { T, useGT } from "gt-react";
import { LockIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { type DraftId, useComposerDraftStore } from "~/composerDraftStore";
import { m } from "~/i18n/messages";
import { seedDraftModelSelection } from "~/lib/seedDraftModelSelection";
import { newDraftId, newProjectId, newThreadId } from "~/lib/utils";
import { projectEnvironment } from "~/state/projects";
import { useEnvironmentScope } from "~/state/session";
import { sourceControlEnvironment } from "~/state/sourceControl";
import { useAtomCommand } from "~/state/use-atom-command";
import { GitHubIcon } from "./Icons";
import { Button, InlineButton } from "./ui/button";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "./ui/dialog";
import { Input } from "./ui/input";

interface Props {
  readonly environmentId: EnvironmentId | null;
  readonly draftId?: DraftId | null;
  readonly onOpenChange?: ((open: boolean) => void) | undefined;
}

export function GitHubChatPicker({ environmentId, draftId, onOpenChange }: Props) {
  const canWrite = useEnvironmentScope(environmentId, AuthSourceControlWriteScope);
  const canOperate = useEnvironmentScope(environmentId, AuthOrchestrationOperateScope);
  if (!environmentId || !canWrite || !canOperate) return null;
  return (
    <Picker
      key={environmentId + ":" + (draftId ?? "")}
      environmentId={environmentId}
      onOpenChange={onOpenChange}
      draftId={draftId ?? null}
    />
  );
}

function Picker({
  environmentId,
  draftId,
  onOpenChange,
}: {
  onOpenChange: Props["onOpenChange"];
  environmentId: EnvironmentId;
  draftId: DraftId | null;
}) {
  const gt = useGT();
  const navigate = useNavigate();
  const list = useAtomCommand(sourceControlEnvironment.gitHubChatRepositories, {
    reportFailure: false,
  });
  const clone = useAtomCommand(sourceControlEnvironment.openGitHubChat, { reportFailure: false });
  const create = useAtomCommand(projectEnvironment.create, { reportFailure: false });
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [repos, setRepos] = useState<GitHubChatRepositories["repositories"]>([]);
  const [more, setMore] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [opening, setOpening] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- cancel the pending GitHub RPC when the draft unmounts.
  useEffect(() => () => request.current?.abort(), []);

  const load = async (page: number) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError(null);
    const result = await list({ environmentId, input: { page } }, { signal: controller.signal });
    if (controller.signal.aborted) return;
    setLoading(false);
    if (result._tag === "Failure") {
      setMore(page);
      setError(
        thrownErrorMessage(squashAtomCommandFailure(result), m) ??
          gt`Sign in to GitHub in Settings and try again.`,
      );
      return;
    }
    setRepos((current) => {
      const byName = new Map(current.map((repo) => [repo.name, repo]));
      for (const repo of result.value.repositories) byName.set(repo.name, repo);
      return Array.from(byName.values());
    });
    setMore(result.value.hasMore ? page + 1 : null);
  };

  const changeOpen = (next: boolean) => {
    request.current?.abort();
    setOpen(next);
    onOpenChange?.(next);
    setQuery("");
    setError(null);
    setOpening(null);
    setRepos([]);
    setMore(null);
    if (next) void load(1);
  };

  const select = async (repository: string) => {
    if (opening) return;
    const store = useComposerDraftStore.getState();
    const session = draftId ? store.getDraftSession(draftId) : null;
    if (draftId && (!session || session.promotedTo)) return;
    const threadId = session?.threadId ?? newThreadId();
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const { signal } = controller;
    setLoading(false);
    setOpening(repository);
    setError(null);
    const checkout = await clone({ environmentId, input: { repository, threadId } }, { signal });
    if (signal.aborted) return;
    if (checkout._tag === "Failure") {
      setError(thrownErrorMessage(squashAtomCommandFailure(checkout), m) ?? gt`Clone failed`);
      setOpening(null);
      return;
    }
    const projectId = newProjectId();
    const created = await create(
      {
        environmentId,
        input: {
          projectId,
          title: repository,
          workspaceRoot: checkout.value.cwd,
          createWorkspaceRootIfMissing: false,
          defaultModelSelection: null,
        },
      },
      { signal },
    );
    if (signal.aborted) return;
    if (created._tag === "Failure") {
      setError(
        thrownErrorMessage(squashAtomCommandFailure(created), m) ?? gt`Failed to add project`,
      );
      setOpening(null);
      return;
    }
    const current = draftId ? store.getDraftSession(draftId) : null;
    if (draftId) changeOpen(false);
    if (
      draftId &&
      (current?.threadId !== threadId ||
        current.promotedTo ||
        current.projectId !== session?.projectId ||
        current.environmentId !== environmentId)
    )
      return;
    const target = draftId ?? newDraftId();
    const ref = scopeProjectRef(environmentId, projectId);
    store.setProjectDraftThreadId(ref, target, {
      threadId,
      branch: checkout.value.branch,
      worktreePath: null,
      checkoutPullRequest: null,
      envMode: "local",
      startFromOrigin: false,
      workspaceExplicit: true,
      environmentSelection: "manual",
      loadBalancedEnvironmentId: null,
    });
    seedDraftModelSelection(target, ref);
    if (!draftId) {
      await navigate({ to: "/draft/$draftId", params: { draftId: target }, replace: true });
      changeOpen(false);
    }
  };

  const filtered = repos.filter((repo) =>
    repo.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <InlineButton tone="muted" className="pointer-events-auto" onClick={() => changeOpen(true)}>
        <GitHubIcon className="mr-1 size-4" />
        <T>Open from GitHub</T>
      </InlineButton>
      <Dialog open={open} onOpenChange={changeOpen}>
        <DialogPopup>
          <DialogHeader>
            <DialogTitle>
              <T>Open from GitHub</T>
            </DialogTitle>
            <DialogDescription>
              <T>
                Each completed turn with changes pushes to a new branch. Your default branch stays
                untouched.
              </T>
            </DialogDescription>
          </DialogHeader>
          <DialogPanel>
            {opening ? (
              <p
                role="status"
                className="break-all text-sm"
              >{gt`Cloning ${{ repository: opening }}…`}</p>
            ) : (
              <>
                <Input
                  aria-label={gt`Search repositories`}
                  placeholder={gt`Search repositories`}
                  value={query}
                  onChange={(event) => setQuery(event.currentTarget.value)}
                />
                <div className="flex max-h-[45dvh] flex-col gap-1 overflow-y-auto">
                  {filtered.map((repo) => (
                    <Button key={repo.name} variant="ghost" onClick={() => void select(repo.name)}>
                      <span className="flex-1 truncate text-left" dir="ltr">
                        {repo.name}
                      </span>
                      {repo.private ? (
                        <LockIcon
                          aria-label={gt`Private`}
                          className="size-3.5 text-muted-foreground"
                        />
                      ) : null}
                    </Button>
                  ))}
                  {loading ? (
                    <p
                      role="status"
                      className="p-2 text-sm text-muted-foreground"
                    >{gt`Loading repositories...`}</p>
                  ) : null}
                  {!loading && !error && filtered.length === 0 ? (
                    <p className="p-2 text-sm text-muted-foreground">
                      <T>No repositories match</T>
                    </p>
                  ) : null}
                  {error ? (
                    <p role="alert" className="break-words p-2 text-destructive-foreground text-sm">
                      {error}
                    </p>
                  ) : null}
                  {!loading && more !== null ? (
                    <Button variant="outline" size="sm" onClick={() => void load(more)}>
                      {error ? gt`Retry` : gt`Load more`}
                    </Button>
                  ) : null}
                </div>
              </>
            )}
          </DialogPanel>
        </DialogPopup>
      </Dialog>
    </>
  );
}
