import { API_CONFIG } from "../config";

/**
 * UserProfileIcons component displays user profile pictures in the top-right corner
 * When clicked, triggers the onUserIconClick callback to focus the map on the user's position
 */
export function UserProfileIcons(props: {
  locations: any[];
  onUserIconClick?: () => void; // Callback to focus map on user position when profile icon is clicked
}) {
  return (
    <div className="fixed top-12 right-[80px] md:right-[124px] z-50">
      <div className="flex gap-2">
        {props.locations?.map((loc, index) => {
          return (
            <div key={index}>
              <img
                alt={`User ${index + 1} profile`}
                className="w-10 h-10 rounded-full object-cover bg-white m-0.5 cursor-pointer hover:ring-2 hover:ring-blue-500 transition-all"
                src={API_CONFIG.BASE_URL + (loc.user?.image?.url || "")}
                onClick={() => props.onUserIconClick(loc)} // Focus map on user position when clicked
                title="Click to focus on user location"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
