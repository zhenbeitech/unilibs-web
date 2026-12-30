import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
    server: { deps: { inline: [/antd/] } },
  },
  resolve: { dedupe: ["react", "react-dom", "antd", "@ant-design/icons"] },
});
