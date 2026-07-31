#!/usr/bin/env node
/**
 * Monta build-server/ com o servidor Next pronto para entrar no pacote.
 *
 * Motivos de existir:
 * - `next build` com output standalone deixa .next/static e public de fora;
 * - com pnpm o node_modules do standalone e uma arvore de symlinks relativos
 *   (`next -> .pnpm/next@x/node_modules/next`) que precisa ser copiada como
 *   esta: resolver os links tira o next de dentro do .pnpm e ele deixa de
 *   achar as proprias dependencias (`Cannot find module '@swc/helpers/...'`).
 */
import { access, rm } from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { copyTree } = require("./copy-tree.js");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const target = path.join(root, "build-server");

async function exists(candidate) {
  try {
    await access(candidate);
    return true;
  } catch {
    return false;
  }
}

const standalone = path.join(root, ".next", "standalone");
if (!(await exists(standalone))) {
  console.error("[prepare-server] rode `next build` antes");
  process.exit(1);
}

await rm(target, { recursive: true, force: true });
copyTree(standalone, target);
copyTree(path.join(root, ".next", "static"), path.join(target, ".next", "static"));

const publicDir = path.join(root, "public");
if (await exists(publicDir)) {
  copyTree(publicDir, path.join(target, "public"));
}

console.log(`[prepare-server] pronto em ${target}`);
