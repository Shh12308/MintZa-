import React, { useState, useEffect } from "react";
import { useSocket } from "../hooks/useSocket"; // Assuming you have a socket hook or just use window.socket if available
import { X, Shield, FileImage, UploadCloud } from "lucide-react";

export default function UploadProgress({ onClose }) {
  // State for 4 steps: { progress: 0-100, status: string, complete: boolean, active: boolean }
  const [steps, setSteps] = useState({
    hive: { label: "Hive AI", color: "bg-indigo-500", progress: 0, active: false, complete: false },
    deep: { label: "DeepAI", color: "bg-amber-500", progress: 0, active: false, complete: false },
    sight: { label: "Sightengine", color: "bg-fuchsia-500", progress: 0, active: false, complete: false },
    s3:   { label: "Cloud Upload", color: "bg-emerald-500", progress: 0, active: false, complete: false }
  });

  const [statusMessage, setStatusMessage] = useState("Initializing...");

  // Listen to Socket Events
  // Adjust this to how you access your socket instance
  useEffect(() => {
    // Example: Assuming socket is available globally or via context
    // const socket = useSocket(); 
    
    // Mock socket listener - REPLACE with your actual socket instance
    const socket = window.socket; 

    if (!socket) return;

    const handleStatus = ({ step, status, progress }) => {
      setStatusMessage(status);

      setSteps(prev => {
        const newSteps = { ...prev };
        
        // Reset all active states
        Object.keys(newSteps).forEach(key => newSteps[key].active = false);

        // Map step numbers (1,2,3,4) from backend to keys
        let key = '';
        if (step === 1) key = 'hive';
        else if (step === 2) key = 'deep';
        else if (step === 3) key = 'sight';
        else if (step === 4) key = 's3';

        // Mark previous steps as complete
        if (step === 1) {}
        if (step === 2) { newSteps.hive.complete = true; newSteps.hive.progress = 100; }
        if (step === 3) { newSteps.hive.complete = true; newSteps.deep.complete = true; newSteps.deep.progress = 100; }
        if (step === 4) { newSteps.hive.complete = true; newSteps.deep.complete = true; newSteps.sight.complete = true; newSteps.sight.progress = 100; }

        if (newSteps[key]) {
          newSteps[key].active = true;
          newSteps[key].progress = progress;
          newSteps[key].complete = progress >= 100;
        }

        return newSteps;
      });
    };

    socket.on('upload-status', handleStatus);

    return () => {
      socket.off('upload-status', handleStatus);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#1e1e1e] border border-white/10 rounded-2xl shadow-2xl w-full max-w-md p-6 relative animate-in fade-in zoom-in duration-300">
        
        {/* Header */}
        <div className="flex justify-between items-start mb-6">
          <div>
            <h3 className="text-white font-bold text-lg flex items-center gap-2">
              <Shield className="w-5 h-5 text-blue-400" />
              Content Check
            </h3>
            <p className="text-gray-400 text-sm mt-1">{statusMessage}</p>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Progress Bars */}
        <div className="space-y-5">
          
          {/* 1. Hive AI */}
          <ProgressBar 
            item={steps.hive} 
            icon={<FileImage size={14} />}
          />

          {/* 2. DeepAI */}
          <ProgressBar 
            item={steps.deep} 
            icon={<FileImage size={14} />}
          />

          {/* 3. Sightengine */}
          <ProgressBar 
            item={steps.sight} 
            icon={<FileImage size={14} />}
          />

          {/* 4. S3 Upload */}
          <ProgressBar 
            item={steps.s3} 
            icon={<UploadCloud size={14} />}
          />

        </div>

      </div>
    </div>
  );
}

// Sub-Component for Individual Bar
function ProgressBar({ item, icon }) {
  return (
    <div className="relative">
      <div className="flex justify-between text-xs text-gray-400 mb-1.5 font-medium">
        <div className="flex items-center gap-2">
          {item.complete ? <span className="text-green-400">✓</span> : icon}
          {item.label}
        </div>
        <div className={item.active ? "text-white font-bold" : ""}>
          {item.complete ? 'Done' : `${item.progress}%`}
        </div>
      </div>
      
      {/* Bar Background */}
      <div className="h-2 w-full bg-gray-800 rounded-full overflow-hidden">
        {/* Bar Fill */}
        <div 
          className={`h-full transition-all duration-500 ease-out ${item.color} ${item.active ? 'animate-pulse' : ''}`}
          style={{ width: `${item.progress}%` }}
        />
      </div>
    </div>
  );
}
