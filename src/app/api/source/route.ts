import ts from "typescript";
import {
  sample,
  limit,
  supported,
  type Fact,
  type ModuleInfo,
} from "@/lib/defense";

function analyze(path: string, text: string): ModuleInfo {
  const root = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  const imports = new Set<string>();
  const facts: Fact[] = [];
  function visit(n: ts.Node) {
    function add(kind: Fact["kind"], label: string) {
      const line =
        root.getLineAndCharacterOfPosition(n.getStart(root)).line + 1;
      if (label && label.length <= 100 && facts.length < 300)
        facts.push({ line, kind, label, code: n.getText(root).slice(0, 350) });
    }
    if (ts.isIfStatement(n) || ts.isConditionalExpression(n))
      add(
        "guard",
        (ts.isIfStatement(n) ? n.expression : n.condition).getText(root),
      );
    if (ts.isFunctionDeclaration(n) || ts.isMethodDeclaration(n))
      add("function", n.name?.getText(root) ?? "default");
    if (ts.isVariableDeclaration(n) && n.initializer)
      add(
        ts.isArrowFunction(n.initializer) ||
          ts.isFunctionExpression(n.initializer)
          ? "function"
          : "value",
        n.name.getText(root),
      );
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) {
      if (n.moduleSpecifier && ts.isStringLiteral(n.moduleSpecifier)) {
        imports.add(n.moduleSpecifier.text);
        add("import", n.moduleSpecifier.text);
      }
    }
    if (ts.isCallExpression(n)) {
      const name = n.expression.getText(root);
      if (
        (name === "import" || name === "require") &&
        n.arguments.length &&
        ts.isStringLiteral(n.arguments[0])
      )
        imports.add(n.arguments[0].text);
      add("call", name);
    }
    ts.forEachChild(n, visit);
  }
  visit(root);
  return { path, text, imports: [...imports], facts };
}
const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (body?.sample === true)
    return Response.json({
      modules: Object.entries(sample).map(([path, text]) =>
        analyze(path, text),
      ),
    });
  const { owner, repo, path, sha } = body ?? {};
  if (
    ![owner, repo, path, sha].every((v) => typeof v === "string") ||
    !/^[-a-z0-9]+$/i.test(owner) ||
    !/^[-a-z0-9_.]+$/i.test(repo) ||
    /^\.{1,2}$/.test(repo) ||
    !supported(path) ||
    !/^([a-f0-9]{40}|[a-f0-9]{64})$/i.test(sha)
  )
    return fail("Select a JavaScript or TypeScript source file.");
  try {
    const r = await fetch(
      "https://api.github.com/repos/" +
        owner +
        "/" +
        repo +
        "/git/blobs/" +
        sha,
      {
        headers: { Accept: "application/vnd.github.raw+json" },
        redirect: "error",
        signal: AbortSignal.timeout(12000),
      },
    );
    if (!r.ok || !r.body)
      return fail(
        [403, 429].includes(r.status)
          ? "GitHub request limit reached. Try the sample or return later."
          : "GitHub could not load this file.",
        r.status >= 400 ? r.status : 502,
      );
    const reader = r.body.getReader();
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let bytes = 0,
      text = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.length;
      if (bytes > limit) {
        await reader.cancel();
        return fail("Choose a source file under 96 KB.", 413);
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    if (text.includes("\0")) return fail("Binary files cannot be previewed.");
    return Response.json({ module: analyze(path, text) });
  } catch {
    return fail("Could not analyze this file. Try a smaller UTF-8 file.", 502);
  }
}
