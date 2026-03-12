import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Beaker, Info, Lock, Unlock } from 'lucide-react';
import { db } from './firebase';
import { collection, query, where, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { UploadModal } from './components/UploadModal';
import { ExperimentCard } from './components/ExperimentCard';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: undefined,
      email: undefined,
      emailVerified: undefined,
      isAnonymous: undefined,
      tenantId: undefined,
      providerInfo: []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export default function App() {
  const [selectedClass, setSelectedClass] = useState<number>(1);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [experiments, setExperiments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMasterMode, setIsMasterMode] = useState(false);

  useEffect(() => {
    setIsLoading(true);
    const q = query(
      collection(db, 'experiments'),
      where('classNumber', '==', selectedClass),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setExperiments(data);
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching experiments:", error);
      setIsLoading(false);
      handleFirestoreError(error, OperationType.LIST, 'experiments');
    });

    return () => unsubscribe();
  }, [selectedClass]);

  const toggleMasterMode = () => {
    if (isMasterMode) {
      setIsMasterMode(false);
    } else {
      const pwd = window.prompt('교사 인증 비밀번호 4자리를 입력하세요.');
      if (pwd === '2407') {
        setIsMasterMode(true);
        alert('마스터 모드가 활성화되었습니다. 게시물을 삭제할 수 있습니다.');
      } else if (pwd !== null) {
        alert('비밀번호가 일치하지 않습니다.');
      }
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'experiments', id));
    } catch (error) {
      console.error('Delete error:', error);
      handleFirestoreError(error, OperationType.DELETE, `experiments/${id}`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-sm">
              <Beaker size={20} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-gray-900">끓는점 공유 보드</h1>
              <p className="text-xs text-gray-500 font-medium">물의 양과 끓는점의 관계</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <button
              onClick={toggleMasterMode}
              className={`p-2 rounded-full transition-colors ${isMasterMode ? 'bg-red-100 text-red-600' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'}`}
              title={isMasterMode ? "마스터 모드 종료" : "교사 마스터 모드"}
            >
              {isMasterMode ? <Unlock size={20} /> : <Lock size={20} />}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Class Selector */}
        <div className="mb-8">
          <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3">반 선택</h2>
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(num => (
              <button
                key={num}
                onClick={() => setSelectedClass(num)}
                className={`px-4 py-2 rounded-full text-sm font-bold transition-all ${
                  selectedClass === num 
                    ? 'bg-gray-900 text-white shadow-md scale-105' 
                    : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                }`}
              >
                {num}반
              </button>
            ))}
          </div>
        </div>

        {/* Info Banner */}
        <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 mb-8 flex items-start gap-3">
          <Info className="text-blue-500 shrink-0 mt-0.5" size={20} />
          <div>
            <h3 className="text-sm font-bold text-blue-900 mb-1">실험 목표</h3>
            <p className="text-sm text-blue-800">
              각 모둠에서 측정한 물의 양과 끓는점 데이터를 비교해 보세요. 
              <strong>물의 양이 달라도 끓는점은 변하지 않는다</strong>는 사실을 확인할 수 있습니다.
            </p>
          </div>
        </div>

        {/* Action Bar */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">
            {selectedClass}반 실험 결과 <span className="text-gray-400 text-lg font-medium ml-2">{experiments.length}개</span>
          </h2>
          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white font-bold rounded-xl shadow-sm hover:bg-blue-700 hover:shadow transition-all active:scale-95"
          >
            <Plus size={20} />
            <span className="hidden sm:inline">결과 공유하기</span>
            <span className="sm:hidden">공유</span>
          </button>
        </div>

        {/* Content Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="bg-white rounded-2xl shadow-sm border border-gray-100 h-80 animate-pulse">
                <div className="h-48 bg-gray-200 rounded-t-2xl"></div>
                <div className="p-5 space-y-4">
                  <div className="h-16 bg-gray-100 rounded-xl"></div>
                  <div className="h-4 bg-gray-100 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        ) : experiments.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            <AnimatePresence>
              {experiments.map(exp => (
                <ExperimentCard 
                  key={exp.id} 
                  data={exp} 
                  isMasterMode={isMasterMode}
                  onDelete={handleDelete}
                />
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <div className="bg-white border-2 border-dashed border-gray-200 rounded-3xl p-12 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center text-gray-400 mb-4">
              <Beaker size={32} />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">아직 공유된 결과가 없어요</h3>
            <p className="text-gray-500 max-w-sm mb-6">
              {selectedClass}반의 첫 번째 실험 결과를 공유해주세요!
            </p>
            <button
              onClick={() => setIsUploadModalOpen(true)}
              className="px-6 py-2.5 bg-gray-900 text-white font-bold rounded-full hover:bg-gray-800 transition-colors"
            >
              결과 공유하기
            </button>
          </div>
        )}
      </main>

      <UploadModal 
        isOpen={isUploadModalOpen} 
        onClose={() => setIsUploadModalOpen(false)} 
        selectedClass={selectedClass}
      />
    </div>
  );
}
