import React, { useState, useEffect, useRef } from "react";
import { 
  FileText, 
  Upload, 
  Camera, 
  ChevronRight, 
  History, 
  Check, 
  Copy, 
  RefreshCw, 
  Download, 
  AlertCircle, 
  BookOpen, 
  FileCheck, 
  Settings, 
  UserCheck, 
  Sparkles, 
  Printer, 
  Sliders, 
  Image as ImageIcon, 
  X, 
  CheckCircle2, 
  Trash2,
  Maximize2,
  RotateCcw,
  Languages,
  Smartphone,
  Laptop,
  Wifi,
  Battery,
  Info,
  ArrowLeft
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { exportToWord } from "./utils";
import { ProofreadResult, Correction, HistoryItem } from "./types";

// Flawed Demo Letter text
const DEMO_LETTER = `Dear Recruter,

I am writing this letter to apply for the position of Softwear Engineer that is advertise on your web site. I have took a look at the job requirements and I believe that my skill set matches what you are looking for. 

Me and my previous colloagues has worked on many big projects. We was able to deliver all software on time, though some times we is working late nights. I am very much interested to work in your prestigious companey because it is the most best in the market.

My resume is attached herewith for your kind perusal, and I would love to hear from you soon. Hope you have a great day!

Yours faithfully,
John Doe`;

// Flawed Tamil Demo Letter text
const DEMO_LETTER_TAMIL = `மதிப்பிற்குரிய ஐயா,

நான் எனது பகுதியில் உள்ள சாலைகளை சீரமைக்க கோரி இந்த மனுவை எழுதுகிறேன். எங்கள் தெருவில் உள்ள சாளைகள் மிகவும் மோசமாக உள்ளது. மளை காலங்களில் தண்ணீர் தேங்கி நிற்பதால் மக்கள் நடக்க முடியாமல் அவதிப்படுகிறார்கள்.

எனவே, தயவுசெய்து விரைவாக நடவடிக்கை எடுத்து சாளைகளை பழுதுபார்க்க வேண்டுகிறேன்.

இப்படிக்கு,
மாரிமுத்து`;

const DOC_TYPES = [
  { id: "business", label: "Business Letter", description: "Formal, trade, and professional letters" },
  { id: "cover_letter", label: "Cover Letter", description: "Job applications and pitch notes" },
  { id: "recommendation", label: "Recommendation", description: "Academics or career endorsement letters" },
  { id: "formal_request", label: "Formal Request", description: "Inquiries, claims, and offical requests" },
  { id: "personal", label: "Personal Message", description: "Informal drafts, letters, or family updates" }
];

const FOCUS_AREAS = [
  { id: "general", label: "Comprehensive Check", description: "Maximize corrections across spelling, grammar, tone & syntax" },
  { id: "spelling_grammar", label: "Strict Grammar & Spelling", description: "Focus tightly on spelling errors and structural punctuation" },
  { id: "tone", label: "Professional Polish", description: "Elevate tone, formal structure, and general phrasing" },
  { id: "conciseness", label: "Concise & Assertive", description: "Trim redundancy to make the communication sharp and impactful" }
];

export default function App() {
  // Input states
  const [activeTab, setActiveTab] = useState<"upload" | "camera" | "text">("upload");
  const [inputText, setInputText] = useState("");
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  
  // Settings states
  const [docType, setDocType] = useState("business");
  const [focusArea, setFocusArea] = useState("general");

  // Camera states
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraDevices, setCameraDevices] = useState<MediaDeviceInfo[]>([]);
  const [activeDeviceId, setActiveDeviceId] = useState<string>("");
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Analysis states
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0);
  const [analysisError, setAnalysisError] = useState<{title: string, msg: string} | null>(null);
  const [result, setResult] = useState<ProofreadResult | null>(null);
  const [editedRevisedText, setEditedRevisedText] = useState("");
  const [selectedIssueFilter, setSelectedIssueFilter] = useState<string>("all");
  const [originalHighlightIndex, setOriginalHighlightIndex] = useState<number | null>(null);

  // Dynamic metrics for Clean Minimalism
  const wordCount = (editedRevisedText || inputText || "").trim().split(/\s+/).filter(Boolean).length;
  const charCount = (editedRevisedText || inputText || "").length;

  const handleApplyCorrection = (corr: Correction) => {
    const original = corr.original.trim();
    const corrected = corr.corrected.trim();
    if (editedRevisedText.includes(original)) {
      setEditedRevisedText(prev => prev.replace(original, corrected));
    } else {
      const escaped = original.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      if (regex.test(editedRevisedText)) {
        setEditedRevisedText(prev => prev.replace(regex, corrected));
      } else {
        alert(`Note: "${original}" could not be auto-located. Feel free to refine it directly inside the letter paper.`);
      }
    }
  };

  // Utility states
  const [viewportMode, setViewportMode] = useState<"desktop" | "android">("android");
  const [showAndroidInfo, setShowAndroidInfo] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [copiedType, setCopiedType] = useState<"ocr" | "revised" | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [isExportingWord, setIsExportingWord] = useState(false);

  // Component refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Dynamic feedback steps during mock loader
  const steps = [
    "Initializing document OCR engine...",
    "Scanning visual letters and line positions...",
    "Transcribing handwritten/printed text segments...",
    "Evaluating grammar patterns and lexical syntax...",
    "Cross-referencing orthographical spellchecked database...",
    "Refining general readability index and format consistency...",
    "Structuring perfect polished draft layout..."
  ];

  // Rotate loading steps
  useEffect(() => {
    let interval: any;
    if (isAnalyzing) {
      interval = setInterval(() => {
        setAnalysisStep((prev) => (prev + 1) % steps.length);
      }, 1500);
    }
    return () => clearInterval(interval);
  }, [isAnalyzing]);

  // Load history on mount
  useEffect(() => {
    try {
      const storedHistory = localStorage.getItem("letterproof_history");
      if (storedHistory) {
        setHistory(JSON.parse(storedHistory));
      }
    } catch (e) {
      console.error("Failed to read history from local storage.", e);
    }
  }, []);

  // Sync edited text when result changes
  useEffect(() => {
    if (result) {
      setEditedRevisedText(result.revisedText);
    }
  }, [result]);

  // Camera management
  const startCamera = async () => {
    try {
      setCameraError(null);
      setCameraActive(true);
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter(device => device.kind === 'videoinput');
      setCameraDevices(videoDevices);
      
      const constraints: MediaStreamConstraints = {
        video: activeDeviceId ? { deviceId: { exact: activeDeviceId } } : { facingMode: "environment" }
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      setCameraStream(stream);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err: any) {
      console.error("Camera access failed:", err);
      setCameraError("Could not access camera. Please confirm camera permissions or drop in a picture instead.");
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setCameraActive(false);
  };

  // Switch camera if multiple exist
  const handleDeviceChange = async (deviceId: string) => {
    setActiveDeviceId(deviceId);
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { deviceId: { exact: deviceId } }
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Failed switching camera device:", err);
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext("2d");

      if (context) {
        // Match camera stream resolution
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        
        // Flip image if camera mirror is typically shown (e.g. front camera)
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        const base64Data = canvas.toDataURL("image/png");
        setPreviewImage(base64Data);
        stopCamera();
      }
    }
  };

  // Drag and drop / local image load
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      readAndSetImage(file);
    }
  };

  const readAndSetImage = (file: File) => {
    if (!file.type.startsWith("image/") && file.type !== "application/pdf") {
      alert("Please upload a valid image file (PNG, JPEG, WEBP) or a PDF document.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPreviewImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      readAndSetImage(file);
    }
  };

  // Load standard Demo draft
  const loadDemo = (lang: "en" | "ta" = "en") => {
    setInputText(lang === "en" ? DEMO_LETTER : DEMO_LETTER_TAMIL);
    setPreviewImage(null);
    setActiveTab("text");
    setDocType(lang === "en" ? "business" : "formal_request");
    setFocusArea("general");
  };

  // Call API Endpoint that proxies Gemini AI
  const handleProofreadSubmit = async () => {
    setIsAnalyzing(true);
    setAnalysisStep(0);
    setAnalysisError(null);
    
    const payload: any = {
      docType,
      focusArea
    };

    if (activeTab === "text") {
      if (!inputText.trim()) {
        setIsAnalyzing(false);
        setAnalysisError({
          title: "Empty Content",
          msg: "Please type or paste some text first before submitting."
        });
        return;
      }
      payload.text = inputText;
    } else {
      if (!previewImage) {
        setIsAnalyzing(false);
        setAnalysisError({
          title: "No Image Selected",
          msg: "Please capture or drop in a document image first."
        });
        return;
      }
      payload.image = previewImage;
    }

    try {
      const response = await fetch("/api/proofread", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Failed to process letter.");
      }

      setResult(data);

      // Save to local persistence / history
      const newHistoryItem: HistoryItem = {
        id: Date.now().toString(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' ' + new Date().toLocaleDateString(),
        title: (data.ocrText && data.ocrText.slice(0, 35) + "...") || `Letter Analysis`,
        docType: DOC_TYPES.find(d => d.id === docType)?.label || "Document",
        focusArea: FOCUS_AREAS.find(f => f.id === focusArea)?.label || "Proofread",
        result: data
      };

      const updatedHistory = [newHistoryItem, ...history.slice(0, 19)]; // Limit to 20 items
      setHistory(updatedHistory);
      localStorage.setItem("letterproof_history", JSON.stringify(updatedHistory));

    } catch (err: any) {
      console.error(err);
      setAnalysisError({
        title: "Proofreading Failed",
        msg: err.message || "An unexpected error occurred while communicating with Gemini API. Check your internet connection or keys."
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const loadHistoryItem = (item: HistoryItem) => {
    setResult(item.result);
    setEditedRevisedText(item.result.revisedText);
    setShowHistory(false);
  };

  const deleteHistoryItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = history.filter(item => item.id !== id);
    setHistory(updated);
    localStorage.setItem("letterproof_history", JSON.stringify(updated));
  };

  const triggerWordExport = async () => {
    if (!editedRevisedText) return;
    setIsExportingWord(true);
    try {
      // Use helper in utils.ts
      await exportToWord(editedRevisedText, `Revised_${docType}_Letter`);
    } catch (err) {
      alert("Failed to export Word file. Try copying instead.");
    } finally {
      setIsExportingWord(false);
    }
  };

  const copyToClipboard = (text: string, type: "ocr" | "revised") => {
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => {
      setCopiedType(null);
    }, 2000);
  };

  // Highlight matched errors inside OCR Text view
  const renderHighlightedOcr = (ocr: string, corrections: Correction[]) => {
    if (!corrections || corrections.length === 0) return ocr;
    
    // Sort corrections by size so we don't nested replace easily
    let sorted = [...corrections].sort((a, b) => b.original.length - a.original.length);
    
    // Simple text search replacement strategy: split paragraphs and wrap matched substrings
    const paragraphs = ocr.split('\n');
    
    return paragraphs.map((para, pIdx) => {
      if (!para) return <br key={pIdx} />;
      
      let tokens: { text: string; correctionIdx?: number }[] = [{ text: para }];

      // Try replacing occurrences
      corrections.forEach((corr, corrIdx) => {
        const issuesOnlyFiltered = selectedIssueFilter === "all" || corr.type === selectedIssueFilter;
        if (!issuesOnlyFiltered) return;

        const originalQuote = corr.original.trim();
        if (!originalQuote || originalQuote.length < 2) return;

        let newTokens: typeof tokens = [];
        
        tokens.forEach(tok => {
          if (tok.correctionIdx !== undefined) {
            newTokens.push(tok); // Already highlighted
            return;
          }

          const idx = tok.text.toLowerCase().indexOf(originalQuote.toLowerCase());
          if (idx !== -1) {
            // Found a match
            const before = tok.text.substring(0, idx);
            const matchedContent = tok.text.substring(idx, idx + originalQuote.length);
            const after = tok.text.substring(idx + originalQuote.length);

            if (before) newTokens.push({ text: before });
            newTokens.push({ text: matchedContent, correctionIdx: corrIdx });
            if (after) newTokens.push({ text: after });
          } else {
            newTokens.push(tok);
          }
        });
        
        tokens = newTokens;
      });

      return (
        <p key={pIdx} className="mb-2 leading-relaxed text-sm">
          {tokens.map((tok, tIdx) => {
            if (tok.correctionIdx !== undefined) {
              const details = corrections[tok.correctionIdx];
              const isHovered = originalHighlightIndex === tok.correctionIdx;
              
              // Define color theme based on correction type
              let colorClasses = "bg-rose-100 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-b-2 border-rose-400";
              if (details.type === "grammar") colorClasses = "bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-b-2 border-amber-400";
              if (details.type === "punctuation") colorClasses = "bg-blue-100 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 border-b-2 border-blue-400";
              if (details.type === "tone") colorClasses = "bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-b-2 border-emerald-400";
              if (details.type === "structure") colorClasses = "bg-indigo-100 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-300 border-b-2 border-indigo-400";

              return (
                <span 
                  key={tIdx} 
                  className={`inline px-1 py-0.5 rounded cursor-pointer transition-all duration-150 ${colorClasses} ${isHovered ? 'ring-2 ring-rose-500 ring-offset-1 scale-102 font-medium bg-rose-200' : ''}`}
                  title={`${details.type.toUpperCase()}: Click to view correction explanation.`}
                  onClick={() => setOriginalHighlightIndex(tok.correctionIdx!)}
                  onMouseEnter={() => setOriginalHighlightIndex(tok.correctionIdx!)}
                >
                  {tok.text}
                </span>
              );
            }
            return <span key={tIdx}>{tok.text}</span>;
          })}
        </p>
      );
    });
  };

  // Clean error count grouped by type
  const getErrorCount = (type: string) => {
    if (!result) return 0;
    if (type === "all") return result.corrections.length;
    return result.corrections.filter(c => c.type.toLowerCase() === type.toLowerCase()).length;
  };

  // Grade color metric
  const getGradeColorAndLabel = (score: number) => {
    if (score >= 90) return { bg: "bg-emerald-500", text: "text-emerald-500", label: "Excellent Polish" };
    if (score >= 75) return { bg: "bg-teal-500", text: "text-teal-500", label: "Good" };
    if (score >= 60) return { bg: "bg-amber-500", text: "text-amber-500", label: "Needs Polish" };
    return { bg: "bg-rose-500", text: "text-rose-500", label: "Weak Quality" };
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-850 font-sans tracking-tight flex flex-col antialiased">
      {/* Top Header Navigation */}
      <header className="h-16 bg-white border-b border-slate-200 px-6 sticky top-0 z-45 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-black tracking-tighter text-sm shadow-sm">CP</div>
          <h1 className="text-lg font-bold tracking-tight text-slate-900">CP PROOF READER</h1>
          <span className="h-4 w-px bg-slate-250"></span>
          <p className="text-sm text-slate-500 hidden sm:block">
            {previewImage ? (previewImage.startsWith("data:application/pdf") ? "source_document.pdf" : "ocr_scanned_letter.png") : inputText ? "pasted_draft.txt" : "formal_request.png"}
          </p>
        </div>
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Viewport/Phone Simulator Toggle */}
          <div className="flex items-center gap-1 bg-indigo-50 p-1 rounded-md border border-indigo-150">
            <button
              onClick={() => setViewportMode("android")}
              className={`px-2 py-1 text-[11px] font-bold rounded flex items-center gap-1 transition-all cursor-pointer ${viewportMode === "android" ? "bg-indigo-600 text-white shadow-2xs" : "text-indigo-650 hover:bg-white"}`}
              title="Android Mockup View"
            >
              <Smartphone className="w-3 h-3" />
              <span className="hidden lg:inline">Android View</span>
            </button>
            <button
              onClick={() => setViewportMode("desktop")}
              className={`px-2 py-1 text-[11px] font-bold rounded flex items-center gap-1 transition-all cursor-pointer ${viewportMode === "desktop" ? "bg-indigo-600 text-white shadow-2xs" : "text-indigo-650 hover:bg-white"}`}
              title="Full Web Screen View"
            >
              <Laptop className="w-3 h-3" />
              <span className="hidden lg:inline">Full View</span>
            </button>
          </div>

          <button
            onClick={() => setShowAndroidInfo(true)}
            className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold rounded-md flex items-center gap-1 border border-amber-200/85 transition-colors shadow-2xs cursor-pointer"
            title="How to build/run as Android APK"
          >
            <Info className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
            <span className="hidden sm:inline">APK Guide</span>
          </button>

          <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-md border border-slate-200">
            <button
              onClick={() => loadDemo("en")}
              className="px-2 py-1 text-[11px] font-bold text-slate-650 hover:text-slate-900 bg-white hover:bg-slate-50 rounded border border-slate-200 shadow-2xs transition-all cursor-pointer"
              title="Load English trial letter draft"
            >
              English Letter
            </button>
            <button
              onClick={() => loadDemo("ta")}
              className="px-2 py-1 text-[11px] font-bold text-indigo-700 hover:text-indigo-900 bg-white hover:bg-slate-50 rounded border border-slate-200 shadow-2xs transition-all cursor-pointer"
              title="Load Tamil trial letter draft"
            >
              தமிழ் (Tamil) Letter
            </button>
          </div>
          
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="px-3.5 py-1.5 border border-slate-200 bg-white text-slate-605 hover:bg-slate-50 text-xs sm:text-sm font-medium rounded-md transition-colors relative flex items-center gap-1.5 cursor-pointer"
            title="View proofreading history"
          >
            <History className="w-3.5 h-3.5 text-slate-400" />
            <span className="hidden md:inline">Records</span>
            {history.length > 0 && (
              <span className="bg-indigo-600 text-[9px] font-bold text-white px-1.5 py-0.5 rounded-full">
                {history.length}
              </span>
            )}
          </button>

          {result && (
            <button
              onClick={triggerWordExport}
              disabled={isExportingWord}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white text-xs sm:text-sm font-medium rounded-md flex items-center transition-colors shadow-sm disabled:opacity-50 gap-1.5 cursor-pointer"
            >
              {isExportingWord ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>Export to .docx</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Container with conditional Android smartphone bezel framing */}
      <div className={viewportMode === "android" ? "flex-1 bg-slate-900 bg-radial from-slate-900 to-slate-950 flex items-center justify-center py-6 px-4 overflow-y-auto shadow-inner" : "flex-1 flex flex-col"}>
        
        {/* Physical Smartphone Device Frame with premium bezel (only in Android Mode) */}
        <div className={viewportMode === "android" ? "relative mx-auto w-full max-w-[430px] h-[820px] bg-black rounded-[48px] shadow-[0_25px_60px_rgba(0,0,0,0.85)] border-[14px] border-slate-800 flex flex-col overflow-hidden select-none animate-in fade-in zoom-in-95 duration-350" : "flex-1 flex flex-col w-full"}>
          
          {/* Speaker & Sensor Notch */}
          {viewportMode === "android" && (
            <div className="absolute top-0 inset-x-0 h-6 flex justify-center z-50 pointer-events-none">
              <div className="w-[120px] h-[20px] bg-black rounded-b-2xl flex items-center justify-center">
                {/* Speaker slit */}
                <div className="w-[50px] h-[3px] bg-slate-700 rounded-full mb-1" />
                {/* Camera lens hole */}
                <div className="w-2.5 h-2.5 bg-slate-950 rounded-full ml-3 mb-1 border border-slate-850 animate-pulse" />
              </div>
            </div>
          )}

          {/* Simulated Android OS Top Status Bar */}
          {viewportMode === "android" && (
            <div className="h-7 bg-white border-b border-slate-150 px-6 flex items-center justify-between text-[10px] text-slate-700 font-bold tracking-tight shrink-0 z-40 select-none pt-1.5">
              <div>
                <span>08:15 AM</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-650">
                <span className="text-[8px] font-mono font-bold tracking-wider uppercase bg-indigo-50 text-indigo-700 border border-indigo-200 px-1 rounded-sm">APK ACTIVE</span>
                <Wifi className="w-3 h-3 text-slate-700" />
                <Battery className="w-3.5 h-3.5 text-slate-700 rotate-90 scale-90 animate-pulse" />
                <span className="text-[10px] font-mono font-black -mt-[1px]">97%</span>
              </div>
            </div>
          )}

          {/* Inner Content Scroller (Phone Screen) */}
          <div className={viewportMode === "android" ? "flex-1 bg-slate-50 overflow-y-auto overflow-x-hidden flex flex-col relative" : "flex-1 flex flex-col"}>
            
            {/* Main Container */}
            <main className={viewportMode === "android" ? "flex-1 w-full p-4 flex flex-col gap-5 overflow-y-auto max-h-full" : "flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col gap-6"}>
        <AnimatePresence mode="wait">
          {/* Work History Drawer Overlay */}
          {showHistory && (
            <div className="fixed inset-0 z-50 flex justify-end">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.4 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowHistory(false)}
                className="absolute inset-0 bg-black"
              />
              <motion.div 
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10"
              >
                <div className="p-5 border-b border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <History className="w-5 h-5 text-indigo-600" />
                    <h3 className="font-semibold text-slate-900 text-base">Your Processing Records</h3>
                  </div>
                  <button 
                    onClick={() => setShowHistory(false)}
                    className="p-1 hover:bg-slate-100 rounded-full text-slate-500"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-5 space-y-3">
                  {history.length === 0 ? (
                    <div className="text-center py-12 text-slate-400">
                      <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
                      <p className="text-sm">No processed records found yet.</p>
                      <p className="text-xs mt-1">Upload an image or paste a draft to begin.</p>
                    </div>
                  ) : (
                    history.map((record) => (
                      <div 
                        key={record.id}
                        onClick={() => loadHistoryItem(record)}
                        className="p-4 border border-slate-100 hover:border-indigo-100 bg-slate-50 hover:bg-indigo-50/20 rounded-lg cursor-pointer transition-all flex flex-col gap-2 group text-left"
                      >
                        <div className="flex justify-between items-start gap-2">
                          <span className="font-mono text-[10px] text-slate-400">{record.timestamp}</span>
                          <button
                            onClick={(e) => deleteHistoryItem(record.id, e)}
                            className="text-slate-400 hover:text-rose-500 p-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                            title="Delete record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <h4 className="font-medium text-slate-800 text-sm line-clamp-1 group-hover:text-indigo-600">
                          {record.title}
                        </h4>
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          <span className="text-[10px] bg-indigo-100 text-indigo-700 font-medium px-2 py-0.5 rounded-full">
                            {record.docType}
                          </span>
                          <span className="text-[10px] bg-slate-200 text-slate-700 font-medium px-2 py-0.5 rounded-full">
                            {record.focusArea}
                          </span>
                          <span className="text-[10px] bg-emerald-100 text-emerald-800 font-medium px-2 py-0.5 rounded-full">
                            Grade: {record.result.readabilityScore}/100
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {!result && !isAnalyzing ? (
            /* CONFIG & INPUT STAGE */
            <motion.div 
              id="setup-workbench"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
            >
              {/* Left Column: Input and Tabs (8/12 weight) */}
              <div className="lg:col-span-8 space-y-6">
                {/* Method selector tabs */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex flex-col gap-6">
                  <div className="flex border-b border-sidebar-border pb-px space-x-8">
                    <button
                      onClick={() => { setActiveTab("upload"); stopCamera(); }}
                      className={`pb-4 text-sm font-medium border-b-2 text-center transition-all flex items-center gap-2 cursor-pointer ${
                        activeTab === "upload" 
                          ? "border-indigo-600 text-indigo-600 font-semibold" 
                          : "border-transparent text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      <Upload className="w-4 h-4" />
                      Upload Document
                    </button>
                    <button
                      onClick={() => { setActiveTab("camera"); startCamera(); }}
                      className={`pb-4 text-sm font-medium border-b-2 text-center transition-all flex items-center gap-2 cursor-pointer ${
                        activeTab === "camera" 
                          ? "border-indigo-600 text-indigo-600 font-semibold" 
                          : "border-transparent text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      <Camera className="w-4 h-4" />
                      Live Camera
                    </button>
                    <button
                      onClick={() => { setActiveTab("text"); stopCamera(); }}
                      className={`pb-4 text-sm font-medium border-b-2 text-center transition-all flex items-center gap-2 cursor-pointer ${
                        activeTab === "text" 
                          ? "border-indigo-600 text-indigo-600 font-semibold" 
                          : "border-transparent text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      <FileText className="w-4 h-4" />
                      Type or Paste
                    </button>
                  </div>

                  {/* Tab Workspace Panel */}
                  <div className="min-h-[290px] flex flex-col justify-center">
                    {activeTab === "upload" && (
                      <div 
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                        className="border-2 border-dashed border-slate-200 hover:border-indigo-400 hover:bg-slate-50/40 rounded-lg p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center group h-[290px]"
                      >
                        <input 
                          type="file" 
                          ref={fileInputRef} 
                          onChange={handleFileChange}
                          accept="image/*,application/pdf"
                          className="hidden" 
                        />
                        {previewImage ? (
                          <div className="relative group/preview max-h-[260px] overflow-hidden rounded-lg border border-slate-200 p-4 bg-white flex items-center justify-center min-w-[220px]">
                            {previewImage.startsWith("data:application/pdf") ? (
                              <div className="flex flex-col items-center gap-3 p-4">
                                <div className="w-16 h-16 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 shadow-2xs">
                                  <FileText className="w-8 h-8" />
                                </div>
                                <div className="text-center">
                                  <p className="text-xs font-bold font-mono text-slate-700 uppercase tracking-wider">ATTACHED_DOCUMENT.PDF</p>
                                  <p className="text-[10px] text-slate-450 font-bold mt-1 uppercase tracking-widest bg-slate-100 px-2 py-0.5 rounded">PDF Mode</p>
                                </div>
                              </div>
                            ) : (
                              <img 
                                src={previewImage} 
                                alt="Document preview" 
                                className="max-h-[250px] w-auto object-contain bg-white"
                              />
                            )}
                            <button
                              onClick={(e) => {
                                 e.stopPropagation();
                                 setPreviewImage(null);
                              }}
                              className="absolute top-2 right-2 bg-slate-900/85 hover:bg-slate-950 text-white rounded-full p-1.5 transition-colors cursor-pointer z-10 shadow-sm"
                              title="Remove file"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-4">
                            <div className="w-12 h-12 rounded-full border border-slate-105 bg-slate-50 group-hover:bg-indigo-50/50 flex items-center justify-center text-slate-400 group-hover:text-indigo-600 transition-colors">
                              <Upload className="w-5 h-5" />
                            </div>
                            <div>
                              <p className="font-medium text-slate-800 text-sm">
                                Drag and drop your letter file or PDF here
                              </p>
                              <p className="text-xs text-slate-400 mt-1">
                                JPG, PNG, WEBP, or PDF up to 10MB
                              </p>
                            </div>
                            <span className="mt-2 text-xs border border-slate-200 text-slate-600 group-hover:text-indigo-600 group-hover:border-indigo-500 font-medium px-4 py-2 rounded transition-colors bg-white shadow-xs">
                              Select from Files
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {activeTab === "camera" && (
                      <div className="space-y-4 h-[290px] flex flex-col justify-between">
                        {cameraActive ? (
                          <div className="relative bg-neutral-900 rounded-lg overflow-hidden flex-1 flex items-center justify-center">
                            <video 
                              ref={videoRef} 
                              autoPlay 
                              playsInline 
                              className="w-full h-full max-h-[230px] object-cover scale-x-[-1]"
                            />
                            <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-2 px-4">
                              <button
                                onClick={capturePhoto}
                                className="bg-indigo-600 text-white hover:bg-indigo-700 active:bg-indigo-800 px-4 py-1.5 rounded text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <Camera className="w-3.5 h-3.5" />
                                Capture Page
                              </button>
                              <button
                                onClick={stopCamera}
                                className="bg-slate-800 text-white hover:bg-slate-950 px-4 py-1.5 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                Stop Camera
                              </button>
                            </div>

                            {/* Camera select list */}
                            {cameraDevices.length > 1 && (
                              <div className="absolute top-3 right-3 bg-slate-900/70 p-1 rounded backdrop-blur">
                                <select
                                  value={activeDeviceId}
                                  onChange={(e) => handleDeviceChange(e.target.value)}
                                  className="bg-transparent text-white text-[11px] focus:outline-hidden cursor-pointer"
                                >
                                  {cameraDevices.map((device, idx) => (
                                    <option className="bg-slate-800 text-white" key={device.deviceId} value={device.deviceId}>
                                      Camera {idx + 1}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 bg-slate-50 border border-slate-200 rounded-lg p-6">
                            {previewImage ? (
                              <div className="relative max-h-[220px] overflow-hidden rounded-lg border border-slate-200">
                                <img src={previewImage} className="max-h-[200px] w-auto object-contain bg-white" alt="Snapped letter preview" />
                                <button
                                  onClick={() => setPreviewImage(null)}
                                  className="absolute top-1.5 right-1.5 bg-slate-900 text-white p-1 rounded-full hover:bg-slate-950 cursor-pointer"
                                  title="Retake"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <>
                                <div className="w-12 h-12 rounded-full border border-slate-200 text-slate-400 bg-white flex items-center justify-center">
                                  <Camera className="w-5 h-5" />
                                </div>
                                <div className="max-w-xs">
                                  <p className="font-medium text-slate-800 text-sm">Scan using webcam</p>
                                  <p className="text-xs text-slate-400 mt-1">Acquire physical layout snapshots to transcription instantly</p>
                                </div>
                              </>
                            )}
                            <div className="flex gap-2">
                              <button
                                onClick={startCamera}
                                className="bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-medium text-xs px-4 py-2 rounded shadow-xs transition-colors cursor-pointer"
                              >
                                {previewImage ? "Retake Snapshot" : "Power On webcam"}
                              </button>
                            </div>
                            {cameraError && (
                              <p className="text-xs text-rose-500 font-medium">{cameraError}</p>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {activeTab === "text" && (
                      <div className="flex flex-col gap-2 relative">
                        <textarea
                          placeholder="Type or paste your draft letters here to execute layout parsing, spelling checks, formatting, and stylistic proofread corrections..."
                          value={inputText}
                          onChange={(e) => setInputText(e.target.value)}
                          className="w-full h-[250px] p-4 bg-slate-50 border border-slate-200 rounded-lg text-sm leading-relaxed focus:outline-hidden focus:ring-1 focus:ring-indigo-550 focus:border-indigo-500 font-sans resize-none"
                        />
                        {inputText && (
                          <button
                            onClick={() => setInputText("")}
                            className="absolute bottom-3 right-3 text-slate-500 hover:text-rose-600 font-medium text-[10px] bg-slate-200/50 hover:bg-slate-200/85 px-2 py-1 rounded transition-colors cursor-pointer"
                          >
                            CLEAR
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Error Box */}
                {analysisError && (
                  <div className="p-4 bg-rose-50 border border-rose-250 rounded-lg flex gap-3 text-left">
                    <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-semibold text-rose-800 text-sm">{analysisError.title}</h4>
                      <p className="text-xs text-rose-700 mt-1">{analysisError.msg}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Settings & CTA Actions (4/12 weight) */}
              <div className="lg:col-span-4 space-y-6">
                {/* Advanced Checklist Options */}
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs text-left">
                  <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-3">
                    <Sliders className="w-4 h-4 text-indigo-600" />
                    <h3 className="font-semibold text-slate-800 text-sm uppercase tracking-wider">DIRECTIVES</h3>
                  </div>

                  {/* Operational Language Lock Indicator */}
                  <div className="mb-4 bg-slate-50 border border-slate-200/80 rounded p-3 flex items-start gap-2.5">
                    <Languages className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">Mobile APK Scope</h4>
                      <p className="text-[11px] text-slate-650 leading-relaxed font-medium mt-0.5">
                        Operational engines are optimized for <span className="text-slate-900 font-semibold underline decoration-slate-300">English (ஆங்கிலம்)</span> and <span className="text-indigo-700 font-bold underline decoration-indigo-200">Tamil (தமிழ்)</span> only.
                      </p>
                    </div>
                  </div>

                  {/* Doc Type selecting dropdown */}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-2 font-mono">
                        Classification
                      </label>
                      <select
                        value={docType}
                        onChange={(e) => setDocType(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded p-2 text-xs sm:text-sm focus:outline-hidden focus:ring-1 focus:ring-indigo-500 cursor-pointer text-slate-700 font-medium"
                      >
                        {DOC_TYPES.map((type) => (
                          <option key={type.id} value={type.id}>
                            {type.label}
                          </option>
                        ))}
                      </select>
                      <p className="text-[10px] text-slate-450 italic mt-1 font-sans">
                        {DOC_TYPES.find((d) => d.id === docType)?.description}
                      </p>
                    </div>

                    <hr className="border-slate-100" />

                    {/* Focus Area selector list */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-440 uppercase tracking-widest mb-3 font-mono">
                        Focus Area
                      </label>
                      <div className="space-y-2">
                        {FOCUS_AREAS.map((focus) => (
                          <div
                            key={focus.id}
                            onClick={() => setFocusArea(focus.id)}
                            className={`p-2.5 rounded border text-left cursor-pointer transition-all ${
                              focusArea === focus.id
                                ? "border-indigo-600 bg-indigo-50/15"
                                : "border-slate-100 hover:border-slate-300 hover:bg-slate-50"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-medium text-slate-800">
                                {focus.label}
                              </span>
                              {focusArea === focus.id && (
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-650" />
                              )}
                            </div>
                            <p className="text-[10px] text-slate-400 mt-1 leading-normal">
                              {focus.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Submit Trigger Action button */}
                <button
                  onClick={handleProofreadSubmit}
                  className="w-full bg-indigo-650 hover:bg-indigo-700 py-3 px-5 text-white font-medium text-sm rounded flex items-center justify-center gap-2 group transition-all duration-150 cursor-pointer active:translate-y-[1px]"
                >
                  <Sparkles className="w-4 h-4 shrink-0 text-indigo-200" />
                  <span>Execute Proofread Checks</span>
                  <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>
            </motion.div>
          ) : isAnalyzing ? (
            /* ACTIVE LOADING ANIMATION SYSTEM ACCURACY CHANNELS */
            <motion.div 
              id="analysis-loader"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="max-w-xl mx-auto my-12 bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-xl flex flex-col items-center gap-6"
            >
              <div className="relative">
                <div className="w-16 h-16 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <FileText className="w-6 h-6 text-indigo-500 animate-pulse" />
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold text-slate-900 text-lg">Examining Document Credentials</h3>
                <p className="text-sm text-indigo-600 font-medium h-5 animate-pulse">
                  {steps[analysisStep]}
                </p>
                <p className="text-xs text-slate-400 max-w-xs mx-auto">
                  Powered by Gemini 3.5 Flash for advanced multi-layer OCR parsing and syntax proofing.
                </p>
              </div>

              {/* Progress dots indicating mock sequencing */}
              <div className="flex gap-1.5 mt-2">
                {steps.map((_, idx) => (
                  <div 
                    key={idx} 
                    className={`w-2 h-2 rounded-full transition-colors duration-150 ${idx === analysisStep ? 'bg-indigo-600 scale-110' : 'bg-slate-200'}`} 
                  />
                ))}
              </div>
            </motion.div>
          ) : (
            /* DETAILED CORRECTED WORKBENCH DASHBOARD RESULT STAGE */
            <motion.div 
              id="dashboard-workbench"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6 text-left"
            >
              {/* Top Banner Toolbar actions */}
              <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center bg-white border border-slate-200 rounded-lg p-4 shadow-2xs">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => { setResult(null); setOriginalHighlightIndex(null); }}
                    className="px-3 py-1.5 hover:bg-slate-50 border border-slate-200 rounded-md text-slate-650 hover:text-slate-850 flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-3.5 h-3.5 rotate-180 text-slate-500" />
                    New Letter Scan
                  </button>
                  <div className="h-4 w-px bg-slate-250" />
                  <span className="text-[10px] font-mono font-bold tracking-wider text-slate-450 bg-slate-50 px-2 py-1 rounded">
                    SYS: {result?.language.toUpperCase()} ENGINE
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <button
                    onClick={() => copyToClipboard(editedRevisedText, "revised")}
                    className="flex-1 sm:flex-initial text-center justify-center inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-250 rounded-md text-xs font-semibold bg-white hover:bg-slate-55 text-slate-700 transition-colors cursor-pointer"
                  >
                    {copiedType === "revised" ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Copied Revised Draft!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-400" />
                        <span>Copy Draft Text</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={triggerWordExport}
                    disabled={isExportingWord}
                    className="flex-1 sm:flex-initial text-center justify-center inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    {isExportingWord ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    <span>Save to Word (.docx)</span>
                  </button>
                </div>
              </div>

              {/* Status Header Cards (Grade + General Info) */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 bg-white border border-slate-200 rounded-lg p-5 shadow-2xs">
                {/* Score Section */}
                <div className="md:col-span-3 flex flex-col sm:flex-row md:flex-col items-center gap-4 text-center sm:text-left md:text-center justify-center p-3 border-b md:border-b-0 md:border-r border-slate-100 h-full">
                  <div className="relative flex items-center justify-center w-20 h-20">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle cx="40" cy="40" r="34" strokeWidth="4" stroke="#f1f5f9" fill="transparent" />
                      <circle cx="40" cy="40" r="34" strokeWidth="4" 
                        stroke={result?.readabilityScore && result.readabilityScore >= 75 ? "#10b981" : "#f59e0b"} 
                        strokeDasharray={2 * Math.PI * 34}
                        strokeDashoffset={2 * Math.PI * 34 * (1 - (result?.readabilityScore || 0) / 100)}
                        strokeLinecap="round" fill="transparent" 
                      />
                    </svg>
                    <span className="absolute text-xl font-bold font-mono text-slate-800">
                      {result?.readabilityScore}%
                    </span>
                  </div>
                  <div>
                    <h4 className="text-[10px] font-bold font-mono tracking-widest text-slate-400">Readability</h4>
                    <p className={`text-xs font-semibold mt-0.5 uppercase tracking-wider ${getGradeColorAndLabel(result?.readabilityScore || 0).text}`}>
                      {getGradeColorAndLabel(result?.readabilityScore || 0).label}
                    </p>
                  </div>
                </div>

                {/* Insights and Tips Column (9/12 weight) */}
                <div className="md:col-span-9 flex flex-col justify-between">
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-bold font-mono tracking-widest text-slate-400 uppercase flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-slate-400" /> Letter Polish Advice
                    </h4>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {result?.keyTakeaways.map((tip, idx) => (
                        <li key={idx} className="bg-slate-50 p-3 rounded border border-slate-150 text-xs flex gap-2 items-start relative overflow-hidden">
                          <CheckCircle2 className="w-3.5 h-3.5 text-indigo-550 shrink-0 mt-0.5" />
                          <span className="text-slate-600 font-medium leading-relaxed">{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* MAIN ANALYSIS SPLIT WORKBENCH */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                
                {/* LEFT BLOCK: Dual view comparison original vs revised sheet (8/12 weight) */}
                <div className="xl:col-span-8 space-y-6">
                  <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
                    {/* Workspace comparisons header tab */}
                    <div className="bg-slate-50 border-b border-slate-200 px-5 py-3 flex justify-between items-center">
                      <span className="text-[10px] font-bold text-slate-400 font-mono tracking-widest uppercase">
                        SIDE-BY-SIDE COMPARE & PROOF
                      </span>
                      {previewImage && (
                        <div className="text-[10px] text-slate-500 flex items-center gap-1.5 bg-white border border-slate-150 px-2.5 py-0.5 rounded font-mono">
                          <ImageIcon className="w-3 h-3 text-slate-400" /> SOURCE_THUMB.PNG
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                      
                      {/* Original / OCR Panel */}
                      <div className="p-5 bg-slate-50/20 flex flex-col h-full justify-between">
                        <div>
                          <div className="flex justify-between items-center mb-3">
                            <h4 className="text-[10px] font-bold font-mono tracking-widest text-slate-400 uppercase">
                              ORIGINAL TRANSCRIPT
                            </h4>
                            <button
                              onClick={() => copyToClipboard(result?.ocrText || "", "ocr")}
                              className="text-slate-400 hover:text-indigo-600 transition-colors p-1 rounded hover:bg-slate-100 cursor-pointer"
                              title="Copy original transcript text"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          
                          <div className="bg-slate-50/50 border border-slate-200 rounded p-4 h-[440px] overflow-y-auto whitespace-pre-wrap select-text font-mono text-xs text-slate-705 leading-relaxed text-left">
                            {renderHighlightedOcr(result?.ocrText || "", result?.corrections || [])}
                          </div>
                        </div>
                        
                        <p className="text-[10px] text-slate-450 italic text-left mt-3">
                          * Click or hover flagged lines to focus on the correction cards.
                        </p>
                      </div>

                      {/* Corrected simulated Sheet Paper */}
                      <div className="p-5 flex flex-col h-full justify-between bg-white">
                        <div>
                          <div className="flex justify-between items-center mb-3">
                            <h4 className="text-[10px] font-bold font-mono tracking-widest text-indigo-650 uppercase">
                              REVISED LETTER (EDITABLE)
                            </h4>
                            <span className="text-[9px] bg-emerald-50 text-emerald-800 font-bold px-2 py-0.5 rounded font-mono uppercase">
                              STATIONERY
                            </span>
                          </div>

                          {/* White paper card */}
                          <div className="bg-white border border-slate-200 rounded p-5 h-[440px] overflow-y-auto font-serif text-sm sm:text-base text-slate-850 leading-relaxed text-left flex flex-col relative">
                            <textarea
                              value={editedRevisedText}
                              onChange={(e) => setEditedRevisedText(e.target.value)}
                              className="w-full flex-grow focus:outline-hidden resize-none border-0 text-slate-800 font-serif leading-relaxed h-full bg-transparent p-0 focus:ring-0"
                              spellCheck={false}
                            />
                          </div>
                        </div>

                        <p className="text-[10px] text-slate-450 italic text-left mt-3">
                          * You can edit this paper directly. Changes will be preserved in Word export.
                        </p>
                      </div>

                    </div>
                  </div>

                  {/* Attachment image/PDF reference option if uploaded */}
                  {previewImage && (
                    <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs text-left flex flex-col sm:flex-row gap-4 items-center">
                      <div className="w-20 h-20 shrink-0 border border-slate-150 rounded overflow-hidden bg-slate-50 flex items-center justify-center">
                        {previewImage.startsWith("data:application/pdf") ? (
                          <div className="w-full h-full bg-rose-50 flex flex-col items-center justify-center text-rose-600">
                            <FileText className="w-7 h-7" />
                            <span className="text-[8px] font-bold font-mono tracking-wider mt-1">PDF</span>
                          </div>
                        ) : (
                          <img src={previewImage} className="w-full h-full object-cover" alt="Attached scan thumb" referrerPolicy="no-referrer" />
                        )}
                      </div>
                      <div className="space-y-1">
                        <h4 className="font-semibold text-slate-800 text-xs sm:text-sm">
                          {previewImage.startsWith("data:application/pdf") ? "Source PDF Reference" : "Source Photograph Reference"}
                        </h4>
                        <p className="text-xs text-slate-500 leading-normal">
                          {previewImage.startsWith("data:application/pdf") 
                            ? "Use this PDF document as a quick reference. If you notice any misplaced words or characters from the original PDF content, feel free to correct them inside the revised stationery sheet directly."
                            : "Use this photo thumbnail for quick references. If you notice any misplaced words or letters, feel free to correct them inside the revised stationery sheet directly."
                          }
                        </p>
                      </div>
                    </div>
                  )}

                </div>

                {/* RIGHT BLOCK: Issues lists, classifications and annotations (4/12 weight) */}
                <div className="xl:col-span-4 space-y-6 text-left">
                  {/* Category selections chips */}
                  <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs space-y-3">
                    <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider font-mono">CLASSIFICATIONS</h3>
                    <div className="flex flex-wrap gap-1.5">
                      <button 
                        onClick={() => setSelectedIssueFilter("all")}
                        className={`text-xs px-2.5 py-1 rounded font-medium transition-colors cursor-pointer border ${selectedIssueFilter === "all" ? 'bg-slate-850 text-white border-slate-850' : 'bg-slate-50 border-slate-150 text-slate-600 hover:bg-slate-100'}`}
                      >
                        All ({getErrorCount("all")})
                      </button>
                      <button 
                        onClick={() => setSelectedIssueFilter("spelling")}
                        className={`text-xs px-2.5 py-1 rounded font-medium transition-colors cursor-pointer border ${selectedIssueFilter === "spelling" ? 'bg-rose-600 text-white border-rose-600' : 'bg-rose-50/50 border-rose-100 text-rose-700 hover:bg-rose-50'}`}
                      >
                        Spell ({getErrorCount("spelling")})
                      </button>
                      <button 
                        onClick={() => setSelectedIssueFilter("grammar")}
                        className={`text-xs px-2.5 py-1 rounded font-medium transition-colors cursor-pointer border ${selectedIssueFilter === "grammar" ? 'bg-blue-600 text-white border-blue-600' : 'bg-blue-50/50 border-blue-100 text-blue-700 hover:bg-blue-50'}`}
                      >
                        Grammar ({getErrorCount("grammar")})
                      </button>
                      <button 
                        onClick={() => setSelectedIssueFilter("punctuation")}
                        className={`text-xs px-2.5 py-1 rounded font-medium transition-colors cursor-pointer border ${selectedIssueFilter === "punctuation" ? 'bg-amber-600 text-white border-amber-600' : 'bg-amber-50/50 border-amber-100 text-amber-700 hover:bg-amber-50'}`}
                      >
                        Punct ({getErrorCount("punctuation")})
                      </button>
                      <button 
                        onClick={() => setSelectedIssueFilter("tone")}
                        className={`text-xs px-2.5 py-1 rounded font-medium transition-colors cursor-pointer border ${selectedIssueFilter === "tone" ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-emerald-50/50 border-emerald-100 text-emerald-700 hover:bg-emerald-50'}`}
                      >
                        Style ({getErrorCount("tone")})
                      </button>
                    </div>
                  </div>

                  {/* Dynamic scrollable Corrections Card list */}
                  <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs space-y-4 max-h-[490px] overflow-y-auto font-sans">
                    <div className="flex items-center justify-between border-b pb-2 border-slate-150 font-mono">
                      <span className="font-bold text-slate-850 text-xs uppercase tracking-wider">CORRECTION BOARD</span>
                      <span className="text-slate-400 text-xs">REMAINING: {result?.corrections.length}</span>
                    </div>

                    <div className="space-y-3">
                      {result?.corrections
                        .filter(corr => selectedIssueFilter === "all" || corr.type === selectedIssueFilter)
                        .map((correction, idx) => {
                          const isActiveHighlight = originalHighlightIndex === idx;
                          
                          // Style issue tags
                          let tagStyle = "bg-rose-50 text-rose-800 border-rose-100";
                          let dotStyle = "bg-rose-500";
                          if (correction.type === "grammar") { tagStyle = "bg-blue-50 text-blue-800 border-blue-100"; dotStyle = "bg-blue-500"; }
                          if (correction.type === "punctuation") { tagStyle = "bg-amber-50 text-amber-800 border-amber-100"; dotStyle = "bg-amber-500"; }
                          if (correction.type === "tone") { tagStyle = "bg-emerald-50 text-emerald-800 border-emerald-100"; dotStyle = "bg-emerald-500"; }
                          if (correction.type === "structure") { tagStyle = "bg-indigo-50 text-indigo-800 border-indigo-100"; dotStyle = "bg-indigo-500"; }

                          const isPresentInText = editedRevisedText.toLowerCase().includes(correction.original.toLowerCase());

                          return (
                            <motion.div 
                              key={idx}
                              layoutId={`corr-${idx}`}
                              onMouseEnter={() => setOriginalHighlightIndex(idx)}
                              className={`p-3.5 border rounded-lg text-xs leading-relaxed transition-all flex flex-col gap-2.5 ${
                                isActiveHighlight 
                                  ? "border-slate-805 bg-slate-50/40 ring-1 ring-slate-805" 
                                  : "border-slate-150 bg-white hover:border-slate-305"
                              }`}
                            >
                              <div className="flex justify-between items-center font-mono">
                                <span className={`text-[9px] font-bold tracking-widest uppercase border px-2 py-0.5 rounded flex items-center gap-1 ${tagStyle}`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${dotStyle}`} />
                                  {correction.type}
                                </span>
                                <span className="text-[10px] text-slate-400">#0{idx + 1}</span>
                              </div>

                              <div className="grid grid-cols-2 gap-2 p-2 bg-slate-50 border border-slate-150 rounded text-[11px] leading-relaxed font-sans">
                                <div className="text-rose-705 font-medium">
                                  <span className="block text-[8px] font-mono font-bold text-slate-405 uppercase tracking-widest">ORIGINAL</span>
                                  <del className="no-underline line-through">{correction.original}</del>
                                </div>
                                <div className="text-emerald-800 font-semibold border-l border-slate-200 pl-2">
                                  <span className="block text-[8px] font-mono font-bold text-slate-405 uppercase tracking-widest">REVISED</span>
                                  <ins className="no-underline">{correction.corrected}</ins>
                                </div>
                              </div>

                              <div className="text-slate-650 font-medium">
                                <span className="font-semibold text-slate-850">Grammar Tip:</span> {correction.explanation}
                              </div>

                              {isPresentInText && (
                                <button
                                  onClick={() => handleApplyCorrection(correction)}
                                  className="w-full bg-slate-850 hover:bg-slate-950 text-white font-semibold py-1.5 px-3 rounded cursor-pointer transition-colors text-[10px] uppercase tracking-wider"
                                >
                                  Apply inline patch
                                </button>
                              )}
                            </motion.div>
                          );
                        })}

                      {result?.corrections.filter(corr => selectedIssueFilter === "all" || corr.type === selectedIssueFilter).length === 0 && (
                        <div className="text-center py-8 text-slate-450 text-xs">
                          No remaining warnings of category <strong className="capitalize">{selectedIssueFilter}</strong>.
                        </div>
                      )}
                    </div>
                  </div>

                </div>

              </div>

            </motion.div>
          )}
        </AnimatePresence>
      </main>

            {/* Simulated Android OS Bottom System Navigation Bar */}
            {viewportMode === "android" && (
              <div className="h-11 bg-slate-950 flex items-center justify-around px-8 shrink-0 border-t border-slate-800/40 z-40 select-none">
                {/* Back Button (Triangle) */}
                <button 
                  onClick={() => {
                    if (showHistory) setShowHistory(false);
                    else if (result) setResult(null);
                    else alert("Already at the Home Screen of CP PROOF READER APK.");
                  }}
                  className="w-10 h-10 rounded-full hover:bg-slate-800 flex items-center justify-center transition-colors group cursor-pointer border-0 p-0 m-0 bg-transparent"
                  title="Android Back"
                >
                  <ArrowLeft className="w-4 h-4 text-slate-400 group-hover:text-white transition-colors" />
                </button>
                {/* Home Button (Circle) */}
                <button 
                  onClick={() => {
                    setResult(null);
                    setShowHistory(false);
                  }}
                  className="w-10 h-10 rounded-full hover:bg-slate-800 flex items-center justify-center transition-colors group cursor-pointer border-0 p-0 m-0 bg-transparent"
                  title="Android Home"
                >
                  <div className="w-4 h-4 rounded-full border-2 border-slate-400 group-hover:border-white transition-colors" />
                </button>
                {/* Recents Button (Square) */}
                <button 
                  onClick={() => setShowHistory(true)}
                  className="w-10 h-10 rounded-full hover:bg-slate-800 flex items-center justify-center transition-colors group cursor-pointer border-0 p-0 m-0 bg-transparent"
                  title="Android Records"
                >
                  <div className="w-3.5 h-3.5 border-2 border-slate-400 rounded-xs group-hover:border-white transition-colors" />
                </button>
              </div>
            )}

          </div>
        </div>
      </div>

      {/* Elegant minimalist footer */}
      <footer className="h-10 bg-white border-t border-slate-200 px-6 flex items-center justify-between text-[11px] text-slate-400 shrink-0 font-mono">
        <p className="flex items-center gap-4">
          <span>WORDS: <strong className="text-slate-650 font-bold">{wordCount}</strong></span>
          <span className="text-slate-200">|</span>
          <span>CHARS: <strong className="text-slate-650 font-bold">{charCount}</strong></span>
          {result && (
            <>
              <span className="text-slate-200">|</span>
              <span>READABILITY SCORE: <strong className="text-slate-650 font-bold">{result.readabilityScore}%</strong></span>
            </>
          )}
        </p>
        <div className="flex items-center gap-1.5 text-emerald-600 font-semibold">
          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
          <span>PROOFSYSTEM ACTIVE</span>
        </div>
      </footer>

      {/* Interactive APK Compilation Guide Dialog */}
      <AnimatePresence>
        {showAndroidInfo && (
          <div className="fixed inset-0 bg-slate-900/65 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl w-full max-w-lg shadow-[0_30px_70px_rgba(0,0,0,0.3)] overflow-hidden flex flex-col border border-slate-200 animate-in fade-in zoom-in-95 duration-200 text-left select-text"
            >
              <div className="p-6 bg-linear-to-r from-indigo-900 to-indigo-800 text-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-500/30 rounded-xl flex items-center justify-center border border-indigo-400/20">
                    <Smartphone className="w-5 h-5 text-indigo-400 animate-bounce" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm sm:text-base tracking-wide uppercase font-mono">CP PROOF READER APK</h3>
                    <p className="text-[11px] text-indigo-200 font-medium">Official Android Build Guide v1.0.0</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowAndroidInfo(false)}
                  className="p-1.5 bg-indigo-950/40 hover:bg-indigo-950/70 border border-indigo-400/10 rounded-full text-indigo-200 hover:text-white transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4 max-h-[500px] overflow-y-auto">
                <div className="bg-amber-50 border border-amber-100 rounded-lg p-3.5 flex gap-3 text-[11px] leading-relaxed text-amber-900">
                  <Sparkles className="w-4 h-4 text-amber-600 mt-0.5 shrink-0 animate-pulse" />
                  <div>
                    <span className="font-bold uppercase tracking-wider block mb-1">AUTOMATED FOR MOBILE APK</span>
                    This application was meticulously optimized to run inside mobile APK wrapper clients (supporting offline buffers, instant cameras, touch-gestures, and multi-threaded image scanners).
                  </div>
                </div>

                <div className="space-y-3.5">
                  <h4 className="font-bold text-xs uppercase text-slate-400 tracking-wider font-mono">Fast Compilation Routine</h4>
                  
                  <div className="space-y-4">
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-705 text-[10px] font-bold flex items-center justify-center">1</span>
                        <span className="text-xs font-bold text-slate-750 uppercase tracking-wide">Generate Static Assets</span>
                      </div>
                      <p className="text-[11px] text-slate-500 pl-6 leading-relaxed">
                        Compile the React frontend into highly-optimized web components:
                      </p>
                      <div className="bg-slate-900 text-teal-400 text-[10.5px] font-mono px-3 py-1.5 rounded mt-2 ml-6 select-all border border-slate-950">
                        npm run build
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-705 text-[10px] font-bold flex items-center justify-center">2</span>
                        <span className="text-xs font-bold text-slate-750 uppercase tracking-wide">Initialize Capacitor CLI</span>
                      </div>
                      <p className="text-[11px] text-slate-500 pl-6 leading-relaxed">
                        Integrate official Android cross-platform runtime engine to sync web assets:
                      </p>
                      <div className="bg-slate-900 text-teal-400 text-[10.5px] font-mono px-3 py-1.5 rounded mt-1.5 ml-6 select-all border border-slate-950">
                        npx cap init "CP PROOF READER" "com.cpproofreader.app" --web-dir=dist
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-705 text-[10px] font-bold flex items-center justify-center">3</span>
                        <span className="text-xs font-bold text-slate-750 uppercase tracking-wide">Add Native Android platform</span>
                      </div>
                      <p className="text-[11px] text-slate-500 pl-6 leading-relaxed">
                        Mount the gradle and manifest configurations for APK compilation:
                      </p>
                      <div className="bg-slate-900 text-teal-400 text-[10.5px] font-mono px-3 py-1.5 rounded mt-1.5 ml-6 select-all border border-slate-950">
                        npm install @capacitor/android && npx cap add android
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-250 rounded-lg p-3.5">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-705 text-[10px] font-bold flex items-center justify-center">4</span>
                        <span className="text-xs font-bold text-slate-755 uppercase tracking-wide">Compile & Run APK</span>
                      </div>
                      <p className="text-[11px] text-slate-500 pl-6 leading-relaxed">
                        Sync your code additions and open native Android Studio to compile standard .apk:
                      </p>
                      <div className="bg-slate-900 text-teal-400 text-[10.5px] font-mono px-3 py-1.5 rounded mt-1.5 ml-6 select-all border border-slate-950">
                        npx cap sync android && npx cap open android
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 flex gap-3 text-xs leading-relaxed text-indigo-900 mt-4 font-medium items-center">
                  <UserCheck className="w-5 h-5 text-indigo-600 shrink-0" />
                  <div>
                    This web client syncs layout transformations automatically so your APK is instantly up-to-date. Thank you for using <strong className="text-indigo-950">CP PROOF READER</strong>!
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-150 flex justify-end gap-2.5 shrink-0">
                <button
                  onClick={() => setShowAndroidInfo(false)}
                  className="px-4 py-2 bg-indigo-600 text-white font-bold text-xs uppercase tracking-wide rounded-md hover:bg-indigo-700 active:bg-indigo-800 transition-colors cursor-pointer shadow-sm shadow-indigo-200"
                >
                  Got it! Let's Test
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
