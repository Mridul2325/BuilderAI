import { ArrowRightIcon, CloudUploadIcon, FileTextIcon, Loader2Icon, MicIcon, XIcon } from 'lucide-react'
import React, { useEffect, useId, useRef, useState } from 'react'
import { toast } from 'react-hot-toast'
import api from '../api/api'

const MAX_FILES = 5;
const MAX_TOTAL_BYTES = 60 * 1024; // Keep under prompt payload limits
const MAX_PDF_BYTES = 1.5 * 1024 * 1024; // 1.5 MB raw PDF cap
const ACCEPTED_EXTENSIONS = ".pdf,.txt,.md,.json,.csv,.html,.htm,.css,.js,.jsx,.ts,.tsx,.svg,.xml,.yaml,.yml";
const TEXT_EXT_REGEX = /\.(txt|md|json|csv|html|htm|css|js|jsx|ts|tsx|svg|xml|yaml|yml)$/i;

function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            const result = typeof reader.result === "string" ? reader.result : "";
            resolve(result.split(",")[1] || "");
        };
        reader.onerror = () => reject(new Error("Failed to read file"));
        reader.readAsDataURL(file);
    });
}

const PromptInput = ({onSubmit, loading = false, placeholder = "Describe the website you want to build...", large = false, autoFocus = false, variant = "default"}) => {

    const [value, setValue] = useState("");
    const [attachedFiles, setAttachedFiles] = useState([]);
    const [parsingFiles, setParsingFiles] = useState(false);
    const textareaRef = useRef(null);
    const fileInputRef = useRef(null);
    const fileInputId = useId();

    useEffect(() => {
        if(autoFocus && textareaRef.current){
            textareaRef.current.focus();
        }
    }, [autoFocus])

    const handleFileChange = async (e) => {
        const selected = Array.from(e.target.files || []);
        e.target.value = "";
        if(selected.length === 0) return;

        if(attachedFiles.length + selected.length > MAX_FILES){
            toast.error(`You can attach up to ${MAX_FILES} files.`);
            return;
        }

        let runningBytes = attachedFiles.reduce((sum, f) => sum + f.size, 0);
        const nextFiles = [];
        setParsingFiles(true);

        try {
            for(const file of selected){
                const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
                const isTextMime = file.type.startsWith("text/") || file.type === "application/json" || file.type === "image/svg+xml";

                if(isPdf){
                    if(file.size > MAX_PDF_BYTES){
                        toast.error(`PDF "${file.name}" must be under 1.5 MB.`);
                        continue;
                    }
                    try {
                        const base64 = await readFileAsBase64(file);
                        const { data } = await api.post("/api/projects/extract-pdf", { data: base64 });
                        const content = data?.text || "";
                        if(runningBytes + content.length > MAX_TOTAL_BYTES){
                            toast.error("Total extracted text must be under 60 KB.");
                            break;
                        }
                        runningBytes += content.length;
                        nextFiles.push({ name: file.name, size: content.length, content });
                    } catch (err) {
                        toast.error(err?.response?.data?.error || `Failed to read PDF "${file.name}".`);
                    }
                    continue;
                }

                if(!isTextMime && !TEXT_EXT_REGEX.test(file.name)){
                    toast.error(`Unsupported file "${file.name}". Upload PDF, text, code, JSON, SVG, or markdown files.`);
                    continue;
                }
                if(runningBytes + file.size > MAX_TOTAL_BYTES){
                    toast.error(`Total attached files must be under 60 KB.`);
                    break;
                }
                try {
                    const content = await file.text();
                    runningBytes += file.size;
                    nextFiles.push({ name: file.name, size: file.size, content });
                } catch {
                    toast.error(`Failed to read "${file.name}".`);
                }
            }
        } finally {
            setParsingFiles(false);
        }

        if(nextFiles.length > 0){
            setAttachedFiles((prev) => [...prev, ...nextFiles]);
        }
    }

    const removeFile = (index) => {
        setAttachedFiles((prev) => prev.filter((_, i) => i !== index));
    }

    const handleSubmit = (e) => {
        if(e) e.preventDefault()
        const trimmed = value.trim()
        if((!trimmed && attachedFiles.length === 0) || loading) return;

        let finalPrompt = trimmed;
        if(attachedFiles.length > 0){
            const filesSection = attachedFiles
                .map((f) => `[Attached File: ${f.name}]\n\`\`\`\n${f.content}\n\`\`\``)
                .join("\n\n");
            finalPrompt = trimmed
                ? `${trimmed}\n\nUse these attached files as reference:\n${filesSection}`
                : `Build/update the project using these attached files:\n${filesSection}`;
        }

        onSubmit(finalPrompt)
        setValue("")
        setAttachedFiles([])
    }

    const handleKeyDown = (e) => {
        if(e.key === "Enter" && !e.shiftKey){
            e.preventDefault();
            handleSubmit()
        }
    }

    const isBusy = loading || parsingFiles;
    const canSubmit = (value.trim().length > 0 || attachedFiles.length > 0) && !isBusy;

    if(variant === "glass"){
        return (
            <form onSubmit={handleSubmit} className='max-w-2xl w-full bg-white/10 backdrop-blur-xl rounded-xl ring-1 ring-white/25 focus-within:ring-2 focus-within:ring-white/30 overflow-hidden mt-6 transition'>

                <textarea ref = {textareaRef}
                value={value} 
                onChange={(e) => setValue(e.target.value)} 
                onKeyDown={handleKeyDown} 
                placeholder={placeholder} 
                disabled={loading} 
                rows={3} 
                className='w-full p-4 pb-2 resize-none placeholder:text-white/60 outline-none bg-transparent text-white text-base'/>

                {attachedFiles.length > 0 && (
                    <div className='flex flex-wrap gap-1.5 px-3 pb-2'>
                        {attachedFiles.map((file, idx) => (
                            <span key={`${file.name}-${idx}`} className='inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-white/15 border border-white/20 text-xs text-white/90'>
                                <FileTextIcon size={12} className='shrink-0'/>
                                <span className='max-w-[160px] truncate'>{file.name}</span>
                                <button type='button' onClick={() => removeFile(idx)} className='hover:text-white text-white/70 cursor-pointer'>
                                    <XIcon size={12}/>
                                </button>
                            </span>
                        ))}
                    </div>
                )}

                <div className='flex items-center justify-between pb-3 px-3 gap-2'>
                    <label htmlFor={fileInputId} title="Upload PDF or reference files" className='border border-white/20 text-white/80 hover:text-white hover:bg-white/10 p-1.5 rounded-md cursor-pointer flex items-center justify-center transition'>
                        <input ref={fileInputRef} type="file" id={fileInputId} accept={ACCEPTED_EXTENSIONS} multiple onChange={handleFileChange} disabled={isBusy} hidden/>
                        {parsingFiles ? <Loader2Icon size={18} className="animate-spin"/> : <CloudUploadIcon size={18}/>}
                    </label>
                    <div className='flex items-center justify-end gap-2'>
                        <button type='button' className='flex items-center justify-center p-1 text-white/70 hover:text-white cursor-pointer'>
                            <MicIcon size={18}/>
                        </button>

                        <button type='submit' 
                            disabled={!canSubmit}
                        className='flex items-center justify-center p-1.5 rounded-full bg-red-600 text-white hover:bg-red-700 disabled:opacity-40 cursor-pointer'>
                            {loading ? <Loader2Icon size={18} className="animate-spin"/> : <ArrowRightIcon size={18}/> }
                        </button>
                    </div>
                </div>
            </form>
        )
    }

  return (
    <div className={`bg-white border border-zinc-200 rounded-xl focus-within:ring-1 focus-within:ring-zinc-300 transition ${large ? "p-4" : "p-3"}`}>
        {attachedFiles.length > 0 && (
            <div className='flex flex-wrap gap-1.5 mb-2'>
                {attachedFiles.map((file, idx) => (
                    <span key={`${file.name}-${idx}`} className='inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-100 border border-zinc-200 text-xs text-zinc-700'>
                        <FileTextIcon size={12} className='shrink-0 text-zinc-500'/>
                        <span className='max-w-[140px] truncate'>{file.name}</span>
                        <button type='button' onClick={() => removeFile(idx)} className='hover:text-zinc-900 text-zinc-400 cursor-pointer'>
                            <XIcon size={12}/>
                        </button>
                    </span>
                ))}
            </div>
        )}

        <div className='flex items-end gap-2'>
            <label htmlFor={fileInputId} title="Upload PDF or reference files" className='text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 p-1 rounded-md cursor-pointer flex items-center justify-center shrink-0 transition'>
                <input ref={fileInputRef} type="file" id={fileInputId} accept={ACCEPTED_EXTENSIONS} multiple onChange={handleFileChange} disabled={isBusy} hidden/>
                {parsingFiles ? <Loader2Icon size={large ? 18 : 16} className="animate-spin"/> : <CloudUploadIcon size={large ? 18 : 16}/>}
            </label>

            <textarea ref = {textareaRef} 
            value={value} 
            onChange={(e) => setValue(e.target.value)} 
            onKeyDown={handleKeyDown} 
            placeholder={placeholder} 
            disabled={loading} 
            rows={large ? 5 : 1} 
            className={`flex-1 bg-transparent border-none outline-none resize-none text-zinc-900 placeholder:text-zinc-400 ${large ? "text-base" : "text-sm"}`}/>

            <button onClick={() => handleSubmit()}
                disabled={!canSubmit}
                className='inline-flex items-center justify-center bg-zinc-950 text-white hover:bg-zinc-800 disabled:opacity-40 cursor-pointer rounded-full shrink-0'
                style={{
                    width: large ? 36 : 24,
                    height: large ? 36 : 24,
                }}>
                    {loading ? <Loader2Icon size={large ? 20 : 15} className="animate-spin"/> : <ArrowRightIcon size={large ? 20 : 15} />}
            </button>
        </div>
    </div>
  )
}

export default PromptInput
