"use client";

import React, { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CATEGORY_OPTIONS } from "@/lib/types";

export interface BookMetadata {
  title: string;
  author: string;
  categoryTags: string[];
  coverUrl: string;
  totalPages: number;
  totalChars: number;
}

interface BookMetadataFormProps {
  initialMetadata?: Partial<BookMetadata>;
  onChange: (metadata: BookMetadata) => void;
}

export default function BookMetadataForm({ initialMetadata, onChange }: BookMetadataFormProps) {
  const [title, setTitle] = useState(initialMetadata?.title ?? "");
  const [author, setAuthor] = useState(initialMetadata?.author ?? "");
  const [categoryTags, setCategoryTags] = useState<string[]>(initialMetadata?.categoryTags ?? []);
  const [coverUrl, setCoverUrl] = useState(initialMetadata?.coverUrl ?? "");
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [titleError, setTitleError] = useState<string | null>(null);

  const emitChange = useCallback(
    (updates: Partial<BookMetadata>) => {
      const meta: BookMetadata = {
        title: updates.title ?? title,
        author: updates.author ?? author,
        categoryTags: updates.categoryTags ?? categoryTags,
        coverUrl: updates.coverUrl ?? coverUrl,
        totalPages: initialMetadata?.totalPages ?? 0,
        totalChars: initialMetadata?.totalChars ?? 0,
      };
      onChange(meta);
    },
    [title, author, categoryTags, coverUrl, initialMetadata, onChange],
  );

  const handleTitleChange = (value: string) => {
    setTitle(value);
    if (value.trim().length === 0) {
      setTitleError("Title is required");
    } else {
      setTitleError(null);
    }
    emitChange({ title: value });
  };

  const handleAuthorChange = (value: string) => {
    setAuthor(value);
    emitChange({ author: value });
  };

  const toggleTag = (tag: string) => {
    const newTags = categoryTags.includes(tag)
      ? categoryTags.filter((t) => t !== tag)
      : [...categoryTags, tag];
    setCategoryTags(newTags);
    emitChange({ categoryTags: newTags });
  };

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setCoverPreview(dataUrl);
      setCoverUrl(dataUrl);
      emitChange({ coverUrl: dataUrl });
    };
    reader.readAsDataURL(file);
  };

  const removeCover = () => {
    setCoverPreview(null);
    setCoverUrl("");
    emitChange({ coverUrl: "" });
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6">
      {/* Title */}
      <div>
        <label className="block text-sm font-medium text-foreground mb-1.5">
          Title <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          onBlur={() => {
            if (!title.trim()) setTitleError("Title is required");
          }}
          placeholder="Enter book title"
          className={`
            w-full px-4 py-2.5 rounded-lg border text-sm
            bg-white dark:bg-gray-800
            placeholder-muted-foreground
            transition-colors duration-200
            focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent
            ${titleError ? "border-red-400 dark:border-red-500" : "border-gray-300 dark:border-gray-600"}
          `}
        />
        <AnimatePresence>
          {titleError && (
            <motion.p
              className="mt-1 text-xs text-red-500"
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
            >
              {titleError}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Author */}
      <div>
        <label className="block text-sm font-medium text-foreground mb-1.5">
          Author
        </label>
        <input
          type="text"
          value={author}
          onChange={(e) => handleAuthorChange(e.target.value)}
          placeholder="Enter author name"
          className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 text-sm bg-white dark:bg-gray-800 placeholder-muted-foreground transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
        />
      </div>

      {/* Category Tags */}
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">
          Category Tags
        </label>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_OPTIONS.map((tag) => {
            const isSelected = categoryTags.includes(tag);
            return (
              <motion.button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={`
                  px-3 py-1.5 rounded-full text-sm font-medium
                  transition-colors duration-200
                  ${
                    isSelected
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                  }
                `}
                whileTap={{ scale: 0.95 }}
              >
                {tag}
              </motion.button>
            );
          })}
        </div>
        {categoryTags.length > 0 && (
          <p className="mt-2 text-xs text-muted-foreground">
            {categoryTags.length} tag{categoryTags.length > 1 ? "s" : ""} selected
          </p>
        )}
      </div>

      {/* Cover Image */}
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">
          Cover Image <span className="text-muted-foreground font-normal">(optional)</span>
        </label>
        <div className="flex items-start gap-4">
          {/* Preview */}
          <div className="relative w-24 h-32 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600 flex items-center justify-center overflow-hidden bg-surface">
            {coverPreview ? (
              <>
                <img
                  src={coverPreview}
                  alt="Cover preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={removeCover}
                  className="absolute top-1 right-1 p-0.5 bg-black/50 rounded-full text-white hover:bg-black/70 transition-colors"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </>
            ) : (
              <svg className="w-8 h-8 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            )}
          </div>

          {/* Upload button */}
          <div className="flex-1">
            <label
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-sm font-medium text-foreground bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              Upload Cover
              <input
                type="file"
                accept="image/*"
                onChange={handleCoverUpload}
                className="hidden"
              />
            </label>
            <p className="mt-2 text-xs text-muted-foreground">
              Supports JPG, PNG, WebP. Recommended ratio 3:4.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
