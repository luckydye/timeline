// Type definitions for the Location History application

export interface LocationPoint {
  timestamp: string;
  lat: number;
  lng: number;
  altitude?: number;
}

export interface SavedRoute {
  id: string;
  name: string;
  description?: string;
  locationData: string; // JSON string of LocationPoint[]
  createdAt: string;
  distance?: number; // in kilometers
  duration?: number; // in minutes
  folderId?: string; // Optional folder ID for organization
}

export interface RouteFolder {
  id: string;
  name: string;
  description?: string;
  color?: string; // Hex color code for folder identification
  createdAt: string;
  routeCount: number; // Cached count of routes in this folder
}

export interface SavedPlaceLocation {
  address: string;
  country_code?: string;
  name: string;
}

export interface SavedPlaceProperties {
  date: string;
  google_maps_url: string;
  location?: SavedPlaceLocation;
  Comment?: string;
}

export interface SavedPlaceGeometry {
  type: "Point";
  coordinates: [number, number];
}

export interface SavedPlace {
  type: "Feature";
  geometry: SavedPlaceGeometry;
  properties: SavedPlaceProperties;
}

export interface SavedPlacesCollection {
  type: "FeatureCollection";
  features: SavedPlace[];
}

export interface NaverBookmark {
  bookmarkId: number;
  name: string;
  displayName: string;
  px: number; // longitude
  py: number; // latitude
  type: string;
  useTime: number;
  lastUpdateTime: number;
  creationTime: number;
  order: number;
  sid: string;
  address: string;
  memo: string;
  url: string;
  mcid: string;
  mcidName: string;
  rcode: string;
  cidPath: string[];
  available: boolean;
  isIndoor: boolean;
}

export interface NaverBookmarkEntry {
  bookmark: NaverBookmark;
  folderMappings: Array<{
    folderId: number;
    creationTime: number;
  }>;
}

export interface NaverFolder {
  folderId: number;
  name: string;
  memo: string | null;
  userId: string;
  colorCode: string;
  iconId: string;
  markerColor: string;
  lastUseTime: number;
  creationTime: number;
  bookmarkCount: number;
  isDefaultFolder: boolean;
}

export interface NaverBookmarksData {
  my: {
    folderSync: {
      count: number;
      folders: NaverFolder[];
    };
    bookmarkSync: {
      count: number;
      bookmarks: NaverBookmarkEntry[];
    };
  };
}

// Kakao bookmark types
export interface KakaoBookmark {
  folderId: number;
  seq: number;
  favoriteType: "PLACE" | "POINT" | "SUBWAYSTATION";
  color: string;
  memo: string;
  display1: string;
  display2?: string;
  x: number; // Kakao coordinate system
  y: number; // Kakao coordinate system
  lon: number; // longitude
  lat: number; // latitude
  key: string;
  home: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface KakaoBookmarksData {
  status: {
    code: string;
    message: string;
  };
  result: KakaoBookmark[];
  ids: Record<string, any>;
  homeList: KakaoBookmark[];
}

// API Places types (from luckydye.de API)
export interface ApiPlaceUser {
  id: number;
  image?: {
    id: number;
    alt: string;
    updatedAt: string;
    createdAt: string;
    url: string;
    thumbnailURL?: string;
    filename: string;
    mimeType: string;
    filesize: number;
    width: number;
    height: number;
    focalX: number;
    focalY: number;
  };
  roles: string[];
  updatedAt: string;
  createdAt: string;
  email: string;
  sessions: Array<{
    id: string;
    createdAt: string;
    expiresAt: string;
  }>;
}

export interface ApiPlace {
  id: number;
  name: string;
  nameAlt?: string;
  link?: string | null;
  address?: string | null;
  createdAt: string;
  updatedAt: string;
  location: [number, number]; // [lng, lat]
  user: ApiPlaceUser;
  folderId?: number | null;
}

export interface ApiPlacesResponse {
  docs: ApiPlace[];
  hasNextPage: boolean;
  hasPrevPage: boolean;
  limit: number;
  nextPage: number | null;
  page: number;
  pagingCounter: number;
  prevPage: number | null;
  totalDocs: number;
  totalPages: number;
}

// Unified folder system
export interface UnifiedFolder {
  id: string;
  name: string;
  description?: string;
  color?: string;
  source: "google" | "naver" | "kakao" | "api";
  itemCount: number;
  createdAt: Date;
  isDefault?: boolean;
  originalData?: NaverFolder | any; // For future extensibility
}

export interface UnifiedPlace {
  id: string;
  name: string;
  coordinates: [number, number]; // [lng, lat]
  address?: string;
  category?: string;
  source: "google" | "naver" | "kakao" | "api";
  date: Date;
  url?: string;
  memo?: string;
  folderId?: string; // Reference to unified folder
  folderName?: string; // Cached folder name for display
  originalData: SavedPlace | NaverBookmark | KakaoBookmark | ApiPlace;
}

export interface RawLocationData {
  last_updated: string;
  attributes: {
    latitude: number;
    longitude: number;
    altitude?: number;
  };
}

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface PayloadUser {
  id: string;
  email: string;
  createdAt: string;
  updatedAt: string;
  [key: string]: any;
}

export interface LoginResponse {
  message?: string;
  user: PayloadUser;
  token: string;
  exp?: number;
}

export interface ApiResponse<T = any> {
  docs?: T[];
  totalDocs?: number;
  page?: number;
  totalPages?: number;
  hasNextPage?: boolean;
  hasPrevPage?: boolean;
  [key: string]: any;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: PayloadUser | null;
  token: string | null;
  isLoading: boolean;
}

export interface DateRange {
  from: Date;
  to: Date;
}

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface FilterOptions {
  maxDistance: number;
  minTimeInterval: number;
  maxSpeed: number; // in km/h
}

export interface ApiError {
  message: string;
  status: number;
  errors?: Array<{
    field: string;
    message: string;
  }>;
}

export interface AppConfig {
  apiBaseUrl: string;
  mapCenter: [number, number];
  defaultZoom: number;
  maxZoom: number;
  minZoom: number;
}

export interface UIState {
  isLoading: boolean;
  error: string | null;
  authModalOpen: boolean;
  selectedDateRange: DateRange | null;
}

export type AuthMethod = "login" | "apikey";

export type TokenType = "jwt" | "apikey";

// Mapbox GL JS type definitions
export interface MapboxMap {
  setCenter(center: [number, number]): MapboxMap;
  setZoom(zoom: number): MapboxMap;
  fitBounds(
    bounds: [[number, number], [number, number]],
    options?: any,
  ): MapboxMap;
  addSource(id: string, source: any): void;
  addLayer(layer: any): void;
  removeLayer(id: string): void;
  removeSource(id: string): void;
  getSource(id: string): any;
  isStyleLoaded(): boolean;
  remove(): void;
}

export interface MapboxGeoJSONSource {
  setData(data: GeoJSON.Feature | GeoJSON.FeatureCollection): void;
}

// Event types
export interface AuthEvent {
  type: "login" | "logout" | "token_refresh" | "auth_error";
  payload?: any;
}

export interface DataEvent {
  type: "data_loaded" | "data_error" | "data_filtered";
  payload?: {
    count?: number;
    error?: string;
    data?: LocationPoint[];
  };
}

// Form data types
export interface DateFormData {
  dateFrom: string;
  dateTo: string;
}

// Storage types
export interface StoredAuthData {
  token: string;
  user: PayloadUser;
  expiresAt?: string;
}

// API request/response types
export interface RoutesApiParams {
  from: string;
  to: string;
  limit?: number;
  page?: number;
}

export interface RoutesApiResponse extends ApiResponse<RawLocationData> {
  // Specific fields for routes endpoint
}

// Error handling types
export interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: any;
}

