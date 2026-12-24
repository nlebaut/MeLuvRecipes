import { expect, test } from "@playwright/test";
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);

test("unsafe build destinations fail before cleanup", async ({}, testInfo) => {
  const cwd = testInfo.outputPath("checkout");
  await fs.mkdir(path.join(cwd, "scripts"), { recursive: true });
  await fs.copyFile(new URL("../scripts/build-site.mjs", import.meta.url), path.join(cwd, "scripts/build-site.mjs"));

  const files = ["recipes/example.cook", "hugo/data/recipes/example.json", "hugo/static/search.json"];
  for (const file of files) {
    const target = path.join(cwd, file);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, "untouched");
  }

  const build = (...args) => run(process.execPath, ["scripts/build-site.mjs", ...args], { cwd });
  for (const destination of ["recipes", ".", "../other", "dist/../recipes"]) {
    await expect(build(destination)).rejects.toThrow("only supported output directory");
  }

  await fs.symlink("recipes", path.join(cwd, "dist"), "dir");
  await expect(build()).rejects.toThrow("symbolic link");
  await expect(build("dist")).rejects.toThrow("symbolic link");
  for (const file of files) {
    expect(await fs.readFile(path.join(cwd, file), "utf8")).toBe("untouched");
  }
});
