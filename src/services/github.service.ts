export async function getRepository(
  owner: string,
  repo: string
) {
  const response = await fetch(
    `https://api.github.com/repos/${owner}/${repo}`,
    {
      headers: {
        Accept: "application/vnd.github+json",
      },
      cache: "no-store",
    }
  );

  if (response.status === 404) {
    throw new Error("Repository not found or private.");
  }

  if (response.status === 403 || response.status === 429) {
    throw new Error("GitHub request limit or access restriction.");
  }

  if (!response.ok) {
    throw new Error("Failed to fetch repository.");
  }

  const data = await response.json();

  return {
    name: data.name,
    owner: data.owner.login,
    description: data.description,
    language: data.language,
    stars: data.stargazers_count,
    forks: data.forks_count,
    size: data.size,
    url: data.html_url,
    defaultBranch: data.default_branch,
  };
}