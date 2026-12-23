import globals from "globals"
import pluginJs from "@eslint/js"
import pluginReact from "eslint-plugin-react"
import pluginReactHooks from "eslint-plugin-react-hooks"
import pluginUnusedImports from "eslint-plugin-unused-imports"

export default [
    {
        ignores: [
            "dist/**/*",
            "node_modules/**/*",
            "gbp-products/**/*",
            ".agents/**/*",
            ".agent/**/*",
        ],
    },
    {
        files: [
            "src/**/*.{js,mjs,cjs,jsx}",
        ],
        ...pluginJs.configs.recommended,
        ...pluginReact.configs.flat.recommended,
        languageOptions: {
            globals: globals.browser,
            parserOptions: {
                ecmaVersion: 2022,
                sourceType: "module",
                ecmaFeatures: {
                    jsx: true,
                },
            },
        },
        settings: {
            react: {
                version: "detect",
            },
        },
        plugins: {
            react: pluginReact,
            "react-hooks": pluginReactHooks,
            "unused-imports": pluginUnusedImports,
        },
        rules: {
            ...pluginJs.configs.recommended.rules,
            ...pluginReact.configs.flat.recommended.rules,
            "semi": ["error", "never"],
            "no-unused-vars": "off",
            "react/jsx-uses-vars": "error",
            "react/jsx-uses-react": "error",
            "unused-imports/no-unused-imports": "error",
            "unused-imports/no-unused-vars": [
                "warn",
                {
                    vars: "all",
                    varsIgnorePattern: "^_",
                    args: "after-used",
                    argsIgnorePattern: "^_",
                },
            ],
            "react/prop-types": "off",
            "react/react-in-jsx-scope": "off",
            "react/no-unescaped-entities": "off",
            "react/no-unknown-property": [
                "error",
                { ignore: ["cmdk-input-wrapper", "toast-close"] },
            ],
            "react-hooks/rules-of-hooks": "error",
            "react-hooks/exhaustive-deps": "warn",
        },
    },
    {
        files: [
            "src/lib/novostoyApi.js",
            "vite.config.js",
            "scripts/**/*.{js,mjs}",
        ],
        languageOptions: {
            globals: {
                ...globals.browser,
                ...globals.node,
            },
        },
    },
]