// Component prop types (if using components)
export interface MapComponentProps {
  data: LocationPoint[];
  center?: [number, number];
  zoom?: number;
  onBoundsChange?: (bounds: MapBounds) => void;
}

export interface MapPerson {
  id: string;
  name: string;
  profilePictureUrl: string;
  coordinates: [number, number]; // [lng, lat]
  lastSeen?: Date;
  isOnline?: boolean;
  status?: string;
}

export interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticate: (credentials: AuthCredentials) => Promise<void>;
}

export interface DatePickerProps {
  value: DateRange | null;
  onChange: (range: DateRange) => void;
  min?: Date;
  max?: Date;
}

// Utility types
export type Nullable<T> = T | null;
export type Optional<T> = T | undefined;
export type DeepPartial<T> = {
  [P in keyof T]?: DeepPartial<T[P]>;
};

// Function types
export type AsyncFunction<T = any> = (...args: any[]) => Promise<T>;
export type EventHandler<T = Event> = (event: T) => void;
export type AuthHandler = (method: AuthMethod) => Promise<void>;
export type DataLoader = (params: RoutesApiParams) => Promise<LocationPoint[]>;

// Tauri Location Logger Types
export interface TauriPosition {
  coords: {
    latitude: number;
    longitude: number;
    altitude?: number;
    accuracy: number;
    altitude_accuracy?: number;
    heading?: number;
    speed?: number;
  };
  timestamp: number;
}

export interface TauriLoggedPosition {
  timestamp: string; // ISO timestamp
  position: TauriPosition;
  accuracy: number;
  session_id: string;
}

export interface TauriLocationLoggerConfig {
  interval_seconds: number;
  high_accuracy: boolean;
  timeout_ms: number;
  max_age_ms: number;
  min_accuracy_meters: number;
  http_config?: TauriHttpServerConfig;
}

export interface TauriHttpServerConfig {
  server_url: string;
  auth_token?: string;
  headers?: Record<string, string>;
  request_timeout_ms: number;
  batch_size: number;
  batch_interval_seconds: number;
}

export interface TauriLocationLoggerStatus {
  is_running: boolean;
  session_id?: string;
  last_log_time?: string; // ISO timestamp
  total_positions_logged: number;
  config: TauriLocationLoggerConfig;
}

// Tauri Command Interfaces
export interface TauriCommands {
  get_logged_positions(): Promise<TauriLoggedPosition[]>;
  get_current_position(): Promise<TauriPosition>;
  set_auth_token(token?: string): Promise<void>;
  get_auth_token(): Promise<string | null>;
  start_location_logging(
    config?: TauriLocationLoggerConfig,
    auth_token?: string,
  ): Promise<void>;
  stop_location_logging(): Promise<void>;
  get_location_logger_status(): Promise<TauriLocationLoggerStatus>;
  clear_logged_positions(): Promise<number>;
  export_positions_json(): Promise<string>;
}

// Constants
export const AUTH_METHODS = ["login", "apikey"] as const;
export const TOKEN_TYPES = ["jwt", "apikey"] as const;
