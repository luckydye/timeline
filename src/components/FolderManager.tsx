import React, { useState, useId } from "react";
import { useFolders } from "../hooks/useFolders";
import type { RouteFolder } from "../types";

interface FolderManagerProps {
  onFolderSelect?: (folder: RouteFolder | null) => void;
  selectedFolder?: RouteFolder | null;
  showCreateButton?: boolean;
  className?: string;
}

interface CreateFolderFormProps {
  onSubmit: (
    name: string,
    description?: string,
    color?: string,
  ) => Promise<void>;
  onCancel: () => void;
  isLoading: boolean;
}

interface EditFolderFormProps {
  folder: RouteFolder;
  onSubmit: (
    name: string,
    description?: string,
    color?: string,
  ) => Promise<void>;
  onCancel: () => void;
  isLoading: boolean;
}

const FOLDER_COLORS = [
  { name: "Blue", value: "#3B82F6" },
  { name: "Green", value: "#10B981" },
  { name: "Purple", value: "#8B5CF6" },
  { name: "Red", value: "#EF4444" },
  { name: "Orange", value: "#F59E0B" },
  { name: "Pink", value: "#EC4899" },
  { name: "Teal", value: "#14B8A6" },
  { name: "Indigo", value: "#6366F1" },
];

const CreateFolderForm: React.FC<CreateFolderFormProps> = ({
  onSubmit,
  onCancel,
  isLoading,
}) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState(FOLDER_COLORS[0].value);
  const nameId = useId();
  const descriptionId = useId();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      await onSubmit(name.trim(), description.trim() || undefined, color);
      setName("");
      setDescription("");
      setColor(FOLDER_COLORS[0].value);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 p-4 bg-gray-50 rounded-lg"
    >
      <div>
        <label
          htmlFor={nameId}
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Folder Name *
        </label>
        <input
          id={nameId}
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter folder name"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          required
          disabled={isLoading}
        />
      </div>

      <div>
        <label
          htmlFor={descriptionId}
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Description (optional)
        </label>
        <textarea
          id={descriptionId}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Enter folder description"
          rows={2}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          disabled={isLoading}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Color
        </label>
        <div className="flex flex-wrap gap-2">
          {FOLDER_COLORS.map((colorOption) => (
            <button
              key={colorOption.value}
              type="button"
              onClick={() => setColor(colorOption.value)}
              className={`w-8 h-8 rounded-full border-2 transition-all ${
                color === colorOption.value
                  ? "border-gray-800 scale-110"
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
          className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium"
        >
          {isLoading ? "Creating..." : "Create Folder"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={isLoading}
          className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium"
        >
          Cancel
        </button>
      </div>
    </form>
  );
};

const EditFolderForm: React.FC<EditFolderFormProps> = ({
  folder,
  onSubmit,
  onCancel,
  isLoading,
}) => {
  const [name, setName] = useState(folder.name);
  const [description, setDescription] = useState(folder.description || "");
  const [color, setColor] = useState(folder.color || FOLDER_COLORS[0].value);
  const nameId = useId();
  const descriptionId = useId();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      await onSubmit(name.trim(), description.trim() || undefined, color);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 p-4 bg-gray-50 rounded-lg"
    >
      <div>
        <label
          htmlFor={nameId}
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Folder Name *
        </label>
        <input
          id={nameId}
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter folder name"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          required
          disabled={isLoading}
        />
      </div>

      <div>
        <label
          htmlFor={descriptionId}
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Description (optional)
        </label>
        <textarea
          id={descriptionId}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Enter folder description"
          rows={2}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          disabled={isLoading}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Color
        </label>
        <div className="flex flex-wrap gap-2">
          {FOLDER_COLORS.map((colorOption) => (
            <button
              key={colorOption.value}
              type="button"
              onClick={() => setColor(colorOption.value)}
              className={`w-8 h-8 rounded-full border-2 transition-all ${
                color === colorOption.value
                  ? "border-gray-800 scale-110"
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
          className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium"
        >
          {isLoading ? "Updating..." : "Update Folder"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={isLoading}
          className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium"
        >
          Cancel
        </button>
      </div>
    </form>
  );
};

export const FolderManager: React.FC<FolderManagerProps> = ({
  onFolderSelect,
  selectedFolder,
  showCreateButton = true,
  className = "",
}) => {
  const {
    folders,
    isLoading,
    error,
    createFolder,
    updateFolder,
    deleteFolder,
    clearError,
  } = useFolders();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingFolder, setEditingFolder] = useState<RouteFolder | null>(null);
  const [deleteConfirmFolder, setDeleteConfirmFolder] =
    useState<RouteFolder | null>(null);

  const handleCreateFolder = async (
    name: string,
    description?: string,
    color?: string,
  ) => {
    try {
      await createFolder(name, description, color);
      setShowCreateForm(false);
    } catch (error) {
      // Error is handled by the hook
    }
  };

  const handleUpdateFolder = async (
    name: string,
    description?: string,
    color?: string,
  ) => {
    if (editingFolder) {
      try {
        await updateFolder(editingFolder.id, { name, description, color });
        setEditingFolder(null);
      } catch (error) {
        // Error is handled by the hook
      }
    }
  };

  const handleDeleteFolder = async (folder: RouteFolder) => {
    try {
      await deleteFolder(folder.id);
      setDeleteConfirmFolder(null);
      if (selectedFolder?.id === folder.id && onFolderSelect) {
        onFolderSelect(null);
      }
    } catch (error) {
      // Error is handled by the hook
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Folders</h3>
          <p className="text-sm text-gray-600">
            {folders.length} folder{folders.length !== 1 ? "s" : ""}
          </p>
        </div>
        {showCreateButton && !showCreateForm && !editingFolder && (
          <button
            onClick={() => setShowCreateForm(true)}
            className="bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium flex items-center space-x-2"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 4v16m8-8H4"
              />
            </svg>
            <span>New Folder</span>
          </button>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-3 py-2 rounded-lg text-sm flex items-center justify-between">
          <span>{error}</span>
          <button
            onClick={clearError}
            className="text-red-600 hover:text-red-800 ml-2"
            aria-label="Close error message"
          >
            ×
          </button>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-4">
          <div className="animate-spin rounded-full h-5 w-5 border-2 border-blue-600 border-t-transparent"></div>
          <span className="ml-2 text-sm text-gray-600">Loading folders...</span>
        </div>
      )}

      {/* Create Folder Form */}
      {showCreateForm && (
        <CreateFolderForm
          onSubmit={handleCreateFolder}
          onCancel={() => setShowCreateForm(false)}
          isLoading={isLoading}
        />
      )}

      {/* Edit Folder Form */}
      {editingFolder && (
        <EditFolderForm
          folder={editingFolder}
          onSubmit={handleUpdateFolder}
          onCancel={() => setEditingFolder(null)}
          isLoading={isLoading}
        />
      )}

      {/* All Routes (Uncategorized) Option */}
      <div
        className={`p-3 rounded-lg border cursor-pointer transition-all ${
          !selectedFolder
            ? "border-blue-200 bg-blue-50"
            : "border-gray-200 bg-white hover:border-gray-300"
        }`}
        onClick={() => onFolderSelect && onFolderSelect(null)}
      >
        <div className="flex items-center space-x-3">
          <div className="w-6 h-6 bg-gray-400 rounded flex items-center justify-center">
            <svg
              className="w-4 h-4 text-white"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <div className="flex-1">
            <div className="font-medium text-gray-900">All Routes</div>
            <div className="text-xs text-gray-500">Uncategorized routes</div>
          </div>
        </div>
      </div>

      {/* Folders List */}
      {folders.length > 0 && (
        <div className="space-y-2">
          {folders.map((folder) => (
            <div
              key={folder.id}
              className={`p-3 rounded-lg border cursor-pointer transition-all ${
                selectedFolder?.id === folder.id
                  ? "border-blue-200 bg-blue-50"
                  : "border-gray-200 bg-white hover:border-gray-300"
              }`}
              onClick={() => onFolderSelect && onFolderSelect(folder)}
            >
              <div className="flex items-center space-x-3">
                <div
                  className="w-6 h-6 rounded flex items-center justify-center"
                  style={{ backgroundColor: folder.color }}
                >
                  <svg
                    className="w-4 h-4 text-white"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <div className="flex-1">
                  <div className="font-medium text-gray-900">{folder.name}</div>
                  <div className="text-xs text-gray-500">
                    {folder.routeCount} route
                    {folder.routeCount !== 1 ? "s" : ""} • Created{" "}
                    {formatDate(folder.createdAt)}
                  </div>
                  {folder.description && (
                    <div className="text-xs text-gray-600 mt-1">
                      {folder.description}
                    </div>
                  )}
                </div>
                <div
                  className="flex space-x-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => setEditingFolder(folder)}
                    className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                    title="Edit folder"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                      />
                    </svg>
                  </button>
                  <button
                    onClick={() => setDeleteConfirmFolder(folder)}
                    className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                    title="Delete folder"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {folders.length === 0 && !isLoading && !showCreateForm && (
        <div className="text-center py-8">
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-5l-2-2H5a2 2 0 00-2 2z"
            />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No folders</h3>
          <p className="mt-1 text-sm text-gray-500">
            Get started by creating a new folder.
          </p>
          {showCreateButton && (
            <div className="mt-6">
              <button
                onClick={() => setShowCreateForm(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
              >
                Create Folder
              </button>
            </div>
          )}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmFolder && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg max-w-md w-full mx-4">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Delete Folder
            </h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete "{deleteConfirmFolder.name}"? This
              action cannot be undone. Routes in this folder will become
              uncategorized.
            </p>
            <div className="flex space-x-3 justify-end">
              <button
                onClick={() => setDeleteConfirmFolder(null)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteFolder(deleteConfirmFolder)}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
