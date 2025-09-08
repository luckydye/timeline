import type {
  SavedPlace,
  NaverBookmarksData,
  KakaoBookmarksData,
  ApiPlacesResponse,
  ApiPlace,
  UnifiedPlace,
  UnifiedFolder,
  NaverBookmark,
  KakaoBookmark,
} from "../types";

/**
 * Unified bookmark service for handling bookmarks from multiple sources
 * Provides conversion functions and folder management for Google, Naver, and Kakao bookmarks
 */
export const BookmarkService = {
  /**
   * Convert Google Places to unified format
   * Google doesn't have native folder support, so all places go into a default folder
   */
  convertGooglePlaces(googlePlaces: SavedPlace[]): {
    places: UnifiedPlace[];
    folders: UnifiedFolder[];
  } {
    const defaultFolder: UnifiedFolder = {
      id: "google_default",
      name: "Google Places",
      description: "All places saved from Google Maps",
      color: "#4285f4", // Google blue
      source: "google",
      itemCount: 0,
      createdAt: new Date(),
      isDefault: true,
    };

    const places: UnifiedPlace[] = [];

    googlePlaces.forEach((place) => {
      const [lng, lat] = place.geometry.coordinates;

      // Filter out invalid coordinates
      if (lat === 0 && lng === 0) {
        return;
      }

      places.push({
        id: `google_${lng}_${lat}_${place.properties.date}`,
        name:
          place.properties.location?.name ||
          place.properties.Comment ||
          "Unnamed Place",
        coordinates: [lng, lat] as [number, number],
        address: place.properties.location?.address,
        category: undefined,
        source: "google" as const,
        date: new Date(place.properties.date),
        url: place.properties.google_maps_url,
        memo: place.properties.Comment,
        folderId: defaultFolder.id,
        folderName: defaultFolder.name,
        originalData: place,
      });
    });

    defaultFolder.itemCount = places.length;

    return {
      places,
      folders: [defaultFolder],
    };
  },

  /**
   * Convert Naver bookmarks to unified format with folder support
   */
  convertNaverBookmarks(naverData: NaverBookmarksData): {
    places: UnifiedPlace[];
    folders: UnifiedFolder[];
  } {
    // Convert folders first
    const folders: UnifiedFolder[] = naverData.my.folderSync.folders.map(
      (folder) => ({
        id: `naver_${folder.folderId}`,
        name: folder.name,
        description: folder.memo || undefined,
        color: BookmarkService.getNaverFolderColor(folder.colorCode),
        source: "naver" as const,
        itemCount: folder.bookmarkCount,
        createdAt: new Date(folder.creationTime),
        isDefault: folder.isDefaultFolder,
        originalData: folder,
      }),
    );

    // Create a map for quick folder lookup
    const folderMap = new Map(
      folders.map((folder) => [folder.id.replace("naver_", ""), folder]),
    );

    // Convert bookmarks
    const places: UnifiedPlace[] = [];

    naverData.my.bookmarkSync.bookmarks.forEach((entry) => {
      const bookmark = entry.bookmark;

      // Filter out invalid coordinates
      if (bookmark.py === 0 && bookmark.px === 0) {
        return;
      }

      // Get folder information from folderMappings (use first mapping if multiple)
      const folderMapping = entry.folderMappings[0];
      const folder = folderMapping
        ? folderMap.get(folderMapping.folderId.toString())
        : undefined;

      places.push({
        id: `naver_${bookmark.bookmarkId}`,
        name: bookmark.name || bookmark.displayName || "Unnamed Place",
        coordinates: [bookmark.px, bookmark.py] as [number, number],
        address: bookmark.address,
        category: bookmark.mcidName,
        source: "naver" as const,
        date: new Date(bookmark.creationTime),
        url: `https://map.naver.com/v5/entry/place/${bookmark.sid}`,
        memo: bookmark.memo,
        folderId: folder?.id,
        folderName: folder?.name,
        originalData: bookmark,
      });
    });

    return {
      places,
      folders,
    };
  },

  /**
   * Convert Kakao bookmarks to unified format with folder support
   */
  convertKakaoBookmarks(kakaoData: KakaoBookmarksData): {
    places: UnifiedPlace[];
    folders: UnifiedFolder[];
  } {
    // Extract unique folders from bookmarks
    const folderMap = new Map<number, UnifiedFolder>();

    // Process all bookmarks to build folder structure
    [...kakaoData.result, ...kakaoData.homeList].forEach((bookmark) => {
      if (!folderMap.has(bookmark.folderId)) {
        folderMap.set(bookmark.folderId, {
          id: `kakao_${bookmark.folderId}`,
          name:
            bookmark.folderId === 0 ? "기본 폴더" : `폴더 ${bookmark.folderId}`,
          description:
            bookmark.folderId === 0 ? "기본 즐겨찾기 폴더" : undefined,
          color: BookmarkService.getKakaoFolderColor(bookmark.color),
          source: "kakao" as const,
          itemCount: 0,
          createdAt: new Date(bookmark.createdAt),
          isDefault: bookmark.folderId === 0,
        });
      }
    });

    // Convert bookmarks
    const allBookmarks = [...kakaoData.result, ...kakaoData.homeList];
    const places: UnifiedPlace[] = [];

    allBookmarks.forEach((bookmark) => {
      // Filter out invalid coordinates
      if (bookmark.lat === 0 && bookmark.lon === 0) {
        return;
      }

      const folder = folderMap.get(bookmark.folderId);
      if (folder) {
        folder.itemCount++;
      }

      places.push({
        id: `kakao_${bookmark.key}_${bookmark.seq}`,
        name: bookmark.display1 || "Unnamed Place",
        coordinates: [bookmark.lon, bookmark.lat] as [number, number],
        address: bookmark.display2,
        category: BookmarkService.getKakaoCategory(bookmark.favoriteType),
        source: "kakao" as const,
        date: new Date(bookmark.createdAt),
        url: BookmarkService.getKakaoPlaceUrl(bookmark),
        memo: bookmark.memo,
        folderId: folder?.id,
        folderName: folder?.name,
        originalData: bookmark,
      });
    });

    return {
      places,
      folders: Array.from(folderMap.values()),
    };
  },

  /**
   * Convert API places to unified format
   */
  convertApiPlaces(apiData: ApiPlacesResponse): {
    places: UnifiedPlace[];
    folders: UnifiedFolder[];
  } {
    const defaultFolder: UnifiedFolder = {
      id: "api_default",
      name: "API Places",
      description: "Places from luckydye.de API",
      color: "#6366f1", // Indigo color
      source: "api",
      itemCount: 0,
      createdAt: new Date(),
      isDefault: true,
    };

    const places: UnifiedPlace[] = [];

    apiData.docs.forEach((place) => {
      const [lng, lat] = place.location;

      // Filter out invalid coordinates
      if (lat === 0 && lng === 0) {
        return;
      }

      places.push({
        id: `api_${place.id}`,
        name: place.name,
        coordinates: [lng, lat] as [number, number],
        address: place.address || undefined,
        category: undefined,
        source: "api" as const,
        date: new Date(place.createdAt),
        url: place.link || undefined,
        memo: place.nameAlt !== place.name ? place.nameAlt : undefined,
        folderId: defaultFolder.id,
        folderName: defaultFolder.name,
        originalData: place,
      });
    });

    defaultFolder.itemCount = places.length;

    return {
      places,
      folders: [defaultFolder],
    };
  },

  /**
   * Combine all bookmark sources into unified lists
   */
  combineAllSources(
    googlePlaces: SavedPlace[],
    naverData: NaverBookmarksData | null,
    kakaoData: KakaoBookmarksData | null,
    apiData: ApiPlacesResponse | null,
  ): {
    places: UnifiedPlace[];
    folders: UnifiedFolder[];
    stats: {
      google: number;
      naver: number;
      kakao: number;
      api: number;
      total: number;
    };
  } {
    let allPlaces: UnifiedPlace[] = [];
    let allFolders: UnifiedFolder[] = [];
    const stats = { google: 0, naver: 0, kakao: 0, api: 0, total: 0 };

    // Convert Google places
    if (googlePlaces.length > 0) {
      const { places, folders } =
        BookmarkService.convertGooglePlaces(googlePlaces);
      allPlaces = [...allPlaces, ...places];
      allFolders = [...allFolders, ...folders];
      stats.google = places.length;
    }

    // Convert Naver bookmarks
    if (naverData) {
      const { places, folders } =
        BookmarkService.convertNaverBookmarks(naverData);
      allPlaces = [...allPlaces, ...places];
      allFolders = [...allFolders, ...folders];
      stats.naver = places.length;
    }

    // Convert Kakao bookmarks
    if (kakaoData) {
      const { places, folders } =
        BookmarkService.convertKakaoBookmarks(kakaoData);
      allPlaces = [...allPlaces, ...places];
      allFolders = [...allFolders, ...folders];
      stats.kakao = places.length;
    }

    // Convert API places
    if (apiData) {
      const { places, folders } = BookmarkService.convertApiPlaces(apiData);
      allPlaces = [...allPlaces, ...places];
      allFolders = [...allFolders, ...folders];
      stats.api = places.length;
    }

    stats.total = allPlaces.length;

    return {
      places: allPlaces,
      folders: allFolders,
      stats,
    };
  },

  /**
   * Filter places by folder
   */
  getPlacesByFolder(places: UnifiedPlace[], folderId?: string): UnifiedPlace[] {
    if (!folderId) {
      return places;
    }
    return places.filter((place) => place.folderId === folderId);
  },

  /**
   * Filter places by source
   */
  getPlacesBySource(
    places: UnifiedPlace[],
    source: "google" | "naver" | "kakao" | "api" | "all",
  ): UnifiedPlace[] {
    if (source === "all") {
      return places;
    }
    return places.filter((place) => place.source === source);
  },

  /**
   * Search places by text
   */
  searchPlaces(places: UnifiedPlace[], searchTerm: string): UnifiedPlace[] {
    if (!searchTerm.trim()) {
      return places;
    }

    const term = searchTerm.toLowerCase();
    return places.filter((place) => {
      return (
        place.name?.toLowerCase().includes(term) ||
        place.address?.toLowerCase().includes(term) ||
        place.memo?.toLowerCase().includes(term) ||
        place.category?.toLowerCase().includes(term) ||
        place.folderName?.toLowerCase().includes(term)
      );
    });
  },

  // Helper methods for color mapping and URL generation

  getNaverFolderColor(colorCode: string): string {
    const colorMap: Record<string, string> = {
      "0": "#03C75A", // Naver green
      "1": "#FF6B35",
      "2": "#4285F4",
      "3": "#9C27B0",
      "4": "#FF9800",
    };
    return colorMap[colorCode] || "#03C75A";
  },

  getKakaoFolderColor(colorCode: string): string {
    const colorMap: Record<string, string> = {
      "01": "#FEE500", // Kakao yellow
      "02": "#FF6B35",
      "03": "#4285F4",
      "04": "#9C27B0",
      "05": "#FF9800",
    };
    return colorMap[colorCode] || "#FEE500";
  },

  getKakaoCategory(favoriteType: string): string {
    const categoryMap: Record<string, string> = {
      PLACE: "장소",
      POINT: "좌표",
      SUBWAYSTATION: "지하철역",
    };
    return categoryMap[favoriteType] || favoriteType;
  },

  getKakaoPlaceUrl(bookmark: KakaoBookmark): string | undefined {
    if (bookmark.favoriteType === "PLACE" && bookmark.key) {
      return `https://map.kakao.com/link/map/${bookmark.key}`;
    }
    if (bookmark.favoriteType === "POINT") {
      return `https://map.kakao.com/link/map/${bookmark.display1},${bookmark.lat},${bookmark.lon}`;
    }
    return undefined;
  },
};
