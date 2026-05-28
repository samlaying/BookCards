"use client";

import React, { useState, useCallback } from "react";
import { useDropzone, type FileRejection } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import { ProgressBar } from "@/components/ui";

const ACCEPTED_EXTENSIONS: Record<string, string[]> = {
  "application/pdf": [".pdf"],
  "application/epub+zip": [".epub"],
  "text/plain": [".txt"],
  "text/markdown": [".md"],
};

const MAX_SIZE = 50 * 1024 * 1024; // 50 MB

interface UploadedFileInfo {
  file: File;
  name: string;
  size: string;
  type: string;
}

interface DropZoneProps {
  onFileAccepted: (file: File) => void;
  uploadedFile?: File | null;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileIcon(type: string): React.ReactNode {
  if (type.includes("pdf")) {
    return (
      <svg className="w-10 h-10" viewBox="0 0 40 40" fill="none">
        <rect width="40" height="40" rx="8" fill="#ef4444" fillOpacity="0.1" />
        <path d="M12 8h10l6 6v18a2 2 0 01-2 2H12a2 2 0 01-2-2V10a2 2 0 012-2z" fill="#ef4444" fillOpacity="0.3" />
        <path d="M22 8v6h6" stroke="#ef4444" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <text x="20" y="28" textAnchor="middle" fill="#ef4444" fontSize="8" fontWeight="bold">PDF</text>
      </svg>
    );
  }
  if (type.includes("epub")) {
    return (
      <svg className="w-10 h-10" viewBox="0 0 40 40" fill="none">
        <rect width="40" height="40" rx="8" fill="#10b981" fillOpacity="0.1" />
        <path d="M10 10h20v20H10z" fill="#10b981" fillOpacity="0.2" rx="2" />
        <path d="M14 16h12M14 20h12M14 24h8" stroke="#10b981" strokeWidth="1.5" strokeLinecap="round" />
        <text x="20" y="32" textAnchor="middle" fill="#10b981" fontSize="7" fontWeight="bold">EPUB</text>
      </svg>
    );
  }
  return (
    <svg className="w-10 h-10" viewBox="0 0 40 40" fill="none">
      <rect width="40" height="40" rx="8" fill="#3b82f6" fillOpacity="0.1" />
      <path d="M10 10h20v20H10z" fill="#3b82f6" fillOpacity="0.2" rx="2" />
      <path d="M14 16h12M14 20h12M14 24h8" stroke="#3b82f6" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export default function DropZone({ onFileAccepted, uploadedFile }: DropZoneProps) {
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileInfo, setFileInfo] = useState<UploadedFileInfo | null>(null);

  const simulateUpload = useCallback(
    (file: File) => {
      setIsUploading(true);
      setUploadProgress(0);
      setError(null);

      let progress = 0;
      const interval = setInterval(() => {
        progress += Math.random() * 15 + 5;
        if (progress >= 100) {
          progress = 100;
          clearInterval(interval);
          setIsUploading(false);
          setFileInfo({
            file,
            name: file.name,
            size: formatFileSize(file.size),
            type: file.type || "unknown",
          });
          onFileAccepted(file);
        }
        setUploadProgress(Math.min(progress, 100));
      }, 200);
    },
    [onFileAccepted],
  );

  const onDrop = useCallback(
    (acceptedFiles: File[], fileRejections: FileRejection[]) => {
      if (fileRejections.length > 0) {
        const firstError = fileRejections[0].errors[0];
        if (firstError.message.includes("size") || firstError.code === "file-too-large") {
          setError("File size exceeds 50MB limit");
        } else {
          setError("Unsupported file type. Accepted: .pdf, .epub, .txt, .md");
        }
        return;
      }

      if (acceptedFiles.length > 0) {
        setError(null);
        simulateUpload(acceptedFiles[0]);
      }
    },
    [simulateUpload],
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: ACCEPTED_EXTENSIONS,
    maxSize: MAX_SIZE,
    multiple: false,
    disabled: isUploading,
  });

  const rootProps = getRootProps();
  const inputProps = getInputProps();

  const clearFile = useCallback(() => {
    setFileInfo(null);
    setUploadProgress(0);
    setError(null);
  }, []);

  const borderAnimation = isDragActive
    ? isDragReject
      ? "border-red-400 bg-red-50/50 dark:bg-red-900/10"
      : "border-indigo-500 bg-indigo-50/50 dark:bg-indigo-900/10"
    : "border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800/50";

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div
        {...rootProps}
        className={`
          relative cursor-pointer rounded-2xl border-2 border-dashed p-12
          transition-colors duration-300
          ${borderAnimation}
          ${isUploading ? "pointer-events-none" : ""}
          ${fileInfo ? "border-solid" : ""}
        `}
      >
        <input {...inputProps} />

        {/* Animated border glow on drag-over */}
        <AnimatePresence>
          {isDragActive && !isDragReject && (
            <motion.div
              className="absolute inset-0 rounded-2xl pointer-events-none"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={{
                boxShadow: "0 0 30px 5px rgba(79, 70, 229, 0.3), inset 0 0 30px 5px rgba(79, 70, 229, 0.05)",
              }}
            />
          )}
        </AnimatePresence>

        {!fileInfo && !isUploading && (
          <div className="flex flex-col items-center text-center">
            <motion.div
              animate={isDragActive ? { y: -8, scale: 1.1 } : { y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
            >
              <svg
                className="w-16 h-16 text-muted-foreground mb-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                />
              </svg>
            </motion.div>

            <h3 className="text-lg font-semibold text-foreground mb-2">
              {isDragActive
                ? isDragReject
                  ? "This file type is not supported"
                  : "Drop your book here"
                : "Drag & drop your book here"}
            </h3>
            <p className="text-sm text-muted mb-4">
              or click to browse files
            </p>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="px-2 py-1 bg-surface rounded-md font-mono">.pdf</span>
              <span className="px-2 py-1 bg-surface rounded-md font-mono">.epub</span>
              <span className="px-2 py-1 bg-surface rounded-md font-mono">.txt</span>
              <span className="px-2 py-1 bg-surface rounded-md font-mono">.md</span>
              <span className="text-muted-foreground">|</span>
              <span>Max 50MB</span>
            </div>
          </div>
        )}

        {/* Upload progress */}
        {isUploading && (
          <motion.div
            className="flex flex-col items-center text-center"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="w-16 h-16 mb-4 relative">
              <motion.div
                className="w-16 h-16 rounded-full border-4 border-indigo-100 dark:border-indigo-900"
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              >
                <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-indigo-500" />
              </motion.div>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                  {Math.round(uploadProgress)}%
                </span>
              </div>
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-1">Uploading...</h3>
            <p className="text-sm text-muted mb-4">Please wait while your file is being processed</p>
            <div className="w-full max-w-xs">
              <ProgressBar progress={uploadProgress} color="bg-indigo-500" height={6} />
            </div>
          </motion.div>
        )}

        {/* File info after upload */}
        {fileInfo && !isUploading && (
          <motion.div
            className="flex items-center gap-4"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {getFileIcon(fileInfo.type)}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{fileInfo.name}</p>
              <p className="text-xs text-muted-foreground">{fileInfo.size}</p>
            </div>
            <motion.div
              className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 500, damping: 15 }}
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </motion.div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                clearFile();
              }}
              className="p-1.5 rounded-lg text-muted hover:text-danger hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </motion.div>
        )}
      </div>

      {/* Error message */}
      <AnimatePresence>
        {error && (
          <motion.div
            className="mt-3 flex items-center gap-2 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 rounded-lg px-4 py-2"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            {error}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
