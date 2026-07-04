import React from "react";

const CheckingStep = React.memo(function CheckingStep({ rayId }) {
  return (
    <div className="flex flex-col items-center justify-center animate-fade-in text-center py-10">
      <div className="w-10 h-10 border-2 border-[#facc15] border-t-transparent rounded-full animate-spin mb-4" />
      <h2 className="text-lg font-semibold mb-1">Verifying...</h2>
      <p className="text-gray-500 text-sm">Checking ID: {rayId}</p>
    </div>
  );
});

export default CheckingStep;
