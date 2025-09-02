import React, { useState, useRef, useEffect } from "react";
import { DrawerTrack } from "./drawer";

interface Tab {
  id: string;
  label: string;
  icon: React.ReactNode;
  component: React.ReactNode;
  badge?: number;
}

interface BottomDrawerProps {
  tabs: Tab[];
  initialTab?: string;
  className?: string;
}

/**
 * Modern mobile-first bottom drawer component with tabbed interface
 * Features gesture-based interactions, smooth animations, and responsive design
 */
export const BottomDrawer: React.FC<BottomDrawerProps> = ({
  tabs,
  initialTab,
}) => {
  const [activeTab, setActiveTab] = useState(initialTab || tabs[0]?.id || "");
  const drawerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // Find active tab content
  const activeTabData = tabs.find((tab) => tab.id === activeTab);

  return (
    <div
      ref={drawerRef}
      className={`group/blur bottom-0 left-0 pointer-events-none fixed z-50 w-full flex justify-end h-[32px] transition-all md:px-4`}
    >
      <drawer-track className="block h-full w-full max-w-md translate-y-0 touch-none overflow-visible">
        <div className="touch-none pointer-events-auto relative bg-white rounded-t-lg border border-gray-200 shadow-2xl">
          {/* Drawer Handle */}
          <div className="py-2 flex z-10 justify-center">
            <div className="w-12 h-1.5 bg-gray-300 rounded-full"></div>
          </div>

          {/* Rounded corners and content */}
          <div className="rounded-t-2xl bg-white border-t border-gray-100 overflow-hidden">
            <div className="h-[calc(100vh-env(safe-area-inset-top)-80px)] w-full touch-auto flex flex-col">
              {/* Tab Navigation */}
              <div className="flex-shrink-0 border-b border-gray-100 bg-gray-50/50">
                <div className="flex items-center justify-around px-2 py-3">
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`relative flex flex-col items-center justify-center px-4 py-2 rounded-xl transition-all duration-200 min-w-0 flex-1 mx-1 ${
                        activeTab === tab.id
                          ? "bg-blue-50 text-blue-600"
                          : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                      }`}
                    >
                      <div className="text-lg mb-1 relative">
                        {tab.icon}
                        {tab.badge && tab.badge > 0 && (
                          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center text-[10px] font-medium">
                            {tab.badge > 99 ? "99+" : tab.badge}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-medium truncate max-w-full">
                        {tab.label}
                      </span>
                      {activeTab === tab.id && (
                        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-0.5 bg-blue-600 rounded-full"></div>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tab Content */}
              <div
                ref={contentRef}
                className="pb-18 flex-1 overflow-y-auto overscroll-contain"
              >
                {activeTabData?.component}
              </div>
            </div>
          </div>
        </div>
        <div className="w-full relative after:absolute after:top-0 after:left-0 after:w-full after:h-screen after:bg-white"></div>
      </drawer-track>
    </div>
  );
};

// Icon components for tabs
export const CalendarIcon: React.FC = () => (
  <svg
    className="w-5 h-5"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
    />
  </svg>
);

export const StatsIcon: React.FC = () => (
  <svg
    className="w-5 h-5"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
    />
  </svg>
);

export const MapIcon: React.FC = () => (
  <svg
    className="w-5 h-5"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-1.447-.894L15 4m0 13V4m-6 3v10"
    />
  </svg>
);

export const SettingsIcon: React.FC = () => (
  <svg
    className="w-5 h-5"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
    />
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
    />
  </svg>
);

export const FilterIcon: React.FC = () => (
  <svg
    className="w-5 h-5"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.414A1 1 0 013 6.707V4z"
    />
  </svg>
);

export const RoutesIcon: React.FC = () => (
  <svg
    className="w-5 h-5"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
    />
  </svg>
);
