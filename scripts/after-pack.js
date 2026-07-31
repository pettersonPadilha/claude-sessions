"use strict";

const { rm } = require("node:fs/promises");
const path = require("node:path");
const { copyTree } = require("./copy-tree.js");

/**
 * Copia o servidor Next para resources/app-server.
 *
 * Por que aqui e nao em extraResources: o copiador do electron-builder filtra
 * node_modules, e sem ele o server.js nao acha o proprio Next.
 */
module.exports = async function afterPack(context) {
  const source = path.join(context.packager.projectDir, "build-server");
  const target = path.join(context.appOutDir, "resources", "app-server");

  await rm(target, { recursive: true, force: true });
  copyTree(source, target);

  console.log(`  • copiado servidor Next  target=${target}`);
};
