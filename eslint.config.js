export default [
  {
    files: [
      "*.js",
      "scripts/*.mjs",
      "scripts/*.js",
      "tests/*.js",
      "public/**/*.js",
    ],
    rules: {
      "no-unreachable": "error",
      "no-dupe-keys": "error",
      "no-constant-binary-expression": "error",
      "no-unsafe-finally": "error",
      "no-async-promise-executor": "error",
      "no-eval": "error",
      "no-self-assign": "error",
      "no-unused-vars": ["error", { args: "none", caughtErrors: "none" }],
    },
  },
];
