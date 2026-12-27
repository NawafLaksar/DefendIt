"use client";
import { useState } from "react";
import {
  ArrowRight,
  Braces,
  ChevronRight,
  GitBranch,
  Layers,
  Sun,
  Moon,
  Terminal,
  ArrowLeft,
  FileCode2,
} from "lucide-react";
import FileExplorer from "@/components/architecture/FileExplorer";
import type { Project } from "@/types/project";
import type { RepositoryTree, RepositoryFile } from "@/types/repository";
import {
  supported,
  dependencies,
  affected,
  limit,
  type ModuleInfo,
} from "@/lib/defense";
import Practice from "@/components/Practice";
import Account from "@/components/Account";

async function post(url: string, body: unknown) {
  const res = await fetch("/api/" + url, {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(22000),
  });
  const result = await res.json();
  if (!res.ok) throw Error(result.error || "Request failed");
  return result;
}
type Lab = {
  project: Project | null;
  tree: RepositoryTree;
  modules: ModuleInfo[];
};
const rank = (path: string) =>
  (/test|spec|config|\.stories\./i.test(path) ? 10 : 0) +
  (/^(src\/)?(app\/)?(page|index|main|app)\./i.test(path) ? 0 : 1);
function loadFile(project: Project, file: RepositoryFile): Promise<ModuleInfo> {
  return post("source", {
    owner: project.owner,
    repo: project.name,
    path: file.path,
    sha: file.sha,
  }).then((r) => r.module);
}
export default function Home() {
  const [light, theme] = useState(false);
  const [url, edit] = useState("");
  const [busy, wait] = useState("");
  const [error, warn] = useState("");
  const [lab, open] = useState<Lab | null>(null);
  const [user, identify] = useState("guest");
  async function start(demo: boolean) {
    warn("");
    wait("Loading project…");
    try {
      if (demo) {
        const { modules }: { modules: ModuleInfo[] } = await post("source", {
          sample: true,
        });
        open({
          project: null,
          modules,
          tree: {
            files: modules.map((m) => ({
              path: m.path,
              sha: m.path,
              type: "blob",
              size: m.text.length,
            })),
            totalFiles: modules.length,
            totalFolders: 0,
            truncated: false,
            treeSha: "sample",
          },
        });
      } else {
        const { project }: { project: Project } = await post("projects", {
          repoUrl: url,
        });
        const { tree }: { tree: RepositoryTree } = await post("tree", {
          owner: project.owner,
          repo: project.name,
          branch: project.defaultBranch,
        });
        const candidates = tree.files
          .filter(
            (f) =>
              f.type === "blob" &&
              supported(f.path) &&
              f.size !== 0 &&
              (f.size ?? 0) <= limit,
          )
          .sort((a, b) => rank(a.path) - rank(b.path));
        if (!candidates.length)
          throw Error(
            "No supported JS or TS source files under 96 KB. Try another project.",
          );
        const modules: ModuleInfo[] = [];
        let reason = "";
        for (let i = 0; i < Math.min(8, candidates.length); i += 4) {
          wait(
            "Mapping source files · " +
              (i + 1) +
              "–" +
              Math.min(i + 4, candidates.length) +
              " of " +
              Math.min(candidates.length, 8),
          );
          const group = await Promise.allSettled(
            candidates.slice(i, i + 4).map((f) => loadFile(project, f)),
          );
          for (const item of group)
            if (item.status === "fulfilled") modules.push(item.value);
            else reason = item.reason.message;
        }
        if (!modules.length)
          throw Error(reason || "No source files available.");
        modules.sort(
          (a, b) => Number(!a.facts.length) - Number(!b.facts.length),
        );
        open({ project, tree, modules });
      }
    } catch (e) {
      warn(e instanceof Error ? e.message : "Could not open project.");
    } finally {
      wait("");
    }
  }
  return (
    <div className={light ? "shell light" : "shell"}>
      <header>
        <div className="wrap row between">
          <div className="brand row">
            <Terminal size={24} />
            DefendIt
          </div>
          <div className="row">
            <Account identify={identify} />
            <button
              className="icon"
              aria-label="Toggle theme"
              onClick={() => theme(!light)}
            >
              {light ? <Moon /> : <Sun />}
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {lab ? (
          <Workspace lab={lab} user={user} leave={() => open(null)} />
        ) : (
          <>
            <div className="landing">
              <div>
                <div className="eyebrow">
                  <i /> PROJECT DEFENSE LAB
                </div>
                <h1>
                  You built it.
                  <br />
                  Can you <em>defend it?</em>
                </h1>
                <p className="intro">
                  Trace your code, defend a decision and fix a broken line.
                  Practice with your own GitHub project or try a sample.
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    start(false);
                  }}
                >
                  <label htmlFor="repo">Public GitHub repository</label>
                  <div className="repo row">
                    <GitBranch size={18} />
                    <input
                      id="repo"
                      autoComplete="off"
                      required
                      placeholder="https://github.com/owner/project"
                      value={url}
                      onChange={(e) => edit(e.target.value)}
                    />
                    <button className="primary" disabled={!!busy}>
                      Analyze <ArrowRight size={17} />
                    </button>
                  </div>
                </form>
                <div className="row sub">
                  <span>JavaScript & TypeScript</span>
                  <button
                    disabled={!!busy}
                    onClick={() =>
                      edit("https://github.com/NawafLaksar/DefendIt")
                    }
                  >
                    Use DefendIt repo
                  </button>
                </div>
                {error && <p role="alert">{error}</p>}
                {busy && <p role="status">{busy}</p>}
              </div>
              <div className="preview panel">
                <div className="row between">
                  <span className="row">
                    <Layers size={20} /> CourtConnect
                  </span>
                  <small>SAMPLE</small>
                </div>
                <div className="flow">
                  <span>checkout.ts</span>↓<strong>booking.ts</strong>↓
                  <div className="row">
                    <span>pricing.ts</span>
                    <span>reservations.ts</span>
                  </div>
                </div>
                <div className="snippet">
                  <code>if (isTaken(court, hour))</code>
                  <br />
                  <code> return &apos;Unavailable&apos;;</code>
                </div>
                <p>What happens if two players book the same court?</p>
                <button
                  disabled={!!busy}
                  className="primary"
                  onClick={() => start(true)}
                >
                  Try sample defense <ArrowRight size={18} />
                </button>
              </div>
            </div>
            <div className="steps">
              {[
                "Map dependencies",
                "Prove it with code",
                "Review your gaps",
              ].map((s, i) => (
                <div key={s}>
                  <small>0{i + 1}</small> {s}
                </div>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function Workspace({
  lab,
  user,
  leave,
}: {
  lab: Lab;
  user: string;
  leave: () => void;
}) {
  const [files, save] = useState(lab.modules);
  const [path, select] = useState(files[0].path);
  const [busy, wait] = useState("");
  const [error, warn] = useState("");
  const [practice, train] = useState(false);
  const [simulate, toggle] = useState(false);
  const { project, tree } = lab;
  const file = files.find((f) => f.path === path)!;
  const paths = new Set(
    tree.files
      .filter((f) => supported(f.path) && f.type === "blob")
      .map((f) => f.path),
  );
  const graph = new Map(files.map((f) => [f.path, dependencies(f, paths)]));
  const direct = files
    .filter((f) => graph.get(f.path)?.includes(path))
    .map((f) => f.path);
  const impact = affected(path, graph);
  const targets = graph.get(path)!;
  async function choose(f: RepositoryFile) {
    if (busy) return;
    warn("");
    if (!files.some((m) => m.path === f.path)) {
      if (!project || !paths.has(f.path) || (f.size ?? 0) > limit)
        return warn("Choose a JS or TS source file up to 96 KB.");
      wait(f.path);
      try {
        const next = await loadFile(project, f);
        save((prev) => [...prev, next]);
      } catch (e) {
        warn(e instanceof Error ? e.message : "Load failed");
        return;
      } finally {
        wait("");
      }
    }
    select(f.path);
    toggle(false);
  }
  function nodes(list: string[]) {
    return (
      <div className="nodes">
        {list.length ? (
          list.map((p) => (
            <button
              key={p}
              disabled={!!busy}
              onClick={() => choose(tree.files.find((f) => f.path === p)!)}
            >
              {p}
              <ChevronRight size={14} />
            </button>
          ))
        ) : (
          <small>None mapped</small>
        )}
      </div>
    );
  }
  const name = project ? project.owner + "/" + project.name : "CourtConnect";
  if (practice)
    return (
      <Practice
        demo={!project}
        file={file}
        user={user}
        name={name}
        back={() => train(false)}
      />
    );
  return (
    <>
      <div className="toolbar row between">
        <button onClick={leave}>
          <ArrowLeft /> Projects
        </button>
        <small>
          {project?.defaultBranch ?? "Sample"} · {files.length} / {paths.size}{" "}
          source files analyzed
        </small>
      </div>
      <div className="row between title">
        <div>
          <h2>{name}</h2>
          <p>
            {project?.description ??
              (project
                ? "Public repository"
                : "Court booking service · TypeScript")}
          </p>
          {project && (
            <a href={project.url} target="_blank" rel="noreferrer">
              {project.language} · {project.stars} stars · {project.forks} forks
              ↗
            </a>
          )}
        </div>
        <button
          className="primary"
          disabled={!!busy || !file.facts.length}
          onClick={() => {
            train(true);
            window.scrollTo(0, 0);
          }}
        >
          Start defense <ArrowRight />
        </button>
      </div>
      <div className="workspace">
        <aside>
          <FileExplorer
            tree={tree}
            selectedFile={tree.files.find((f) => f.path === path)}
            onOpen={choose}
          />
          {error && <p role="alert">{error}</p>}
          <div className="panel mt-4">
            <h3>Languages</h3>
            {Object.entries(
              [...paths].reduce<Record<string, number>>((acc, p) => {
                const lang = /\.([cm]?ts)x?$/i.test(p)
                  ? "TypeScript"
                  : "JavaScript";
                acc[lang] = (acc[lang] ?? 0) + 1;
                return acc;
              }, {}),
            ).map(([k, v]) => (
              <div className="row between" key={k}>
                {k}
                <small>{v} files</small>
              </div>
            ))}
            <p>
              {tree.totalFiles} files · {tree.totalFolders} folders
            </p>
          </div>
        </aside>
        <div className="stack">
          <div className="panel">
            <div className="row between">
              <h3 className="row">
                <GitBranch /> Dependency map
              </h3>
              <button className="outline" onClick={() => toggle(!simulate)}>
                {simulate ? "Restore file" : "What if I remove it?"}
              </button>
            </div>
            <div className="map">
              <div>
                <small>Imported by</small>
                {nodes(direct)}
              </div>
              <span>→</span>
              <strong className={simulate ? "removed" : ""}>{path}</strong>
              <span>→</span>
              <div>
                <small>Imports</small>
                {nodes(targets)}
              </div>
            </div>
            {simulate ? (
              <div role="status">
                Removing {path} could affect {impact.length} other mapped files
                ({direct.length} direct). {impact.join(", ")}
              </div>
            ) : (
              <p>
                Open a node to trace its imports. Only analyzed files contribute
                outgoing links. Unresolved aliases and dynamic paths may be
                missing.
              </p>
            )}
          </div>
          {busy && <p role="status">Reading {busy}…</p>}
          <div className="panel">
            <h3 className="row">
              <FileCode2 />
              {path}
            </h3>
            <p>
              <Braces size={16} className="inline" />{" "}
              {file.facts.filter((f) => f.kind === "function").length} functions
              · {file.facts.filter((f) => f.kind === "guard").length} decisions
              · {file.imports.length} imports
            </p>
            {!file.facts.length && (
              <p>No practice targets here. Select another file.</p>
            )}
            <pre key={path}>
              {file.text.split("\n").map((line, i) => (
                <div key={i}>
                  <b>{i + 1}</b>
                  {line}
                </div>
              ))}
            </pre>
          </div>
        </div>
      </div>
    </>
  );
}
