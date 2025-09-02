# Saved Places Feature

This document describes the saved places visualization feature that has been added to the Location History application. This feature allows users to view and interact with their saved Google Maps places directly on the map interface.

## Overview

The saved places feature loads location data from a GeoJSON file (`public/Saved Places.json`) and displays these places as interactive markers on the map. Users can search, filter, and select places to view detailed information and navigate to specific locations.

## Features

### 🗺️ Map Visualization
- **Interactive Markers**: Saved places appear as colored circular markers on the map
- **Selected State**: Selected places are highlighted with a larger, red marker
- **Labels**: Place names are displayed as labels above markers
- **Click to Select**: Users can click on markers to select places
- **Auto-focus**: Map automatically centers on selected places

### 📱 Mobile-First UI
- **Bottom Drawer Integration**: Saved places are accessible via the "Places" tab
- **Search Functionality**: Real-time search through place names, addresses, and comments
- **Country Filtering**: Filter places by country code
- **Responsive Design**: Optimized for mobile and desktop viewing

### 🔍 Search & Filter
- **Text Search**: Search by place name, address, or comments
- **Country Filter**: Dropdown to filter by country codes (DE, FR, etc.)
- **Real-time Results**: Instant filtering as you type
- **Clear Filters**: Easy reset of all filters

### 📊 Data Management
- **Automatic Loading**: Places load automatically on app startup
- **Data Validation**: Invalid coordinates (0,0) are filtered out
- **Error Handling**: Graceful handling of loading errors with retry options
- **Refresh Capability**: Manual refresh of saved places data

## Technical Implementation

### Data Structure

The saved places data follows the GeoJSON FeatureCollection format:

```json
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "geometry": {
        "type": "Point",
        "coordinates": [longitude, latitude]
      },
      "properties": {
        "date": "2025-08-28T15:40:37Z",
        "google_maps_url": "http://maps.google.com/?cid=...",
        "location": {
          "address": "Street Address, City, Country",
          "country_code": "DE",
          "name": "Place Name"
        },
        "Comment": "Optional comment"
      }
    }
  ]
}
```

### Core Components

#### 1. `useSavedPlaces` Hook
**Location**: `src/hooks/useSavedPlaces.ts`

Manages saved places data loading and state:
- Loads data from `/Saved Places.json`
- Filters invalid coordinates
- Provides search and filtering capabilities
- Handles loading states and errors

```typescript
const {
  savedPlaces,
  isLoading,
  error,
  totalPlaces,
  filterPlaces,
  getPlacesByCountry
} = useSavedPlaces();
```

#### 2. `SavedPlaces` Component
**Location**: `src/components/SavedPlaces.tsx`

Main UI component for saved places:
- Displays list of places with search/filter
- Handles place selection
- Shows place details and Google Maps links
- Responsive design with mobile optimization

```tsx
<SavedPlaces
  onPlaceSelect={handlePlaceSelect}
  selectedPlace={selectedPlace}
/>
```

#### 3. Map Integration
**Location**: `src/components/MapComponent.tsx`

Enhanced map component with saved places support:
- Adds saved places as interactive markers
- Handles marker styling and selection states
- Manages click events and map focus
- Integrates with existing location data visualization

### TypeScript Types

All saved places functionality is fully typed:

```typescript
// Core saved places types
interface SavedPlace {
  type: "Feature";
  geometry: SavedPlaceGeometry;
  properties: SavedPlaceProperties;
}

interface SavedPlaceProperties {
  date: string;
  google_maps_url: string;
  location?: SavedPlaceLocation;
  Comment?: string;
}

interface SavedPlaceLocation {
  address: string;
  country_code?: string;
  name: string;
}
```

### Map Utilities

Enhanced map utilities in `src/utils/mapUtils.ts`:

- `createSavedPlacesGeoJSON()`: Converts places to MapBox-compatible GeoJSON
- `calculateSavedPlacesBounds()`: Calculates optimal map bounds for places
- `filterSavedPlaces()`: Server-side filtering logic
- `getSavedPlacesCountries()`: Extracts unique country codes

## Usage Guide

### For End Users

1. **Viewing Places**:
   - Open the app and navigate to the "Places" tab
   - Saved places will load automatically and appear as markers on the map
   - The tab badge shows the total number of places

2. **Searching Places**:
   - Tap the search icon in the Places tab
   - Enter search terms (place names, addresses, comments)
   - Use the country dropdown to filter by location

3. **Selecting Places**:
   - Tap on a place in the list or click its marker on the map
   - Selected places are highlighted and the map centers on them
   - View Google Maps links and detailed information

4. **Map Interaction**:
   - Orange markers represent saved places
   - Red markers indicate selected places
   - Place names appear as labels above markers
   - Click markers to select places

### For Developers

#### Adding the Feature to Existing Apps

1. **Install Dependencies**:
   - MapBox GL JS is required (already included)
   - No additional dependencies needed

2. **Add Types**:
   ```typescript
   // Add to your types file
   import type { SavedPlace, SavedPlacesCollection } from './types';
   ```

