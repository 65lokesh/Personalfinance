import { spawn } from "node:child_process";

const python = () => ({
  name: "python-llm",
  configureServer(server) {
    const child = spawn("python3", ["llm.py"], { stdio: "inherit" });
    child.on("error", e => console.error("Could not start llm.py:", e.message));
    const stop = () => child.kill();
    server.httpServer?.once("close", stop);
    process.once("exit", stop);
  }
});

export default { plugins: [python()], server: { proxy: { "/gemini": "http://127.0.0.1:8000" } } };
