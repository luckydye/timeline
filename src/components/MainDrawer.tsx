import React, { useState, useRef } from "react";
import "./drawer";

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
export const MainDrawer: React.FC<BottomDrawerProps> = ({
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
      className={`group/blur bottom-0 left-0 pointer-events-none fixed z-50 w-full flex justify-end h-[64px] transition-all md:px-4`}
    >
      <div className="md:hidden fixed z-50 bottom-0 w-full h-[24px] bg-white/50 pointer-events-auto"></div>

      <drawer-track className="block h-full w-full max-w-md translate-y-0 touch-none overflow-visible">
        <div className="touch-none pointer-events-auto relative bg-white rounded-t-lg shadow-2xl">
          {/* Drawer Handle */}
          <div className="py-2 flex z-10 justify-center">
            <div className="w-12 h-1.5 bg-gray-300 rounded-full"></div>
          </div>

          {/* Rounded corners and content */}
          <div className="rounded-t-2xl bg-white border-t border-gray-100 overflow-hidden">
            <div className="h-[calc(100vh-132px)] w-full touch-auto flex flex-col">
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
                className="flex-1 overflow-y-auto overscroll-contain"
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
