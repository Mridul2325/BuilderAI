import test from "node:test";
import assert from "node:assert/strict";
import { ensureStylesheetImport } from "./sandpackUtils.js";

test("adds the global stylesheet import when the app has not imported it", () => {
    const files = {
        "/App.js": "export default function App() { return null; }",
        "/styles.css": "body { color: red; }",
    };

    const result = ensureStylesheetImport(files);

    assert.equal(result["/App.js"], "import './styles.css';\n" + files["/App.js"]);
    assert.equal(files["/App.js"].startsWith("import"), false);
});

test("does not duplicate an existing global stylesheet import", () => {
    const files = {
        "/App.js": `import './styles.css';\nexport default function App() { return null; }`,
        "/styles.css": "body { color: red; }",
    };

    assert.equal(ensureStylesheetImport(files), files);
});
