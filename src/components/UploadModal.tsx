import React, { useState, useRef } from 'react';
import { X, Upload, Image as ImageIcon } from 'lucide-react';
import { compressImage } from '../utils/image';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { handleFirestoreError } from '../App';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedClass: number;
}

export const UploadModal: React.FC<UploadModalProps> = ({ isOpen, onClose, selectedClass }) => {
  const [groupNumber, setGroupNumber] = useState<number>(1);
  const [authorName, setAuthorName] = useState<string>('');
  const [waterVolume, setWaterVolume] = useState<string>('');
  const [boilingPoint, setBoilingPoint] = useState<string>('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 10 * 1024 * 1024) {
        setError('파일 크기는 10MB 이하여야 합니다.');
        return;
      }
      setPhotoFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoFile) {
      setError('그래프 사진을 업로드해주세요.');
      return;
    }
    if (!authorName.trim()) {
      setError('작성자 이름을 입력해주세요.');
      return;
    }
    if (!waterVolume || isNaN(Number(waterVolume)) || Number(waterVolume) <= 0) {
      setError('올바른 물의 양을 입력해주세요.');
      return;
    }
    if (!boilingPoint || isNaN(Number(boilingPoint)) || Number(boilingPoint) <= 0) {
      setError('올바른 끓는점을 입력해주세요.');
      return;
    }

    setIsUploading(true);
    setError(null);

    try {
      // Compress image
      const base64Photo = await compressImage(photoFile, 800, 0.7);
      
      if (base64Photo.length > 800000) {
        throw new Error('이미지 크기가 너무 큽니다. 다른 사진을 선택하거나 화질을 낮춰주세요.');
      }

      // Save to Firestore
      await addDoc(collection(db, 'experiments'), {
        classNumber: selectedClass,
        groupNumber: Number(groupNumber),
        waterVolume: Number(waterVolume),
        boilingPoint: Number(boilingPoint),
        photoData: base64Photo,
        createdAt: serverTimestamp(),
        authorName: authorName.trim(),
      });

      onClose();
      // Reset form
      setGroupNumber(1);
      setAuthorName('');
      setWaterVolume('');
      setBoilingPoint('');
      setPhotoFile(null);
      setPreviewUrl(null);
    } catch (err: any) {
      console.error('Upload error:', err);
      setError(err.message || '업로드 중 오류가 발생했습니다.');
      if (err.message?.includes('permission') || err.message?.includes('Missing or insufficient permissions')) {
        handleFirestoreError(err, 'create' as any, 'experiments');
      }
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-800">실험 결과 업로드 ({selectedClass}반)</h2>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors">
            <X size={20} />
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto">
          {error && (
            <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100">
              {error}
            </div>
          )}
          
          <form id="upload-form" onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">모둠 선택</label>
                <select 
                  value={groupNumber} 
                  onChange={(e) => setGroupNumber(Number(e.target.value))}
                  className="w-full border border-gray-300 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map(num => (
                    <option key={num} value={num}>{num}모둠</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">작성자 이름</label>
                <input 
                  type="text" 
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="예: 홍길동"
                  className="w-full border border-gray-300 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">물의 양 (ml)</label>
                <input 
                  type="number" 
                  step="0.1"
                  value={waterVolume}
                  onChange={(e) => setWaterVolume(e.target.value)}
                  placeholder="예: 50"
                  className="w-full border border-gray-300 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">끓는점 (°C)</label>
                <input 
                  type="number" 
                  step="0.1"
                  value={boilingPoint}
                  onChange={(e) => setBoilingPoint(e.target.value)}
                  placeholder="예: 100"
                  className="w-full border border-gray-300 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">그래프 사진</label>
              <div 
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center cursor-pointer transition-all ${previewUrl ? 'border-blue-400 bg-blue-50' : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'}`}
              >
                {previewUrl ? (
                  <div className="relative w-full aspect-video rounded-lg overflow-hidden">
                    <img src={previewUrl} alt="Preview" className="w-full h-full object-contain bg-black/5" />
                  </div>
                ) : (
                  <>
                    <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-3">
                      <ImageIcon size={24} />
                    </div>
                    <p className="text-sm font-medium text-gray-700 text-center">사진을 선택하거나 촬영하세요</p>
                    <p className="text-xs text-gray-500 mt-1 text-center">JPG, PNG (최대 10MB)</p>
                  </>
                )}
                <input 
                  type="file" 
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/*" 
                  capture="environment"
                  className="hidden" 
                />
              </div>
            </div>
          </form>
        </div>
        
        <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
          <button 
            type="button" 
            onClick={onClose}
            className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors"
          >
            취소
          </button>
          <button 
            type="submit" 
            form="upload-form"
            disabled={isUploading}
            className="px-5 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-70 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isUploading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                업로드 중...
              </>
            ) : (
              <>
                <Upload size={16} />
                결과 공유하기
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
