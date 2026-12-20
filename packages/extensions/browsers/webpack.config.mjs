import CopyPlugin from 'copy-webpack-plugin';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const isProduction = process.env.NODE_ENV === 'production';
const mode = isProduction ? 'production' : 'development';

export default {
  mode,
  devtool: isProduction ? 'source-map' : false,
  entry: {
    background: './src/entries/background.ts',
    content: './src/entries/content.ts',
    offscreen: './src/entries/offscreen.ts',
    popup: './src/entries/popup.ts'
  },
  output: {
    path: path.resolve(root, 'dist/open-snap'),
    filename: '[name].js',
    clean: true
  },
  resolve: {
    extensions: ['.ts', '.js']
  },
  module: {
    rules: [
      {
        test: /\.ts$/,
        loader: 'ts-loader',
        exclude: /node_modules/,
        options: {
          transpileOnly: true
        }
      }
    ]
  },
  plugins: [
    new CopyPlugin({
      patterns: [
        {
          from: 'public',
          to: '.'
        }
      ]
    })
  ]
};
