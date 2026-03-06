import { useState, useRef } from "react";
import { Upload, ScanLine, Image, FileText } from "lucide-react";

export default function ScanDropzone({ onFileDrop }) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) onFileDrop(file);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) onFileDrop(file);
  };

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      className={`relative border-2 border-dashed p-16 flex flex-col items-center justify-center cursor-pointer transition-all ${
        dragging
          ? "border-[#ff4f1f] bg-[#ff4f1f] bg-opacity-5"
          : "border-[#2a2a2a] hover:border-[#ff4f1f] bg-[#111]"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*,.pdf"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Corner decorations */}
      <div className="absolute top-4 left-4 w-5 h-5 border-t-2 border-l-2 border-[#ff4f1f] opacity-60" />
      <div className="absolute top-4 right-4 w-5 h-5 border-t-2 border-r-2 border-[#ff4f1f] opacity-60" />
      <div className="absolute bottom-4 left-4 w-5 h-5 border-b-2 border-l-2 border-[#ff4f1f] opacity-60" />
      <div className="absolute bottom-4 right-4 w-5 h-5 border-b-2 border-r-2 border-[#ff4f1f] opacity-60" />

      <div className={`w-20 h-20 rounded-full border-2 flex items-center justify-center mb-6 transition-colors ${
        dragging ? "border-[#ff4f1f] bg-[#ff4f1f] bg-opacity-10" : "border-[#2a2a2a]"
      }`}>
        <Upload size={32} className={dragging ? "text-[#ff4f1f]" : "text-gray-600"} />
      </div>

      <p className="bebas text-2xl tracking-widest text-white mb-2">
        {dragging ? "DROP TO SCAN" : "DROP FILE OR CLICK TO UPLOAD"}
      </p>
      <p className="text-gray-500 text-sm mb-6">
        Supports images (JPG, PNG) and PDF files
      </p>

      <div className="flex gap-6 text-xs text-gray-600">
        <div className="flex items-center gap-2">
          <Image size={14} />
          <span>Images</span>
        </div>
        <div className="flex items-center gap-2">
          <FileText size={14} />
          <span>PDFs</span>
        </div>
        <div className="flex items-center gap-2">
          <ScanLine size={14} />
          <span>Screenshots</span>
        </div>
      </div>
    </div>
  );
}