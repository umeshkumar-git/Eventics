# Certificate Generator

This application now includes an enhanced certificate generator using PDFKit that automatically generates professional certificates for users who have attended events.

## Features

- **Professional Design**: Beautiful certificate layout with decorative borders and elegant typography
- **Automatic Generation**: Certificates are generated automatically after event attendance
- **User Download**: Users can download their certificates from their dashboard
- **Admin Access**: Admins can generate certificates for any attendee
- **Unique Certificate IDs**: Each certificate includes a unique identifier for verification

## API Endpoints

### 1. User Certificate Generation
**Endpoint**: `POST /api/certificates/generate`

Allows authenticated users to generate certificates for events they attended.

**Request Body**:
```json
{
  "eventId": "uuid-of-event"
}
```

**Response**: PDF file download

**Requirements**:
- User must be authenticated
- User must have attended the event (attended = true)

### 2. Admin Certificate Generation
**Endpoint**: `POST /api/certificates/admin`

Allows admins to generate certificates for any attendee.

**Request Body**:
```json
{
  "registrationId": "uuid-of-registration"
}
```

**Response**: PDF file download

**Requirements**:
- User must be authenticated
- User must have admin role
- Registration must exist and be marked as attended

### 3. Bulk Certificate Generation
**Endpoint**: `POST /api/certificates/bulk`

Allows admins to generate certificates for all attendees of an event.

**Request Body**:
```json
{
  "eventId": "uuid-of-event"
}
```

**Response**: JSON with base64-encoded certificates
```json
{
  "success": true,
  "count": 25,
  "certificates": [
    {
      "userId": "uuid",
      "userName": "John Doe",
      "data": "base64-encoded-pdf..."
    }
  ]
}
```

**Requirements**:
- User must be authenticated
- User must have admin role
- Event must have at least one attendee

## Usage in Components

### User Dashboard
```tsx
import { CertificateDownload } from '@/components/certificate-download'

<CertificateDownload
  eventId={event.id}
  eventTitle={event.title}
  attended={registration.attended}
/>
```

### Programmatic Generation
```typescript
import { generateCertificate } from '@/lib/certificate'

const certificateBuffer = await generateCertificate({
  participantName: 'John Doe',
  eventTitle: 'Web Development Workshop',
  eventDate: 'November 8, 2025',
  eventLocation: 'Main Auditorium',
  certificateId: 'cert-123-456'
})
```

## Certificate Design

The certificate includes:
- Decorative corner elements
- Double border (outer and inner)
- Event title and details
- Participant name with underline
- Event date and location
- Certificate ID for verification
- Issue date
- Signature and date lines
- Organization branding

## Technical Details

- **PDF Library**: pdf-lib (serverless-friendly)
- **Page Size**: A4 Landscape (842 x 595 points)
- **Runtime**: Node.js
- **File Format**: PDF
- **Fonts**: Standard PDF fonts (TimesRoman, Helvetica)
- **Color Scheme**: Blue theme matching the application

## Database Requirements

The certificate generator requires:
- `registrations` table with `attended` boolean field
- `events` table with event details
- `profiles` table with user information

## Security

- Certificates can only be generated for attended events
- User authentication is required
- Admin endpoints require admin role verification
- All database queries use Row Level Security (RLS)
