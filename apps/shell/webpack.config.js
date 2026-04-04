const path = require("path");
const HtmlWebpackPlugin = require("html-webpack-plugin");
const webpack = require("webpack");
const { ModuleFederationPlugin } = webpack.container;
const {
  moduleFederationSharedReact,
} = require("@repo/config/webpack/module-federation");

const remotePublicUrl =
  process.env.REMOTE_PUBLIC_URL || "http://localhost:3001";

module.exports = (env, argv) => {
  const isDev = argv.mode !== "production";

  return {
    entry: "./src/index.tsx",
    mode: isDev ? "development" : "production",
    devtool: isDev ? "eval-source-map" : "source-map",
    output: {
      path: path.resolve(__dirname, "dist"),
      filename: "[name].[contenthash].js",
      publicPath: "/",
      clean: true,
    },
    resolve: {
      extensions: [".tsx", ".ts", ".js"],
      alias: {
        "@": path.resolve(__dirname, "../../packages/ui/src"),
      },
    },
    module: {
      rules: [
        {
          test: /\.tsx?$/,
          loader: "ts-loader",
          exclude: /node_modules\/(?!@repo\/)/,
          options: { transpileOnly: true },
        },
        {
          test: /\.css$/i,
          use: [
            "style-loader",
            {
              loader: "css-loader",
              options: {
                importLoaders: 1,
              },
            },
            {
              loader: "postcss-loader",
              options: {
                postcssOptions: {
                  config: path.resolve(
                    __dirname,
                    "../../packages/config/tailwind/postcss.config.cjs"
                  ),
                },
              },
            },
          ],
        },
      ],
    },
    plugins: [
      new ModuleFederationPlugin({
        name: "shell",
        remotes: {
          remote: `remote@${remotePublicUrl}/remoteEntry.js`,
        },
        shared: moduleFederationSharedReact(),
      }),
      new HtmlWebpackPlugin({
        template: "./public/index.html",
      }),
    ],
    devServer: {
      port: 3000,
      historyApiFallback: true,
      hot: true,
    },
  };
};
