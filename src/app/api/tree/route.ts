import { NextResponse } from "next/server";
import type {
  RepositoryFile,
  RepositoryTree,
} from "@/types/repository";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const owner = body?.owner;
    const repo = body?.repo;
    const branch = body?.branch;

    if (
      typeof owner !== "string" ||
      typeof repo !== "string" ||
      typeof branch !== "string" ||
      !owner ||
      !repo ||
      !branch
    ) {
      return NextResponse.json(
        { error: "Missing repository information." },
        { status: 400 }
      );
    }

    if (
      !/^[a-zA-Z0-9-]+$/.test(owner) ||
      !/^[a-zA-Z0-9_.-]+$/.test(repo) ||
      repo === "." ||
      repo === ".." ||
      branch === "." ||
      branch === ".."
    ) {
      return NextResponse.json(
        { error: "Invalid repository information." },
        { status: 400 }
      );
    }

    const url =
      `https://api.github.com/repos/${owner}/${repo}` +
      `/git/trees/${encodeURIComponent(branch)}?recursive=1`;

    const response = await fetch(url, {
      headers: {
        Accept: "application/vnd.github+json",
      },
      cache: "no-store",
    });

    if (response.status === 404) {
      return NextResponse.json(
        { error: "Repository or branch not found." },
        { status: 404 }
      );
    }

    if (response.status === 409) {
      return NextResponse.json(
        { error: "The repository is empty." },
        { status: 409 }
      );
    }

    if (
      response.status === 403 ||
      response.status === 429
    ) {
      return NextResponse.json(
        { error: "GitHub rate limit or access restriction." },
        { status: response.status }
      );
    }

    if (!response.ok) {
      return NextResponse.json(
        { error: "Failed to retrieve repository files." },
        { status: 502 }
      );
    }

    const data = await response.json();

    if (!Array.isArray(data.tree)) {
      return NextResponse.json(
        { error: "Invalid response from GitHub." },
        { status: 502 }
      );
    }

    const files: RepositoryFile[] = data.tree.map(
      (item: RepositoryFile) => ({
        path: item.path,
        type: item.type,
        sha: item.sha,
        size: item.size,
      })
    );

    const result: RepositoryTree = {
      files,
      totalFiles: files.filter(
        (file) => file.type === "blob"
      ).length,

      totalFolders: files.filter(
        (file) => file.type === "tree"
      ).length,

      truncated: Boolean(data.truncated),
      treeSha: data.sha,
    };

    return NextResponse.json({
      success: true,
      tree: result,
    });

  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Invalid JSON request." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Unable to retrieve repository structure." },
      { status: 502 }
    );
  }
}