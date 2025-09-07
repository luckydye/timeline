import { useEffect, useMemo, useState } from "react";
import { API_CONFIG } from "../config";
import { twMerge } from "tailwind-merge";
import { ChevronLeft } from "./Icons";

/**
 * UserProfileIcons component displays user profile pictures in the top-right corner
 * When clicked, triggers the onUserIconClick callback to focus the map on the user's position
 */
export function UserProfileIcons(props: {
  locations: any[];
  onUserIconClick?: () => void; // Callback to focus map on user position when profile icon is clicked
}) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const down = () => {
      setExpanded(false);
    };

    window.addEventListener("pointerdown", down);
    return () => {
      window.removeEventListener("pointerdown", down);
    };
  }, []);

  const locations = useMemo(() => {
    return props.locations;
  }, [props]);

  return (
    <div
      className="fixed top-12 right-[80px] md:right-[124px] z-50 flex"
      onClick={() => {
        setExpanded(!expanded);
      }}
    >
      <div
        className={twMerge(
          //
          "pointer-events-none transition-opacity",
          "bg-[linear-gradient(0deg,transparent,#00000033,transparent)]",
          "absolute -left-[100vw] -right-[100vw] -top-10 -bottom-10",
          !expanded ? "opacity-0" : "opacity-100 md:opacity-0",
        )}
      ></div>

      <button
        type="button"
        className={twMerge(
          "mr-8 cursor-pointer",
          expanded ? "hidden" : "hidden md:block",
        )}
        onClick={() => {
          setExpanded(!expanded);
        }}
      >
        <ChevronLeft />
      </button>

      <a-track class="max-w-[60vw] overflow-visible">
        <div className={twMerge("flex-none flex gap-2")}>
          {(expanded ? locations : locations.slice(0, 3))?.map((loc, index) => {
            return (
              <div key={index} className={twMerge(!expanded && "-ml-[1.5rem]")}>
                <img
                  alt={`User ${index + 1} profile`}
                  className="w-12 h-12 rounded-full object-cover bg-white border-2 border-white cursor-pointer hover:ring-2 hover:ring-blue-500 transition-all"
                  src={API_CONFIG.BASE_URL + (loc.user?.image?.url || "")}
                  onClick={() => {
                    if (expanded) {
                      props.onUserIconClick(loc);
                    }
                  }} // Focus map on user position when clicked
                  title="Click to focus on user location"
                />
              </div>
            );
          })}
        </div>
      </a-track>
    </div>
  );
}
