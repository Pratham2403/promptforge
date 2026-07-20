import typescriptEslint from "typescript-eslint";

export default [{
    files: ["**/*.ts"],
}, {
    plugins: {
        "@typescript-eslint": typescriptEslint.plugin,
    },

    languageOptions: {
        parser: typescriptEslint.parser,
        ecmaVersion: 2022,
        sourceType: "module",
    },

    rules: {
        "@typescript-eslint/naming-convention": ["warn", {
            selector: "import",
            format: ["camelCase", "PascalCase"],
        }],

        curly: "warn",
        eqeqeq: "warn",
        "no-throw-literal": "warn",
        semi: "warn",
    },
}, {
    files: ["src/core/**/*.ts"],
    plugins: {
        "@typescript-eslint": typescriptEslint.plugin,
    },
    rules: {
        "@typescript-eslint/no-restricted-imports": ["error", {
            paths: [{
                name: "vscode",
                message: "core/ must stay vscode-free — pure domain logic, unit-testable without an extension host (SRS §6.1/§10.4).",
            }],
        }],
    },
}];