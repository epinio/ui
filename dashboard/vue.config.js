require("dotenv").config();
const config = require("@rancher/shell/vue.config"); // eslint-disable-line @typescript-eslint/no-var-requires
const fs = require("fs");
const { createProxyMiddleware } = require("http-proxy-middleware");

const epinioApi = process.env.EPINIO_API;
if (!epinioApi) throw new Error("EPINIO_API is not set");
const env = process.env.NODE_ENV || "development";

const epinioOpts = {
  target: epinioApi,
  secure: env === "production",      
  changeOrigin: true, 
};

const baseConfig = config(__dirname, {
  excludes: [],
  proxy: {
    "/wapi": { ...epinioOpts, ws: true },
  },
});

const shellSetup = baseConfig.devServer.setupMiddlewares;

const packageJson = fs.readFileSync("./package.json");
const version = JSON.parse(packageJson).version;

module.exports = {
  ...baseConfig,
  devServer: {
    ...baseConfig.devServer,
    setupMiddlewares(middlewares, devServer) {
      if (devServer?.app) {
        devServer.app.use("/api", createProxyMiddleware({ ...epinioOpts, ws: false }));
      }

      return shellSetup(middlewares, devServer);
    },
  },
  chainWebpack: (config) => {
    config.plugin("define").tap((args) => {
      args[0]["process.env"].UI_VERSION = JSON.stringify(version);
      return args;
    });
    config.module
      .rule("vue")
      .use("vue-loader")
      .tap((options) => ({
        ...options,
        compilerOptions: {
          ...(options.compilerOptions || {}),
          isCustomElement: (tag) => tag.startsWith("trailhand-"),
        },
      }));

    config.resolve.alias.set(
      '@codemirror/state',
      require.resolve('@codemirror/state')
    );
  },
};