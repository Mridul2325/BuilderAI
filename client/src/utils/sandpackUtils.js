// Scans source files to detect npm dependencies from import statements
export function detectDependencies(files) {
    const deps = {};
    if (!files) return deps;

    const allCode = Object.values(files).join("\n");
    const filePaths = Object.keys(files);

    const isLocalFileOrFolder = (pkgName) => {
        const name = pkgName.startsWith("@/") ? pkgName.substring(2) : pkgName;
        return (
            pkgName.startsWith("@/") ||
            pkgName === "@" ||
            filePaths.some(p => 
                p === `/${name}` || 
                p.startsWith(`/${name}/`) || 
                p.replace(/\.[^/.]+$/, "") === `/${name}`
            )
        );
    };

    const importRegex = /from\s+['"]([^./][^'"]*)['"]/g;
    let match;
    while ((match = importRegex.exec(allCode)) !== null) {
        const rawImport = match[1];

        // Scoped packages like @scope/package, normal packages like package
        const pkg = rawImport.startsWith("@") && !rawImport.startsWith("@/")
            ? rawImport.split("/").slice(0, 2).join("/")
            : rawImport.split("/")[0];

        // Skip react (included in template), react-dom, and local modules
        if (pkg !== "react" && pkg !== "react-dom" && !isLocalFileOrFolder(pkg)) {
            deps[pkg] = "latest";
        }
    }
    return deps;
}

export function ensureStylesheetImport(files) {
    if (!files || typeof files !== "object" || !files["/styles.css"]) {
        return files;
    }

    const appPath = Object.prototype.hasOwnProperty.call(files, "/App.js")
        ? "/App.js"
        : Object.prototype.hasOwnProperty.call(files, "App.js")
            ? "App.js"
            : null;
    if (!appPath) return files;

    const appEntry = files[appPath];
    const appCode = typeof appEntry === "string" ? appEntry : appEntry?.content;
    if (typeof appCode !== "string") return files;

    const stylesheetImport = /\bimport\s+(?:[^'"]+\s+from\s+)?['"](?:\.\/|\/)?styles\.css['"]/;
    if (stylesheetImport.test(appCode)) return files;

    const updatedAppCode = `import './styles.css';\n${appCode}`;
    return {
        ...files,
        [appPath]: typeof appEntry === "string"
            ? updatedAppCode
            : { ...appEntry, content: updatedAppCode },
    };
}
