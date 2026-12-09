import React, { useEffect, useMemo, useRef, useState } from 'react'
import { SandpackCodeEditor, SandpackLayout, SandpackPreview, SandpackProvider, useSandpack } from '@codesandbox/sandpack-react'
import { detectDependencies, ensureStylesheetImport } from '../utils/sandpackUtils'
import { useAppContext } from '../context/AppContext';
import SandpackErrorMonitor from './SandpackErrorMonitor';

// Watches for file edits inside Sandpack editor and syncs active tab
function SandpackFileWatcher ({ activeFile }){
    const { sandpack } = useSandpack();
    const { files, openFile } = sandpack;
    const { activeProject, updateProjectFiles } = useAppContext()

    const activeProjectRef = useRef(activeProject)
    useEffect(()=>{
        activeProjectRef.current = activeProject;
    },[activeProject])

    useEffect(()=>{
        if(activeFile && files[activeFile] && sandpack.activeFile !== activeFile){
            openFile(activeFile);
        }
    },[activeFile, files, openFile, sandpack.activeFile])

    useEffect(()=>{
        const project = activeProjectRef.current;
        if(!project) return;
        const updatedFiles = {};
        let hasChanges = false;

        for(const [path , fileObj] of Object.entries(files)){
            const fileCode = fileObj.code;
            updatedFiles[path] = fileCode;
            const originalContent = typeof project.files[path] === "string" ? project.files[path] : project.files[path]?.content;
            if(originalContent !== undefined && originalContent !== fileCode){
                hasChanges = true;
            }
        }

        if(hasChanges){
            updateProjectFiles(updatedFiles)
        }

    }, [files, updateProjectFiles])
    return null;
}

const PreviewPanel = ({project, activeFile, showCode}) => {

    const [showErrorOverlay, setShowErrorOverlay] = useState(true)

    // Let Sandpack own live edits; feed it persisted files only on project/version changes.
    const filesWithStylesheet = useMemo(()=>ensureStylesheetImport(project.files), [project.files])
    const sandpackFiles = useMemo(()=>{
        const spFiles = {};
        for(const [path, content] of Object.entries(filesWithStylesheet)){
            const fileCode = typeof content === "string" ? content : content?.content || "";
            spFiles[path] = {
                code: fileCode,
            }
        }
        return spFiles;
    },[filesWithStylesheet])

    // Detect dependencies from imports in the persisted project files.
    const dependencies = useMemo(()=>{
        return detectDependencies(project.files);
    },[project.files])

  return (
    <div className='h-full w-full'>
        <SandpackProvider key = {`${project._id}-${project.version}`} template='react'
        files={sandpackFiles}
        customSetup={{dependencies}}
        options={{
            externalResources: [
                "https://cdn.tailwindcss.com",
                "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css",
            ],
            classes: {
                "sp-wrapper": "sp-wrapper",
                "sp-layout": "sp-layout",
                "sp-preview": "sp-preview",
            },
            logLevel: 0,
        }} 
        theme={{
            colors: {
                surface1: "#ffffff",
                surface2: "#f4f4f5",
                surface3: "#e4e4e7",
                clickable: "#71717a",
                base: "#09090b",
                disabled: "#a1a1aa",
                hover: "#18181b",
                accent: "#18181b",
                error: "#ef4444",
                errorSurface: "#fef2f2",
            },
            font: {
                body: "'Urbanist', system-ui, -apple-system, sans-serif",
                mono: "'Geist Mono', ui-monospace, monospace",
                size: "13px",
                lineHeight: "1.6",
            }
        }}>

        <SandpackFileWatcher activeFile={activeFile}/>
        <SandpackErrorMonitor onErrorChange={setShowErrorOverlay}/>
        <SandpackLayout style={{
            height: "100%",
            border: "none",
            borderRadius: 0,
            background: "transparent"
            }}>
                {showCode && (
                    <SandpackCodeEditor showTabs showLineNumbers showInlineErrors wrapContent style={{ height: "100%", flex: 1, minWidth: 0 }}/>
                )}

                <SandpackPreview showNavigator={false} showRefreshButton showOpenInCodeSandbox={false} showSandpackErrorOverlay={showErrorOverlay} style={{ height: "100%", flex: showCode ? 1 : 2, minWidth: 0 }}/>
        </SandpackLayout>
        </SandpackProvider>
    </div>
  )
}

export default PreviewPanel