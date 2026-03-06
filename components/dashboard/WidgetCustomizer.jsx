import { X, GripVertical, Eye, EyeOff } from "lucide-react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";

export const DEFAULT_WIDGETS = [
  { id: "stats", label: "Stat Cards", visible: true },
  { id: "progress", label: "Progress Bar", visible: true },
  { id: "priority", label: "Priority Chart", visible: true },
  { id: "category", label: "Category Chart", visible: true },
  { id: "overdue_alert", label: "Overdue Alert", visible: true },
  { id: "task_list", label: "Task List", visible: true },
];

export default function WidgetCustomizer({ widgets, onChange, onClose }) {
  const handleDragEnd = (result) => {
    if (!result.destination) return;
    const reordered = Array.from(widgets);
    const [moved] = reordered.splice(result.source.index, 1);
    reordered.splice(result.destination.index, 0, moved);
    onChange(reordered);
  };

  const toggleVisible = (id) => {
    onChange(widgets.map(w => w.id === id ? { ...w, visible: !w.visible } : w));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70">
      <div className="bg-[#111] border border-[#2a2a2a] w-full max-w-sm p-6 relative">
        <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[#ff4f1f]" />
        <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[#ff4f1f]" />
        <div className="flex items-center justify-between mb-6">
          <h2 className="bebas text-white text-xl tracking-widest">CUSTOMIZE WIDGETS</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <X size={16} />
          </button>
        </div>
        <p className="text-gray-500 text-xs mb-4 tracking-wide">Drag to reorder · click eye to show/hide</p>
        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId="widgets">
            {(provided) => (
              <div ref={provided.innerRef} {...provided.droppableProps} className="space-y-2">
                {widgets.map((widget, index) => (
                  <Draggable key={widget.id} draggableId={widget.id} index={index}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        className={`flex items-center gap-3 p-3 border transition-colors ${
                          snapshot.isDragging ? "border-[#ff4f1f] bg-[#1a1a1a]" : "border-[#1e1e1e] bg-[#0d0d0d]"
                        }`}
                      >
                        <div {...provided.dragHandleProps} className="text-gray-600 hover:text-gray-400 cursor-grab">
                          <GripVertical size={14} />
                        </div>
                        <span className={`flex-1 text-sm ${widget.visible ? "text-white" : "text-gray-600"}`}>
                          {widget.label}
                        </span>
                        <button onClick={() => toggleVisible(widget.id)} className={`transition-colors ${widget.visible ? "text-[#ff4f1f]" : "text-gray-700 hover:text-gray-400"}`}>
                          {widget.visible ? <Eye size={14} /> : <EyeOff size={14} />}
                        </button>
                      </div>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
        <button
          onClick={onClose}
          className="mt-6 w-full bg-[#ff4f1f] text-white text-xs py-2.5 tracking-widest uppercase hover:bg-[#e04418] transition-colors"
        >
          Done
        </button>
      </div>
    </div>
  );
}