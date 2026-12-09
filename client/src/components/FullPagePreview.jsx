import React, { useMemo, useState } from 'react'
import { SandpackLayout, SandpackPreview, SandpackProvider } from '@codesandbox/sandpack-react'
import { detectDependencies, ensureStylesheetImport } from '../utils/sandpackUtils'
import SandpackErrorMonitor from './SandpackErrorMonitor';



const FullPagePreview = ({files}) => {

     const [showErrorOverlay, setShowErrorOverlay] = useState(true)

        const filesWithStylesheet = useMemo(()=>ensureStylesheetImport(files), [files])

        // Convert liveFiles to sandPack format
        const sandpackFiles = useMemo(()=>{
            if(!filesWithStylesheet) return {};
            const spFiles = {};
            for(const [path, content] of Object.entries(filesWithStylesheet)){
                spFiles[path] = { code: content }
            }
            return spFiles;
        },[filesWithStylesheet])
    
        // Detect dependencies from import statements using liveFiles
        const dependencies = useMemo(()=>{
            if(!filesWithStylesheet) return {};
            return detectDependencies(filesWithStylesheet);
        },[filesWithStylesheet])

  return (
    <div className='h-screen w-screen bg-white overflow-hidden'>
        <SandpackProvider template='react'
        files={sandpackFiles}
        customSetup={{dependencies}}
        options={{
            externalResources: [
                "https://cdn.tailwindcss.com",
                "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css",
            ],
            logLevel: 0,
        }} 
        className='h-full w-full'>

        <SandpackErrorMonitor onErrorChange={setShowErrorOverlay}/>

            <SandpackLayout className="h-full w-full border-none! bg-transparent!">
                
                <SandpackPreview 
                showNavigator={false} 
                showRefreshButton={false}
                showOpenInCodeSandbox={false} 
                showSandpackErrorOverlay={showErrorOverlay} 
                className="h-full w-full"/>

            </SandpackLayout>

        </SandpackProvider>
    </div>
  )
}

export default FullPagePreview