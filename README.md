# Location History Viewer

A web application for visualizing location history data from a Payload CMS API.

## Features

- Interactive map visualization using Leaflet
- Date range filtering
- Multiple authentication methods (Email/Password or API Key)
- Automatic token management and refresh
- Real-time location data processing and filtering

## Authentication Setup

This application supports two authentication methods with the Payload CMS API:

### Method 1: Email/Password Login

1. When you first load the application, you'll be prompted to choose an authentication method
2. Select "Login with Email/Password"
3. Enter your Payload CMS user credentials
4. The application will automatically obtain and store a JWT token

### Method 2: API Key

1. Choose "Use API Key" from the authentication prompt
2. Enter your API key (this should be a valid Payload CMS API key)
3. The key will be stored locally for future requests

## API Configuration

The application is configured to work with the Payload CMS API at `https://api.luckydye.de`. 

To use with a different Payload CMS instance:

1. Edit `src/config.ts`
2. Update the `BASE_URL` in the `API_CONFIG` object:
   ```typescript
   export const API_CONFIG = {
     BASE_URL: "https://your-payload-cms-domain.com",
     // ... rest of config
   };
   ```

### API Endpoints Used

- `POST /api/users/login` - User authentication
- `GET /api/users/me` - Token verification
- `POST /api/users/logout` - User logout
- `GET /api/routes` - Location data retrieval

## Data Format

The application expects location data in the following format:

```json
[
  {
    "last_updated": "2024-01-01T12:00:00Z",
    "attributes": {
      "latitude": 50.4356,
      "longitude": 7.8092,
      "altitude": 100
    }
  }
]
```

## Security Features

- Secure token storage in localStorage
- Automatic token validation and refresh
- Separate handling for JWT tokens vs API keys
- Secure logout that clears stored credentials
- Error handling for expired/invalid tokens

## Data Processing

The application includes several data filtering features:

- **Distance filtering**: Removes unrealistic location jumps (>500m in <12 minutes)
- **Stationary filtering**: Removes points with minimal movement (<30m in <25 minutes)
- **Coordinate validation**: Filters out entries with missing/invalid coordinates

## Usage

1. **Initial Setup**: Open the application and authenticate using one of the available methods
2. **Date Selection**: Use the date picker controls to select your desired date range
3. **View Data**: The map will automatically update to show your location history
4. **Navigation**: Use standard map controls to zoom and pan around your data

## Authentication Status

The application displays your authentication status in the top-right corner:
- Green text indicates successful authentication
- Red text indicates authentication issues
- A logout button is available when authenticated

## Development

### Prerequisites

- Node.js and npm
- Access to a Payload CMS instance
- Valid API credentials or API key

### Local Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

### Configuration

Edit `src/config.ts` to modify:
- API endpoints
- Request timeouts
- Storage keys
- UI settings

## Error Handling

The application includes comprehensive error handling:

- **Network errors**: Displays user-friendly error messages
- **Authentication errors**: Automatically prompts for re-authentication
- **Data errors**: Validates and filters invalid location data
- **API errors**: Shows detailed error information

## Troubleshooting

### Authentication Issues

1. **Invalid credentials**: Verify your email/password or API key
2. **Token expired**: The app will automatically prompt for re-authentication
3. **Permission denied**: Ensure your account has access to the routes endpoint

### Data Loading Issues

1. **No data displayed**: Check the date range and ensure data exists for that period
2. **API errors**: Verify the API endpoint configuration in `config.ts`
3. **Network issues**: Check your internet connection and API server status

### Common Solutions

- Clear localStorage to reset stored tokens: `localStorage.clear()`
- Check browser console for detailed error messages
- Verify API endpoint URLs in the network tab

## Privacy & Security

- Credentials are only stored locally in your browser
- API tokens are transmitted securely over HTTPS
- No location data is stored permanently by the application
- Logout completely clears all stored authentication data

## Browser Support

- Modern browsers with ES6+ support
- Chrome, Firefox, Safari, Edge (latest versions)
- Requires JavaScript enabled