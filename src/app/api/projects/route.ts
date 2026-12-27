import { NextResponse } from "next/server";
import { getRepository } from "@/services/github.service";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const repoUrl = body?.repoUrl;

    if (typeof repoUrl !== "string" || !repoUrl.trim()) {
      return NextResponse.json(
        { error: "Repository URL is required." },
        { status: 400 }
      );
    }

    const pattern =
      /^https:\/\/github\.com\/([a-zA-Z0-9-]+)\/([a-zA-Z0-9_.-]+)\/?$/i;

    const match = repoUrl.trim().match(pattern);

    if (!match) {
      return NextResponse.json(
        { error: "Invalid GitHub repository URL." },
        { status: 400 }
      );
    }

    const owner = match[1];
    const repo = match[2].replace(/\.git$/i, "");

    if (!repo || repo === "." || repo === "..") {
      return NextResponse.json(
        { error: "Invalid repository name." },
        { status: 400 }
      );
    }

    const project = await getRepository(owner, repo);

    return NextResponse.json({
      success: true,
      project,
    });

  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Invalid JSON request." },
        { status: 400 }
      );
    }

    const message =
      error instanceof Error
        ? error.message
        : "Something went wrong.";

    const status =
      message === "Repository not found or private."
        ? 404
        : message === "GitHub request limit or access restriction."
          ? 429
          : 502;

    return NextResponse.json(
      { error: message },
      { status }
    );
  }
}
