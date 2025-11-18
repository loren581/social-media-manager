import React, { useState, useRef } from 'react';
import Textarea from './Textarea';
import Button from './Button';
import { useAppContext } from '../../../context/AppContext';

interface MediaUploadFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  rows?: number;
}

const MediaUploadField: React.FC<MediaUploadFieldProps> = ({
  label,
  value,
  onChange,
  placeholder = "Add URLs or upload images...",
  required = false,
  rows = 3
}) => {
  const { currentUserId } = useAppContext();
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (files: FileList) => {
    if (!files.length || !currentUserId) return;

    try {
      setUploading(true);
      const uploadedUrls: string[] = [];
      
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setUploadProgress(prev => [...prev, `Uploading ${file.name}...`]);

        // Get Cloudinary signature
        const signResponse = await fetch('/api/cloudinary/sign', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            folder: 'instagram-posts',
            firebaseUid: currentUserId 
          }),
        });

        if (!signResponse.ok) {
          throw new Error(`Failed to get upload signature for ${file.name}`);
        }

        const signData = await signResponse.json();

        // Upload to Cloudinary
        const { uploadSigned } = await import('../../../lib/cloudinary-client');
        const uploadResult = await uploadSigned(file, signData);
        
        uploadedUrls.push(uploadResult.secure_url);
        setUploadProgress(prev => 
          prev.map(p => p.includes(file.name) ? `✅ ${file.name} uploaded` : p)
        );
      }

      // Add uploaded URLs to the textarea
      const currentUrls = value.split('\n').filter(url => url.trim());
      const newUrls = [...currentUrls, ...uploadedUrls];
      onChange(newUrls.join('\n'));

    } catch (error: any) {
      console.error('Upload error:', error);
      alert(`Upload failed: ${error.message}`);
    } finally {
      setUploading(false);
      setUploadProgress([]);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFileUpload(e.target.files);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files) {
      handleFileUpload(e.dataTransfer.files);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const clearAll = () => {
    onChange('');
  };

  const urlCount = value.split('\n').filter(url => url.trim()).length;

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-gray-300">
        {label}
        {required && <span className="text-red-400 ml-1">*</span>}
      </label>

      {/* Upload area */}
      <div 
        className="border-2 border-dashed border-gray-600 rounded-lg p-4 hover:border-gray-500 transition-colors"
        onDrop={handleDrop}
        onDragOver={handleDragOver}
      >
        <div className="flex flex-col items-center space-y-3">
          <div className="flex items-center space-x-2">
            <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <span className="text-sm text-gray-400">
              Drop images here or click to upload
            </span>
          </div>

          <div className="flex space-x-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? 'Uploading...' : 'Choose Files'}
            </Button>
            
            {urlCount > 0 && (
              <Button
                type="button"
                variant="secondary" 
                size="sm"
                onClick={clearAll}
                disabled={uploading}
              >
                Clear All ({urlCount})
              </Button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,video/*"
            onChange={handleFileInputChange}
            className="hidden"
          />
        </div>

        {/* Upload progress */}
        {uploadProgress.length > 0 && (
          <div className="mt-3 space-y-1">
            {uploadProgress.map((progress, index) => (
              <div key={index} className="text-xs text-gray-400">
                {progress}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Textarea for URLs */}
      <Textarea
        label=""
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        required={required}
        className="font-mono text-sm"
      />

      {/* Helper text */}
      <div className="text-xs text-gray-400 space-y-1">
        <div>• Upload images/videos directly or paste URLs (one per line)</div>
        <div>• Supports: JPG, PNG, MP4, MOV</div>
        <div>• Instagram requirements: Images 1:1 to 4:5 ratio, max 8MB</div>
        {urlCount > 0 && (
          <div className="text-primary-400">
            📁 {urlCount} media file{urlCount !== 1 ? 's' : ''} ready
          </div>
        )}
      </div>
    </div>
  );
};

export default MediaUploadField;