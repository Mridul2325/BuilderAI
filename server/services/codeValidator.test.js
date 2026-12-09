import test from "node:test";
import assert from "node:assert/strict";
import { validateAndFixCode } from "./codeValidator.js";

test("URL-encodes quotes and whitespace in inline SVG data URLs", () => {
    const code = `import React from 'react';\n<div className="bg-[url('data:image/svg+xml,%3Csvg width="60" height="60"%3E')]"></div>`;

    const result = validateAndFixCode(code, "/components/About.js");

    assert.equal(
        result.code,
        `import React from 'react';\n<div className="bg-[url('data:image/svg+xml,%3Csvg%20width=%2260%22%20height=%2260%22%3E')]"></div>\n`,
    );
    assert.ok(result.warnings.some((warning) => warning.includes("URL-encoded")));
});

test("leaves already encoded SVG data URLs unchanged", () => {
    const code = `import React from 'react';\n<div className="bg-[url('data:image/svg+xml,%3Csvg%20width=%2260%22%3E')]"></div>`;

    const result = validateAndFixCode(code, "/components/About.js");

    assert.equal(result.code, `${code}\n`);
    assert.equal(result.warnings.length, 0);
});