3. **Integrate Hook**:
   ```typescript
   import { useSavedPlaces } from './hooks/useSavedPlaces';
   
   const { savedPlaces, isLoading } = useSavedPlaces();
   ```

4. **Add Component**:
   ```tsx
   import { SavedPlaces } from './components/SavedPlaces';
   
   <SavedPlaces
     onPlaceSelect={handlePlaceSelect}
     selectedPlace={selectedPlace}
   />
   ```

5. **Update Map**:
   ```tsx
   <MapComponent
     savedPlaces={savedPlaces}
     selectedPlace={selectedPlace}
     onPlaceClick={handlePlaceSelect}
     // ... other props
   />
   ```

#### Data File Format

Place your saved places data in `public/Saved Places.json`. The file should:
- Follow GeoJSON FeatureCollection format
- Use longitude, latitude coordinate order
- Include required properties (date, google_maps_url)
- Optionally include location details and comments

Example minimal entry:
```json
{
  "type": "Feature",
  "geometry": {
    "type": "Point",
    "coordinates": [8.2253, 50.0926]
  },
  "properties": {
    "date": "2025-08-28T15:40:37Z",
    "google_maps_url": "http://maps.google.com/?cid=123",
    "location": {
      "name": "My Favorite Restaurant",
      "address": "Main Street 123, City",
      "country_code": "DE"
    }
  }
}
```

## Testing

A comprehensive test suite is available in `src/tests/savedPlaces.test.ts`:

- Data loading and validation
- GeoJSON creation for maps
- Search and filtering functionality
- Bounds calculation
- Country code extraction

Run tests during development to verify functionality:
```typescript
import { savedPlacesTest } from './tests/savedPlaces.test';
savedPlacesTest.runAllTests();
```

## Performance Considerations

- **Data Filtering**: Invalid coordinates (0,0) are automatically filtered out
- **Lazy Loading**: Places are loaded once on app startup
- **Search Optimization**: Client-side filtering for fast search results
- **Map Performance**: Efficient marker rendering with MapBox GL JS
- **Memory Usage**: Minimal memory footprint with proper cleanup

## Troubleshooting

### Common Issues

1. **Places Not Loading**:
   - Check that `public/Saved Places.json` exists
   - Verify JSON format is valid GeoJSON
   - Check browser console for loading errors

2. **Markers Not Appearing**:
   - Ensure MapBox access token is configured
   - Check that coordinates are valid (not 0,0)
   - Verify map has finished loading

3. **Search Not Working**:
   - Check that place properties contain searchable text
   - Verify search terms are not too specific
   - Clear filters and try again

4. **Map Not Centering**:
   - Ensure selected place has valid coordinates
   - Check map bounds calculation
   - Verify no conflicting route highlighting

### Debug Mode

Enable debug logging by setting:
```typescript
// In development
console.log("Saved places debug mode enabled");
```

## Future Enhancements

Potential improvements for the saved places feature:

- **Clustering**: Group nearby markers when zoomed out
- **Categories**: Support for place categories/tags
- **Custom Icons**: Different markers for different place types
- **Offline Support**: Cache places data for offline viewing
- **Export**: Export filtered places to various formats
- **Import**: Support for importing places from other sources
- **Editing**: Allow users to edit place names and comments
- **Sync**: Synchronize with Google Maps saved places

## Browser Compatibility

- **Modern Browsers**: Chrome 60+, Firefox 60+, Safari 12+
- **Mobile**: iOS Safari 12+, Chrome Mobile 60+
- **MapBox GL JS**: Requires WebGL support
- **Geolocation**: Optional, enhances user experience

## API Reference

### Hooks

#### `useSavedPlaces()`
Returns saved places data and management functions.

**Returns**:
- `savedPlaces: SavedPlace[]` - Array of saved places
- `isLoading: boolean` - Loading state
- `error: string | null` - Error message if loading failed
- `totalPlaces: number` - Total number of places
- `loadSavedPlaces: () => Promise<void>` - Reload places data
- `filterPlaces: (searchTerm: string) => SavedPlace[]` - Filter places
- `getPlacesByCountry: (countryCode: string) => SavedPlace[]` - Get places by country

### Components

#### `<SavedPlaces>`
Main saved places UI component.

**Props**:
- `onPlaceSelect?: (place: SavedPlace | null) => void` - Place selection callback
- `selectedPlace?: SavedPlace | null` - Currently selected place
- `className?: string` - Additional CSS classes

#### `<MapComponent>` (Enhanced)
Map component with saved places support.

**New Props**:
- `savedPlaces?: SavedPlace[]` - Array of places to display
- `selectedPlace?: SavedPlace | null` - Currently selected place
- `onPlaceClick?: (place: SavedPlace) => void` - Place click callback

### Utilities

#### Map Utils (`src/utils/mapUtils.ts`)
- `createSavedPlacesGeoJSON(places, selectedPlace?)` - Create MapBox GeoJSON
- `calculateSavedPlacesBounds(places)` - Calculate map bounds
- `filterSavedPlaces(places, searchTerm, countryCode?)` - Filter places
- `getSavedPlacesCountries(places)` - Get unique country codes

---

## License

This feature is part of the Location History application and follows the same licensing terms as the main project.