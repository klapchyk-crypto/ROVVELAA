import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const outputDir = path.join(root, ".vercel", "output");
const buildConfigPath = path.join(outputDir, "config.json");
const funcDir = path.join(outputDir, "functions", "__server.func");
const vcConfigPath = path.join(funcDir, ".vc-config.json");
const staticDir = path.join(outputDir, "static");

function fail(message) {
  console.error(`[verify-vercel-output] ERROR: ${message}`);
  process.exit(1);
}

if (!existsSync(outputDir)) {
  fail(`Missing build output directory: ${outputDir}`);
}
if (!existsSync(buildConfigPath)) {
  fail(`Missing Build Output API v3 config: ${buildConfigPath}`);
}
if (!existsSync(staticDir)) {
  fail(`Missing static assets directory: ${staticDir}`);
}
if (!existsSync(vcConfigPath)) {
  fail(`Missing Vercel function config: ${vcConfigPath}`);
}

const buildConfig = JSON.parse(readFileSync(buildConfigPath, "utf8"));
if (buildConfig.version !== 3) {
  fail(`Expected Build Output API version 3, got ${String(buildConfig.version)}`);
}
const hasServerFallback =
  Array.isArray(buildConfig.routes) &&
  buildConfig.routes.some((route) => route && route.dest === "/__server");
if (!hasServerFallback) {
  fail(`Missing "/__server" fallback route in ${buildConfigPath}`);
}

const vcConfig = JSON.parse(readFileSync(vcConfigPath, "utf8"));
if (typeof vcConfig.handler !== "string" || vcConfig.handler.length === 0) {
  fail(`Invalid or missing "handler" in ${vcConfigPath}`);
}
if (vcConfig.launcherType !== "Nodejs") {
  fail(`Expected launcherType "Nodejs", got ${String(vcConfig.launcherType)}`);
}
if (typeof vcConfig.runtime !== "string" || !vcConfig.runtime.startsWith("nodejs")) {
  fail(`Expected Node.js runtime in ${vcConfigPath}, got ${String(vcConfig.runtime)}`);
}

const handlerPath = path.join(funcDir, vcConfig.handler);
if (!existsSync(handlerPath)) {
  fail(`Missing server handler entry referenced by .vc-config.json: ${handlerPath}`);
}

console.log(
  `[verify-vercel-output] OK: version=${buildConfig.version}, runtime=${vcConfig.runtime}, handler=${vcConfig.handler}`,
);
