import type { SavedPlacesCollection, SavedPlace } from "../types";
import {
  createSavedPlacesGeoJSON,
  calculateSavedPlacesBounds,
  filterSavedPlaces,
  getSavedPlacesCountries
} from "../utils/mapUtils";

// Mock saved places data for testing
const mockSavedPlacesData: SavedPlacesCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [8.2252757, 50.0926477]
      },
      properties: {
        date: "2025-08-28T15:40:37Z",
        google_maps_url: "http://maps.google.com/?cid=11815045187653167984",
        location: {
          address: "Platter Str. 130, 65193 Wiesbaden, Germany",
          country_code: "DE",
          name: "Bft Tankstelle"
        }
      }
    },
    {
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [6.7723704, 51.2242412]
      },
      properties: {
        date: "2025-08-22T13:36:57Z",
        google_maps_url: "http://maps.google.com/?cid=7467159181752196423",
        location: {
          address: "Berger Str. 25, 40213 Düsseldorf, Germany",
          country_code: "DE",
          name: "Studio Ghibli Pop-Up Store"
        }
      }
    },
    {
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [2.3522219, 48.856614]
      },
      properties: {
        date: "2025-07-15T10:30:00Z",
        google_maps_url: "http://maps.google.com/?cid=123456789",
        location: {
          address: "Champ de Mars, 5 Avenue Anatole France, 75007 Paris, France",
          country_code: "FR",
          name: "Eiffel Tower"
        }
      }
    },
    {
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [0, 0]
      },
      properties: {
        date: "2025-06-01T12:00:00Z",
        google_maps_url: "http://maps.google.com/?cid=invalid",
        Comment: "Invalid coordinates test"
      }
    }
  ]
};

/**
 * Test suite for saved places functionality
 * Demonstrates how the saved places system works
 */
export class SavedPlacesTest {
  private places: SavedPlace[];

  constructor() {
    this.places = mockSavedPlacesData.features;
  }

  /**
   * Test basic data loading and filtering
   */
  testDataLoading(): boolean {
    console.log("=== Testing Saved Places Data Loading ===");

    // Test total places loaded
    console.log(`Total places loaded: ${this.places.length}`);

    // Filter out invalid coordinates (0,0)
    const validPlaces = this.places.filter(place => {
      const [lng, lat] = place.geometry.coordinates;
      return lat !== 0 || lng !== 0;
    });

    console.log(`Valid places (excluding 0,0): ${validPlaces.length}`);

    // Test place data structure
    validPlaces.forEach((place, index) => {
      const displayName = place.properties.location?.name ||
                         place.properties.Comment ||
                         "Unnamed Place";
      const [lng, lat] = place.geometry.coordinates;

      console.log(`Place ${index + 1}: ${displayName} at [${lng}, ${lat}]`);
      if (place.properties.location?.country_code) {
        console.log(`  Country: ${place.properties.location.country_code}`);
      }
      if (place.properties.location?.address) {
        console.log(`  Address: ${place.properties.location.address}`);
      }
    });

    return validPlaces.length === 3; // Should have 3 valid places
  }

  /**
   * Test GeoJSON creation for map visualization
   */
  testGeoJSONCreation(): boolean {
    console.log("\n=== Testing GeoJSON Creation ===");

    const validPlaces = this.places.filter(place => {
      const [lng, lat] = place.geometry.coordinates;
      return lat !== 0 || lng !== 0;
    });

    const geoJSON = createSavedPlacesGeoJSON(validPlaces);

    console.log(`GeoJSON type: ${geoJSON.type}`);
    console.log(`Features count: ${geoJSON.features.length}`);

    geoJSON.features.forEach((feature, index) => {
      console.log(`Feature ${index + 1}:`);
      console.log(`  Name: ${feature.properties.name}`);
      console.log(`  Coordinates: [${feature.geometry.coordinates.join(", ")}]`);
      console.log(`  Country: ${feature.properties.countryCode || "N/A"}`);
    });

    return geoJSON.features.length === validPlaces.length;
  }

