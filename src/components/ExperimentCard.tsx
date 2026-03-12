import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Beaker, Thermometer, Trash2 } from 'lucide-react';

interface ExperimentData {
  id: string;
  classNumber: number;
  groupNumber: number;
  waterVolume: number;
  boilingPoint: number;
  photoData: string;
  authorName: string;
  createdAt: any;
}

interface ExperimentCardProps {
  data: ExperimentData;
  isMasterMode?: boolean;
  onDelete?: (id: string) => void;
}

export const ExperimentCard: React.FC<ExperimentCardProps> = ({ data, isMasterMode, onDelete }) => {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = () => {
    if (onDelete && window.confirm('이 실험 결과를 삭제하시겠습니까?')) {
      setIsDeleting(true);
      onDelete(data.id);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.3 }}
      className={`bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow group relative ${isDeleting ? 'opacity-50 pointer-events-none' : ''}`}
    >
      <div className="relative aspect-video bg-gray-100 overflow-hidden">
        <img 
          src={data.photoData} 
          alt={`${data.groupNumber}모둠 그래프`} 
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-sm font-bold text-gray-800 shadow-sm">
          {data.groupNumber}모둠
        </div>
        {isMasterMode && (
          <button
            onClick={handleDelete}
            className="absolute top-3 right-3 bg-red-500/90 hover:bg-red-600 text-white p-2 rounded-full shadow-sm transition-colors z-10"
            title="게시물 삭제"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
      
      <div className="p-5">
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="bg-blue-50 rounded-xl p-3 flex flex-col items-center justify-center">
            <div className="flex items-center gap-1 text-blue-600 mb-1">
              <Beaker size={16} />
              <span className="text-xs font-semibold uppercase tracking-wider">물의 양</span>
            </div>
            <div className="text-xl font-bold text-gray-900">
              {data.waterVolume}<span className="text-sm font-medium text-gray-500 ml-1">ml</span>
            </div>
          </div>
          
          <div className="bg-orange-50 rounded-xl p-3 flex flex-col items-center justify-center">
            <div className="flex items-center gap-1 text-orange-600 mb-1">
              <Thermometer size={16} />
              <span className="text-xs font-semibold uppercase tracking-wider">끓는점</span>
            </div>
            <div className="text-xl font-bold text-gray-900">
              {data.boilingPoint}<span className="text-sm font-medium text-gray-500 ml-1">°C</span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center justify-between text-xs text-gray-500 border-t border-gray-100 pt-3">
          <span className="font-medium">{data.authorName}</span>
          <span>{data.createdAt?.toDate ? new Intl.DateTimeFormat('ko-KR', { 
            month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' 
          }).format(data.createdAt.toDate()) : '방금 전'}</span>
        </div>
      </div>
    </motion.div>
  );
};
