import { bindings } from "cf/config";

export default {
  worker: {
    name: "learn-mcp-step-03",
    entrypoint: "src/index.ts",
    compatibilityDate: "2026-12-25",
    env: {
      NOTES: bindings.kv({ id: "17e5a14fe5f94d37a46b42d6e3fa6d9d" }),
    },
  },
};