  /**
   * Test filtering functionality
   */
  testFiltering(): boolean {
    console.log("\n=== Testing Filtering Functionality ===");

    const validPlaces = this.places.filter(place => {
      const [lng, lat] = place.geometry.coordinates;
      return lat !== 0 || lng !== 0;
    });

    // Test search by name
    const studioResults = filterSavedPlaces(validPlaces, "Studio");
    console.log(`Search "Studio": ${studioResults.length} results`);

    // Test search by country
    const franceResults = filterSavedPlaces(validPlaces, "", "FR");
    console.log(`Filter by France: ${franceResults.length} results`);

    const germanyResults = filterSavedPlaces(validPlaces, "", "DE");
    console.log(`Filter by Germany: ${germanyResults.length} results`);

    // Test combined search
    const tankstelleResults = filterSavedPlaces(validPlaces, "Tankstelle");
    console.log(`Search "Tankstelle": ${tankstelleResults.length} results`);

    return studioResults.length === 1 &&
           franceResults.length === 1 &&
           germanyResults.length === 2 &&
           tankstelleResults.length === 1;
  }

  /**
   * Test bounds calculation
   */
  testBoundsCalculation(): boolean {
    console.log("\n=== Testing Bounds Calculation ===");

    const validPlaces = this.places.filter(place => {
      const [lng, lat] = place.geometry.coordinates;
      return lat !== 0 || lng !== 0;
    });

    const bounds = calculateSavedPlacesBounds(validPlaces);
    console.log(`Calculated bounds: SW[${bounds[0].join(", ")}] NE[${bounds[1].join(", ")}]`);

    // Bounds should encompass all valid places
    const [swLng, swLat] = bounds[0];
    const [neLng, neLat] = bounds[1];

    const boundsValid = swLng < neLng && swLat < neLat;
    console.log(`Bounds valid: ${boundsValid}`);

    return boundsValid;
  }

  /**
   * Test country extraction
   */
  testCountryExtraction(): boolean {
    console.log("\n=== Testing Country Extraction ===");

    const countries = getSavedPlacesCountries(this.places);
    console.log(`Unique countries: ${countries.join(", ")}`);

    return countries.includes("DE") && countries.includes("FR");
  }

  /**
   * Run all tests
   */
  runAllTests(): boolean {
    console.log("🚀 Starting Saved Places Tests\n");

    const results = [
      this.testDataLoading(),
      this.testGeoJSONCreation(),
      this.testFiltering(),
      this.testBoundsCalculation(),
      this.testCountryExtraction()
    ];

    const passedTests = results.filter(r => r).length;
    const totalTests = results.length;

    console.log(`\n✅ Tests completed: ${passedTests}/${totalTests} passed`);

    if (passedTests === totalTests) {
      console.log("🎉 All saved places functionality tests passed!");
    } else {
      console.log("❌ Some tests failed. Check implementation.");
    }

    return passedTests === totalTests;
  }

  /**
   * Demonstrate usage patterns
   */
  demonstrateUsage(): void {
    console.log("\n=== Usage Demonstration ===");

    console.log("1. Loading saved places from JSON:");
    console.log("   const response = await fetch('/Saved Places.json');");
    console.log("   const data = await response.json();");
    console.log("   const validPlaces = data.features.filter(place => {");
    console.log("     const [lng, lat] = place.geometry.coordinates;");
    console.log("     return lat !== 0 || lng !== 0;");
    console.log("   });");

    console.log("\n2. Creating map markers:");
    console.log("   const geoJSON = createSavedPlacesGeoJSON(places, selectedPlace);");
    console.log("   map.getSource('saved-places').setData(geoJSON);");

    console.log("\n3. Filtering places:");
    console.log("   const filtered = filterSavedPlaces(places, 'Berlin', 'DE');");

    console.log("\n4. Getting map bounds:");
    console.log("   const bounds = calculateSavedPlacesBounds(places);");
    console.log("   map.fitBounds(bounds, { padding: 50 });");

    console.log("\n5. Component integration:");
    console.log("   <SavedPlaces");
    console.log("     onPlaceSelect={handlePlaceSelect}");
    console.log("     selectedPlace={selectedPlace}");
    console.log("   />");
  }
}

// Export for use in development/testing
export const savedPlacesTest = new SavedPlacesTest();

// Auto-run tests in development
if (process.env.NODE_ENV === 'development') {
  savedPlacesTest.runAllTests();
  savedPlacesTest.demonstrateUsage();
}
