
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Upload, File, X, Check } from 'lucide-react';
import { useUploadFileMutation } from '../services/api';

interface FileDropZoneProps {
  onFilesSelect?: (files: File[]) => void;
  acceptedTypes?: string[];
  maxFiles?: number;
  maxSizeInMB?: number;
}

interface FileItem {
  file: File;
  id: string;
  status: 'uploading' | 'complete' | 'error' | 'pending';
}

const FileDropZone: React.FC<FileDropZoneProps> = ({
  onFilesSelect,
  acceptedTypes = ['*'],
  maxFiles = 1, // default to 1 file only
  maxSizeInMB = 10
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [uploadFile, { isLoading }] = useUploadFileMutation();
  const [isLoadingScreen, setIsLoadingScreen] = useState(true);
  const [fileVisualState, setFileVisualState] = useState<Record<string, 'loader' | 'check' | undefined>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragCounter = useRef(0);

  useEffect(() => {
    // Simulate loading screen for 1 second
    const timer = setTimeout(() => setIsLoadingScreen(false), 1000);
    return () => clearTimeout(timer);
  }, []);

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current++;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragOver(true);
    }
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current--;
    if (dragCounter.current === 0) {
      setIsDragOver(false);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const validateFile = (file: File): boolean => {
    if (file.size > maxSizeInMB * 1024 * 1024) {
      return false;
    }
    if (acceptedTypes.includes('*')) {
      return true;
    }
    return acceptedTypes.some(type => 
      file.type.match(type) || file.name.toLowerCase().endsWith(type.replace('*', ''))
    );
  };

  const processFiles = useCallback((fileList: FileList) => {
    // Only take the first valid file
    const validFiles = Array.from(fileList).filter(validateFile).slice(0, 1);
    const newFiles: FileItem[] = validFiles.map(file => ({
      file,
      id: Math.random().toString(36).substr(2, 9),
      status: 'pending'
    }));
    setFiles(newFiles); // always replace, not append
    // Show loader and then check for the file
    newFiles.forEach((fileItem) => {
      setFileVisualState(prev => ({ ...prev, [fileItem.id]: 'loader' }));
      setTimeout(() => {
        setFileVisualState(prev => ({ ...prev, [fileItem.id]: 'check' }));
      }, 1000);
    });
    if (onFilesSelect) {
      onFilesSelect(validFiles);
    }
  }, [maxSizeInMB, acceptedTypes, onFilesSelect]);

  const handleUploadAll = async () => {
    if (files.length === 0) return;
    const formData = new FormData();
    files.forEach((fileItem) => {
      formData.append('files', fileItem.file);
    });
    // Debug: log FormData content
    console.log('FormData before upload:', files);
    debugger;
    setFiles(prev => prev.map(f => ({ ...f, status: 'uploading' })));
    try {
      const response = await uploadFile(formData).unwrap();
      setFiles(prev => prev.map(f => ({ ...f, status: 'complete' })));
      // Debug: log upload response
      console.log('Upload response:', response);
      debugger;
    } catch (error) {
      setFiles(prev => prev.map(f => ({ ...f, status: 'error' })));
      // Debug: log upload error
      console.error('Upload error:', error);
      debugger;
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    dragCounter.current = 0;
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  }, [processFiles]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files);
    }
  }, [processFiles]);

  const removeFile = useCallback((id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  }, []);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="w-full max-w-2xl mx-auto p-6">
      {isLoadingScreen ? (
        <div className="flex items-center justify-center h-40">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-500 border-t-transparent"></div>
        </div>
      ) : (
        <>
          {/* Dropzone */}
          <div
            className={`
              relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300
              ${isDragOver 
                ? 'border-blue-500 bg-blue-50 scale-105' 
                : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50'
              }
            `}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={handleFileSelect}
              accept={acceptedTypes.join(',')}
            />
            <div className={`transition-all duration-300 ${isDragOver ? 'scale-110' : 'scale-100'}`}>
              <Upload 
                className={`mx-auto h-12 w-12 mb-4 transition-colors duration-300 ${
                  isDragOver ? 'text-blue-500' : 'text-gray-400'
                }`} 
              />
              <h3 className="text-lg font-semibold text-gray-700 mb-2">
                גרור קבצים לכאן או לחץ לבחירה
              </h3>
              <p className="text-sm text-gray-500 mb-2">
                עד {maxFiles} קבצים, מקסימום {maxSizeInMB}MB לקובץ
              </p>
              <p className="text-xs text-gray-400">
                {acceptedTypes.includes('*') ? 'כל סוגי הקבצים' : acceptedTypes.join(', ')}
              </p>
            </div>
            {isDragOver && (
              <div className="absolute inset-0 bg-blue-500 bg-opacity-10 rounded-xl flex items-center justify-center">
                <div className="text-blue-600 font-semibold text-lg">
                  שחרר כאן
                </div>
              </div>
            )}
          </div>
          {/* File list */}
          {files.length > 0 && (
            <div className="mt-6 space-y-3">
              <h4 className="text-sm font-medium text-gray-700">קבצים שנבחרו:</h4>
              {files.map((fileItem) => (
                <div
                  key={fileItem.id}
                  className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200"
                >
                  <div className="flex items-center space-x-3 rtl:space-x-reverse">
                    <File className="h-8 w-8 text-blue-500" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {fileItem.file.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatFileSize(fileItem.file.size)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    {fileVisualState[fileItem.id] === 'loader' && (
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-500 border-t-transparent"></div>
                    )}
                    {fileVisualState[fileItem.id] === 'check' && (
                      <Check className="h-4 w-4 text-green-500" />
                    )}
                    <button
                      onClick={() => removeFile(fileItem.id)}
                      className="p-1 text-gray-400 hover:text-red-500 transition-colors duration-200"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          {/* Upload button */}
          {files.length > 0 && (
            <button
              onClick={handleUploadAll}
              className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg shadow hover:bg-blue-700 transition disabled:opacity-50 flex items-center justify-center"
              disabled={isLoading || files.some(f => f.status === 'uploading')}
            >
              {isLoading && (
                <span className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent ml-2"></span>
              )}
              העלה את כל הקבצים
            </button>
          )}
        </>
      )}
    </div>
  );
};

export default FileDropZone;