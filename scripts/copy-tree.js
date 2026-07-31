"use strict";

const { execFileSync } = require("node:child_process");
const { mkdirSync } = require("node:fs");

/**
 * Copia uma arvore preservando symlinks EXATAMENTE como estao.
 *
 * `fs.cp({ dereference: false })` reescreve link relativo como absoluto, o que
 * faria o pacote instalado apontar de volta para a pasta de build. `cp -a`
 * copia o alvo do link literalmente. Linux-only, como o resto do empacotamento.
 */
function copyTree(source, target) {
  mkdirSync(target, { recursive: true });
  execFileSync("cp", ["-a", `${source}/.`, target], { stdio: "inherit" });
}

module.exports = { copyTree };
