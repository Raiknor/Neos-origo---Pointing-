export default [
  {
    files: ["public/**/*.js"],
    rules: {
      "no-implied-eval": "error",
      "no-restricted-properties": [
        "error",
        { property: "innerHTML" },
        { property: "outerHTML" },
        { property: "insertAdjacentHTML" },
        { object: "document", property: "write" },
      ],
    },
  },
  {
    files: ["*.js"],
    rules: {
      "no-new-func": "error",
      "no-throw-literal": "error",
      "no-return-assign": "error",
      "no-restricted-globals": ["error", "window", "document", "localStorage"],
    },
  },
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
