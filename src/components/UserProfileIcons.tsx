import { API_CONFIG } from "../config";

export function UserProfileIcons(props: { locations: any[] }) {
  return (
    <div className="fixed top-12 right-1/4 z-50">
      {props.locations?.map((loc, index) => {
        return (
          <div key={index}>
            <img
              alt={`User ${index + 1} profile`}
              className="w-10 h-10 rounded-full object-cover bg-white m-0.5"
              src={API_CONFIG.BASE_URL + (loc.user?.image?.url || "")}
            />
          </div>
        );
      })}
    </div>
  );
}
