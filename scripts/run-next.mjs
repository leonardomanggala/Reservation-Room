import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const nextCli = path.join(projectRoot, "node_modules", "next", "dist", "bin", "next");
const wasmCompiler = path.join(projectRoot, "node_modules", "@next", "swc-wasm-nodejs");
const command = spawn(process.execPath, [nextCli, ...process.argv.slice(2)], {
  cwd: projectRoot,
  env: { ...process.env, NEXT_TEST_WASM_DIR: wasmCompiler },
  stdio: "inherit",
});

command.on("error", (error) => {
  console.error("Unable to start Next.js:", error.message);
  process.exitCode = 1;
});
command.on("exit", (code, signal) => {
  process.exitCode = signal ? 1 : (code ?? 1);
});
