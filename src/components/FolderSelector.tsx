import React, { useState } from "react";
import { useFolders } from "../hooks/useFolders";
import type { RouteFolder } from "../types";

interface FolderSelectorProps {
  selectedFolderId?: string;
  onFolderSelect: (folderId: string | undefined) => void;
  allowNone?: boolean;
  showCreateOption?: boolean;
  className?: string;
}

interface QuickCreateFolderProps {
  onCreateFolder: (name: string, color?: string) => Promise<string>;
  onCancel: () => void;
  isLoading: boolean;
}

const QUICK_COLORS = [
  { name: "Blue", value: "#3B82F6" },
  { name: "Green", value: "#10B981" },
  { name: "Purple", value: "#8B5CF6" },
  { name: "Red", value: "#EF4444" },
  { name: "Orange", value: "#F59E0B" },
  { name: "Pink", value: "#EC4899" },
];

const QuickCreateFolder: React.FC<QuickCreateFolderProps> = ({
  onCreateFolder,
  onCancel,
  isLoading,
}) => {
  const [name, setName] = useState("");
  const [color, setColor] = useState(QUICK_COLORS[0].value);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      await onCreateFolder(name.trim(), color);
      setName("");
      setColor(QUICK_COLORS[0].value);
    }
  };

  return (
    <div className="p-3 border-t border-gray-200 bg-gray-50">
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            New Folder Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter folder name"
            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            required
            disabled={isLoading}
            autoFocus
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Color</label>
          <div className="flex gap-1">
            {QUICK_COLORS.map((colorOption) => (
              <button
                key={colorOption.value}
                type="button"
                onClick={() => setColor(colorOption.value)}
                className={`w-6 h-6 rounded border-2 transition-all ${
                  color === colorOption.value
                    ? "border-gray-600 scale-110"
                    : "border-gray-300 hover:border-gray-500"
                }`}
                style={{ backgroundColor: colorOption.value }}
                title={colorOption.name}
                disabled={isLoading}
              />
            ))}
          </div>
        </div>

        <div className="flex space-x-2">
          <button
            type="submit"
            disabled={!name.trim() || isLoading}
            className="flex-1 bg-blue-600 text-white px-3 py-1.5 rounded text-xs font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? "Creating..." : "Create"}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="px-3 py-1.5 border border-gray-300 text-gray-700 rounded text-xs font-medium hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export const FolderSelector: React.FC<FolderSelectorProps> = ({
  selectedFolderId,
  onFolderSelect,
  allowNone = true,
  showCreateOption = true,
  className = "",
}) => {
  const { folders, isLoading, createFolder } = useFolders();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const handleCreateFolder = async (name: string, color?: string): Promise<string> => {
    setIsCreating(true);
    try {
      const folderId = await createFolder(name, undefined, color);
      onFolderSelect(folderId);
      setShowCreateForm(false);
      return folderId;
    } finally {
      setIsCreating(false);
    }
  };

  const selectedFolder = folders.find((folder) => folder.id === selectedFolderId);

  return (
    <div className={`space-y-2 ${className}`}>
      <label className="block text-sm font-medium text-gray-700">
        Save to Folder
      </label>

      <div className="relative">
        <select
          value={selectedFolderId || ""}
          onChange={(e) => onFolderSelect(e.target.value || undefined)}
          className="w-full pl-3 pr-8 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white"
          disabled={isLoading}
        >
          {allowNone && <option value="">No folder (uncategorized)</option>}
          {folders.map((folder) => (
            <option key={folder.id} value={folder.id}>
              {folder.name} ({folder.routeCount} routes)
            </option>
          ))}
        </select>

        <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
          <svg
            className="w-4 h-4 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </div>
      </div>

      {/* Selected folder preview */}
      {selectedFolder && (
        <div className="flex items-center space-x-2 p-2 bg-gray-50 rounded-lg border">
          <div
            className="w-4 h-4 rounded flex-shrink-0"
            style={{ backgroundColor: selectedFolder.color }}
          />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-gray-900 truncate">
              {selectedFolder.name}
            </div>
            <div className="text-xs text-gray-500">
              {selectedFolder.routeCount} route{selectedFolder.routeCount !== 1 ? "s" : ""}
            </div>
          </div>
        </div>
      )}

      {/* Create new folder option */}
      {showCreateOption && !showCreateForm && (
        <button
          onClick={() => setShowCreateForm(true)}
          className="w-full p-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-gray-400 hover:text-gray-700 transition-colors text-sm flex items-center justify-center space-x-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M12 4v16m8-8H4"
            />
          </svg>
          <span>Create New Folder</span>
        </button>
      )}

      {/* Quick create form */}
      {showCreateForm && (
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <QuickCreateFolder
            onCreateFolder={handleCreateFolder}
            onCancel={() => setShowCreateForm(false)}
            isLoading={isCreating}
          />
        </div>
      )}

      {/* Loading state */}
      {isLoading && (
        <div className="flex items-center justify-center py-2">
          <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-600 border-t-transparent"></div>
          <span className="ml-2 text-xs text-gray-500">Loading folders...</span>
        </div>
      )}

      {/* Empty state */}
      {folders.length === 0 && !isLoading && !showCreateForm && showCreateOption && (
        <div className="text-center py-4">
          <div className="text-sm text-gray-500 mb-2">No folders yet</div>
          <button
            onClick={() => setShowCreateForm(true)}
            className="text-sm text-blue-600 hover:text-blue-800 font-medium"
          >
            Create your first folder
          </button>
        </div>
      )}
    </div>
  );
};
