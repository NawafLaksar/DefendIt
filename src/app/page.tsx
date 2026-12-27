"use client";

import { useState } from "react";

import {
  FolderGit2,
  Star,
  GitFork,
  Code,
  Loader2,
  FolderOpen,
} from "lucide-react";

import type { Project } from "@/types/project";
import type { RepositoryTree } from "@/types/repository";

import FileExplorer from "@/components/architecture/FileExplorer";

export default function Home() {
  const [repoUrl, setRepoUrl] = useState("");

  const [project, setProject] =
    useState<Project | null>(null);

  const [tree, setTree] =
    useState<RepositoryTree | null>(null);

  const [loading, setLoading] = useState(false);

  const [treeLoading, setTreeLoading] =
    useState(false);

  const [error, setError] = useState("");

  const [treeError, setTreeError] = useState("");

  async function handleAnalyze() {
    if (!repoUrl.trim()) {
      setError("Please enter a GitHub repository URL.");
      return;
    }

    setLoading(true);
    setError("");
    setTreeError("");
    setProject(null);
    setTree(null);

    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          repoUrl: repoUrl.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Repository analysis failed."
        );
      }

      setProject(data.project);

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleExplore() {
    if (!project) return;

    setTreeLoading(true);
    setTreeError("");

    try {
      const response = await fetch("/api/tree", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          owner: project.owner,
          repo: project.name,
          branch: project.defaultBranch,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Failed to load repository files."
        );
      }

      setTree(data.tree);

    } catch (error) {
      setTreeError(
        error instanceof Error
          ? error.message
          : "Unable to load files."
      );
    } finally {
      setTreeLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-950 text-white flex flex-col items-center justify-center px-6 py-16">

      <div className="w-full max-w-3xl">

        <h1 className="text-6xl font-bold text-center text-purple-400">
          DefendIt
        </h1>

        <p className="text-center text-gray-400 mt-4 text-xl">
          You built it. But can you defend it?
        </p>

        <div className="flex flex-col sm:flex-row gap-3 mt-10">

          <input
            type="url"
            placeholder="Enter your GitHub repository URL"
            aria-label="GitHub repository URL"
            value={repoUrl}
            disabled={loading || treeLoading}
            onChange={(e) => {
              setRepoUrl(e.target.value);
              setProject(null);
              setTree(null);
              setError("");
              setTreeError("");
            }}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !loading &&
                !treeLoading
              ) {
                handleAnalyze();
              }
            }}
            className="flex-1 min-w-0 bg-gray-900 border border-gray-700 rounded-xl p-4 outline-none focus:border-purple-500"
          />

          <button
            onClick={handleAnalyze}
            disabled={loading || treeLoading}
            className="flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 px-6 py-4 rounded-xl cursor-pointer transition-colors"
          >
            {loading ? (
              <>
                <Loader2
                  size={20}
                  className="animate-spin"
                />
                Analyzing...
              </>
            ) : (
              <>
                <FolderGit2 size={20} />
                Analyze Repository
              </>
            )}
          </button>

        </div>

        {error && (
          <p
            role="alert"
            className="text-red-400 mt-5 text-center"
          >
            {error}
          </p>
        )}

        {project && (
          <section className="mt-10 bg-gray-900 border border-gray-800 rounded-2xl p-7">

            <p className="text-green-400 text-sm mb-4">
              ● Repository connected successfully
            </p>

            <h2 className="text-2xl font-bold break-all">
              {project.owner}/{project.name}
            </h2>

            <p className="text-gray-400 mt-3">
              {project.description ||
                "No description available."}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">

              <div className="bg-gray-800 p-4 rounded-xl">
                <Code className="text-blue-400 mb-2" />

                <p className="text-gray-400 text-sm">
                  Language
                </p>

                <p className="font-semibold">
                  {project.language || "Unknown"}
                </p>
              </div>

              <div className="bg-gray-800 p-4 rounded-xl">
                <Star className="text-yellow-400 mb-2" />

                <p className="text-gray-400 text-sm">
                  Stars
                </p>

                <p className="font-semibold">
                  {project.stars.toLocaleString()}
                </p>
              </div>

              <div className="bg-gray-800 p-4 rounded-xl">
                <GitFork className="text-purple-400 mb-2" />

                <p className="text-gray-400 text-sm">
                  Forks
                </p>

                <p className="font-semibold">
                  {project.forks.toLocaleString()}
                </p>
              </div>

            </div>

            <div className="mt-6 text-gray-400 space-y-2">

              <p>
                Default Branch: {project.defaultBranch}
              </p>

              <p>
                Repository Size:{" "}
                {(project.size / 1024).toFixed(2)} MB
              </p>

            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">

              <a
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-purple-400 hover:underline"
              >
                View on GitHub ↗
              </a>

              <button
                onClick={handleExplore}
                disabled={treeLoading || tree !== null}
                className="flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 px-5 py-3 rounded-xl cursor-pointer disabled:opacity-50"
              >
                {treeLoading ? (
                  <>
                    <Loader2
                      className="animate-spin"
                      size={18}
                    />
                    Loading Files...
                  </>
                ) : (
                  <>
                    <FolderOpen size={18} />
                    {tree ? "Files Loaded" : "Explore Files"}
                  </>
                )}
              </button>

            </div>

            {treeError && (
              <p
                role="alert"
                className="mt-4 text-red-400"
              >
                {treeError}
              </p>
            )}

          </section>
        )}

        {tree && <FileExplorer tree={tree} />}

      </div>

    </main>
  );
}