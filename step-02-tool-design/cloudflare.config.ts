import { bindings } from "cf/config";

export default {
  worker: {
    name: "learn-mcp-step-02",
    entrypoint: "src/index.ts",
    compatibilityDate: "2026-12-25",
    env: {
      NOTES: bindings.kv({ id: "f93b3604d9b34a8790b70b9175409a94" }),
    },
  },
};
