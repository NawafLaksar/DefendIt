"use client";

import { useMemo, useState } from "react";

import {
  Folder,
  FolderOpen,
  FileCode,
  FileText,
  ChevronRight,
  ChevronDown,
  Search,
  GitBranch,
} from "lucide-react";

import type {
  RepositoryFile,
  RepositoryTree,
} from "@/types/repository";

interface FileExplorerProps {
  tree: RepositoryTree;
}

export default function FileExplorer({
  tree,
}: FileExplorerProps) {

  const [expandedFolders, setExpandedFolders] =
    useState<Set<string>>(new Set());

  const [search, setSearch] = useState("");

  const [selectedFile, setSelectedFile] =
    useState<RepositoryFile | null>(null);

  const [visibleCount, setVisibleCount] = useState(200);

  function toggleFolder(path: string) {
    setExpandedFolders((previous) => {
      const updated = new Set(previous);

      if (updated.has(path)) {
        updated.delete(path);
      } else {
        updated.add(path);
      }

      return updated;
    });
  }

  function getFileIcon(file: RepositoryFile) {
    if (file.type === "tree") {
      return expandedFolders.has(file.path) ? (
        <FolderOpen
          size={18}
          className="text-yellow-400 shrink-0"
        />
      ) : (
        <Folder
          size={18}
          className="text-yellow-400 shrink-0"
        />
      );
    }

    if (file.type === "commit") {
      return (
        <GitBranch
          size={18}
          className="text-purple-400 shrink-0"
        />
      );
    }

    if (
      /\.(js|jsx|ts|tsx|py|java|cpp|c|html|css|php|go|rs)$/i.test(
        file.path
      )
    ) {
      return (
        <FileCode
          size={18}
          className="text-blue-400 shrink-0"
        />
      );
    }

    return (
      <FileText
        size={18}
        className="text-gray-400 shrink-0"
      />
    );
  }

  const childrenByFolder = useMemo(() => {
    const folders = new Map<string, RepositoryFile[]>();

    for (const file of tree.files) {
      const lastSlash = file.path.lastIndexOf("/");

      const parent =
        lastSlash === -1
          ? ""
          : file.path.slice(0, lastSlash);

      const children = folders.get(parent) ?? [];

      children.push(file);
      folders.set(parent, children);
    }

    for (const children of folders.values()) {
      children.sort((a, b) => {
        const folderOrder =
          Number(b.type === "tree") -
          Number(a.type === "tree");

        return folderOrder || a.path.localeCompare(b.path);
      });
    }

    return folders;
  }, [tree.files]);

  const visibleFiles = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (query) {
      return tree.files.filter((file) =>
        file.path.toLowerCase().includes(query)
      );
    }

    const result: RepositoryFile[] = [];

    function visit(folderPath: string) {
      const children = childrenByFolder.get(folderPath) ?? [];

      for (const file of children) {
        result.push(file);

        if (
          file.type === "tree" &&
          expandedFolders.has(file.path)
        ) {
          visit(file.path);
        }
      }
    }

    visit("");

    return result;
  }, [tree.files, search, expandedFolders, childrenByFolder]);

  return (
    <section className="mt-8 bg-gray-900 border border-gray-800 rounded-2xl p-6">

      <div className="flex items-center gap-3 mb-5">
        <FolderOpen
          className="text-purple-400"
          size={26}
        />

        <h2 className="text-xl font-bold">
          Repository Explorer
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-5">

        <div className="bg-gray-800 p-4 rounded-xl">
          <p className="text-sm text-gray-400">
            Files
          </p>

          <p className="text-2xl font-bold text-blue-400">
            {tree.totalFiles.toLocaleString()}
          </p>
        </div>

        <div className="bg-gray-800 p-4 rounded-xl">
          <p className="text-sm text-gray-400">
            Folders
          </p>

          <p className="text-2xl font-bold text-yellow-400">
            {tree.totalFolders.toLocaleString()}
          </p>
        </div>

      </div>

      {tree.truncated && (
        <p className="text-yellow-400 text-sm mb-4">
          GitHub returned a partial file tree. Counts reflect
          only the retrieved items.
        </p>
      )}

      <div className="relative mb-4">

        <Search
          size={18}
          className="absolute left-3 top-3.5 text-gray-400"
        />

        <input
          type="text"
          aria-label="Search repository files"
          placeholder="Search files and folders..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setVisibleCount(200);
          }}
          className="w-full bg-gray-950 border border-gray-700 rounded-xl py-3 pl-10 pr-4 outline-none focus:border-purple-500"
        />

      </div>

      <button
        type="button"
        onClick={() => {
          setExpandedFolders(new Set());
          setSearch("");
          setVisibleCount(200);
        }}
        className="text-sm text-purple-400 hover:underline mb-4 cursor-pointer"
      >
        Collapse all
      </button>

      <div className="max-h-96 overflow-auto bg-gray-950 rounded-xl p-3">

        {visibleFiles.length === 0 && (
          <p className="text-gray-500 p-4 text-center">
            No files found.
          </p>
        )}

        {visibleFiles.slice(0, visibleCount).map((file) => {
          const depth = file.path.split("/").length - 1;

          const fileName = file.path.split("/").pop();

          const isFolder = file.type === "tree";

          const isExpanded = expandedFolders.has(file.path);

          return (
            <button
              key={file.path}
              type="button"
              aria-expanded={
                isFolder ? isExpanded : undefined
              }
              title={file.path}
              onClick={() => {
                if (isFolder) {
                  if (search.trim()) {
                    const parts = file.path.split("/");

                    const folders = parts.map((_, index) =>
                      parts.slice(0, index + 1).join("/")
                    );

                    setExpandedFolders(new Set(folders));
                    setSearch("");
                  } else {
                    toggleFolder(file.path);
                  }
                } else {
                  setSelectedFile(file);
                }
              }}
              style={{
                paddingLeft: search.trim()
                  ? 8
                  : depth * 20 + 8,
              }}
              className={
                "flex items-center gap-2 py-2 pr-3 w-full text-left rounded-lg cursor-pointer transition-colors " +
                (selectedFile?.path === file.path
                  ? "bg-purple-900/50"
                  : "hover:bg-gray-800")
              }
            >

              {isFolder ? (
                isExpanded ? (
                  <ChevronDown
                    size={16}
                    className="shrink-0"
                  />
                ) : (
                  <ChevronRight
                    size={16}
                    className="shrink-0"
                  />
                )
              ) : (
                <span className="w-4 shrink-0" />
              )}

              {getFileIcon(file)}

              <span className="text-sm text-gray-200 break-all">
                {search.trim() ? file.path : fileName}
              </span>

            </button>
          );
        })}

        {visibleFiles.length > visibleCount && (
          <button
            type="button"
            onClick={() => setVisibleCount((count) => count + 200)}
            className="text-purple-400 p-3 cursor-pointer"
          >
            Load more
          </button>
        )}

      </div>

      {selectedFile && (
        <div className="mt-5 bg-gray-800 p-4 rounded-xl">

          <p className="text-sm text-gray-400 mb-2">
            Selected File
          </p>

          <p className="font-mono text-sm text-purple-300 break-all">
            {selectedFile.path}
          </p>

          <p className="text-sm text-gray-400 mt-2">
            Size:{" "}
            {selectedFile.size !== undefined
              ? `${(selectedFile.size / 1024).toFixed(2)} KB`
              : "Unknown"}
          </p>

        </div>
      )}

    </section>
  );
}