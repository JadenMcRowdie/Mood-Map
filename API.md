# API Documentation - Mood Map Dashboard

This document provides detailed technical documentation for the Mood Map Dashboard API endpoints.

## Base URL

```
https://<your-project-id>.supabase.co/functions/v1
```

For Lovable Cloud deployments, replace `<your-project-id>` with your Supabase project ID.

## Authentication

All endpoints currently use **public access** (no authentication required). For production deployments, implement JWT-based authentication.

### Headers

```http
Content-Type: application/json
Authorization: Bearer <supabase-anon-key>
```

## Rate Limiting

Current implementation does not enforce rate limits. Recommended limits for production:

- **Per IP**: 20 requests per minute
- **Per User**: 100 analyses per day
- **Batch Processing**: 50 texts maximum per request

## Endpoints

---

### 1. Analyze Sentiment

Analyzes the sentiment of provided text using AI.

#### Endpoint

```http
POST /analyze-sentiment
```

#### Request Body

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `text` | string | Yes | Text to analyze (max 50,000 characters) |

#### Example Request

```bash
curl -X POST \
  https://<project-id>.supabase.co/functions/v1/analyze-sentiment \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <anon-key>" \
  -d '{
    "text": "I absolutely love this product! It exceeded all my expectations."
  }'
```

#### Success Response

**Status Code**: `200 OK`

```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "text_content": "I absolutely love this product! It exceeded all my expectations.",
    "sentiment": "positive",
    "confidence_score": 0.98,
    "keywords": ["love", "exceeded", "expectations"],
    "created_at": "2025-10-03T14:30:00.000Z"
  }
}
```

#### Response Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | UUID | Unique identifier for the analysis |
| `text_content` | string | Original text analyzed |
| `sentiment` | string | Classification: `positive`, `negative`, or `neutral` |
| `confidence_score` | number | Confidence level (0.0 - 1.0) |
| `keywords` | string[] | Array of 3-5 extracted keywords |
| `created_at` | timestamp | ISO 8601 timestamp |

#### Error Responses

**400 Bad Request** - Invalid input

```json
{
  "error": "Invalid input: text is required"
}
```

**402 Payment Required** - Credits exhausted

```json
{
  "error": "Payment required. Please add credits to your workspace."
}
```

**429 Too Many Requests** - Rate limit exceeded

```json
{
  "error": "Rate limit exceeded. Please try again later."
}
```

**500 Internal Server Error** - Server error

```json
{
  "error": "Failed to analyze sentiment"
}
```

#### Sentiment Classification Logic

| Sentiment | Description | Examples |
|-----------|-------------|----------|
| `positive` | Expresses satisfaction, joy, approval | "great", "excellent", "love it" |
| `negative` | Expresses dissatisfaction, anger, disapproval | "terrible", "hate", "disappointed" |
| `neutral` | Factual, neither positive nor negative | "The product arrived", "It's blue" |

#### Confidence Score Interpretation

| Score Range | Interpretation |
|-------------|----------------|
| 0.90 - 1.00 | Very confident |
| 0.75 - 0.89 | Confident |
| 0.50 - 0.74 | Moderately confident |
| 0.00 - 0.49 | Low confidence |

---

### 2. Parse Document

Extracts text from PDF and Word documents for sentiment analysis.

#### Endpoint

```http
POST /parse-document
```

#### Request Body

**Content-Type**: `multipart/form-data`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `file` | File | Yes | Document file to parse |

#### Supported Formats

- **PDF**: `.pdf`
- **Word Document**: `.doc`
- **Word Document (XML)**: `.docx`

#### Example Request

```bash
curl -X POST \
  https://<project-id>.supabase.co/functions/v1/parse-document \
  -H "Authorization: Bearer <anon-key>" \
  -F "file=@/path/to/document.pdf"
```

#### Success Response

**Status Code**: `200 OK`

```json
{
  "success": true,
  "text": "This is the extracted text from the document...",
  "fileName": "document.pdf",
  "fileSize": 245678,
  "extractedLength": 3456
}
```

#### Response Fields

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | Whether extraction was successful |
| `text` | string | Extracted text content |
| `fileName` | string | Original filename |
| `fileSize` | number | File size in bytes |
| `extractedLength` | number | Length of extracted text in characters |

#### Error Responses

**400 Bad Request** - No file provided

```json
{
  "error": "No file provided"
}
```

**400 Bad Request** - Unsupported file type

```json
{
  "error": "Unsupported file type. Please upload PDF or Word documents."
}
```

**400 Bad Request** - No readable text

```json
{
  "error": "Could not extract readable text from document. The file may be empty, image-based, or corrupted."
}
```

**500 Internal Server Error** - Parsing failure

```json
{
  "error": "Failed to parse document"
}
```

#### File Size Limits

| Limit Type | Value |
|------------|-------|
| Maximum file size | 20 MB |
| Maximum extracted text | 50,000 characters |
| Minimum readable text | 10 characters |

#### Document Parsing Methods

**PDF Files**:
1. Extract text from parentheses (common PDF text format)
2. Extract readable ASCII text patterns
3. Fallback to basic text extraction

**DOCX Files**:
1. Parse XML structure for `<w:t>` tags
2. Extract text content from tags
3. Fallback to readable text patterns

**DOC Files**:
1. Basic binary text extraction
2. Filter readable ASCII characters

#### Limitations

- **Image-based PDFs**: Text extraction is limited for scanned documents
- **Complex Formatting**: Tables, charts, and complex layouts may lose structure
- **Special Characters**: Non-ASCII characters may be filtered
- **Password-Protected**: Encrypted documents cannot be parsed

---

## Database API (via Supabase Client)

### Query Sentiment Analyses

#### JavaScript/TypeScript Example

```typescript
import { supabase } from '@/integrations/supabase/client';

// Get all analyses
const { data, error } = await supabase
  .from('sentiment_analyses')
  .select('*')
  .order('created_at', { ascending: false });

// Get analyses with specific sentiment
const { data, error } = await supabase
  .from('sentiment_analyses')
  .select('*')
  .eq('sentiment', 'positive')
  .order('created_at', { ascending: false });

// Get analyses by date range
const { data, error } = await supabase
  .from('sentiment_analyses')
  .select('*')
  .gte('created_at', '2025-10-01')
  .lte('created_at', '2025-10-31')
  .order('created_at', { ascending: false });

// Count by sentiment
const { data, error } = await supabase
  .from('sentiment_analyses')
  .select('sentiment')
  .then(result => {
    const counts = result.data?.reduce((acc, item) => {
      acc[item.sentiment] = (acc[item.sentiment] || 0) + 1;
      return acc;
    }, {});
    return counts;
  });
```

### Insert Sentiment Analysis

**Note**: Typically done via the `analyze-sentiment` endpoint, but can be done directly:

```typescript
const { data, error } = await supabase
  .from('sentiment_analyses')
  .insert({
    text_content: 'Sample text',
    sentiment: 'positive',
    confidence_score: 0.95,
    keywords: ['sample', 'text']
  })
  .select()
  .single();
```

### Update Sentiment Analysis

```typescript
const { data, error } = await supabase
  .from('sentiment_analyses')
  .update({
    sentiment: 'neutral',
    confidence_score: 0.70
  })
  .eq('id', analysisId)
  .select()
  .single();
```

### Delete Sentiment Analysis

```typescript
const { error } = await supabase
  .from('sentiment_analyses')
  .delete()
  .eq('id', analysisId);
```

---

## Webhook Integration (Future)

### Webhook Events

Not currently implemented. Future webhook events could include:

- `analysis.completed` - When analysis finishes
- `batch.completed` - When batch processing completes
- `document.parsed` - When document parsing succeeds

### Example Webhook Payload

```json
{
  "event": "analysis.completed",
  "timestamp": "2025-10-03T14:30:00.000Z",
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "sentiment": "positive",
    "confidence_score": 0.98
  }
}
```

---

## Error Handling

### Error Response Format

All errors follow this format:

```json
{
  "error": "Human-readable error message"
}
```

### HTTP Status Codes

| Code | Meaning | When Used |
|------|---------|-----------|
| 200 | OK | Request succeeded |
| 400 | Bad Request | Invalid input or missing parameters |
| 402 | Payment Required | API credits exhausted |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Server-side error |

### Best Practices for Error Handling

```typescript
try {
  const { data, error } = await supabase.functions.invoke('analyze-sentiment', {
    body: { text: userInput }
  });

  if (error) {
    // Handle specific error codes
    if (error.status === 429) {
      console.error('Rate limited, retry after delay');
    } else if (error.status === 402) {
      console.error('Credits exhausted, prompt user to add credits');
    } else {
      console.error('Analysis failed:', error.message);
    }
    return;
  }

  // Process successful response
  console.log('Analysis result:', data);
} catch (err) {
  console.error('Network error:', err);
}
```

---

## SDK Examples

### JavaScript/TypeScript

```typescript
import { supabase } from '@/integrations/supabase/client';

// Analyze sentiment
async function analyzeSentiment(text: string) {
  const { data, error } = await supabase.functions.invoke('analyze-sentiment', {
    body: { text }
  });

  if (error) throw error;
  return data;
}

// Parse document
async function parseDocument(file: File) {
  const formData = new FormData();
  formData.append('file', file);

  const { data, error } = await supabase.functions.invoke('parse-document', {
    body: formData
  });

  if (error) throw error;
  return data;
}

// Usage
const result = await analyzeSentiment('This is a great product!');
console.log(`Sentiment: ${result.data.sentiment}`);
console.log(`Confidence: ${result.data.confidence_score}`);
```

### Python

```python
import requests

# Configuration
SUPABASE_URL = "https://<project-id>.supabase.co"
SUPABASE_KEY = "<anon-key>"
BASE_URL = f"{SUPABASE_URL}/functions/v1"

headers = {
    "Authorization": f"Bearer {SUPABASE_KEY}",
    "Content-Type": "application/json"
}

# Analyze sentiment
def analyze_sentiment(text):
    response = requests.post(
        f"{BASE_URL}/analyze-sentiment",
        headers=headers,
        json={"text": text}
    )
    response.raise_for_status()
    return response.json()

# Parse document
def parse_document(file_path):
    with open(file_path, 'rb') as f:
        files = {'file': f}
        response = requests.post(
            f"{BASE_URL}/parse-document",
            headers={"Authorization": f"Bearer {SUPABASE_KEY}"},
            files=files
        )
    response.raise_for_status()
    return response.json()

# Usage
result = analyze_sentiment("This is amazing!")
print(f"Sentiment: {result['data']['sentiment']}")
print(f"Confidence: {result['data']['confidence_score']}")
```

### cURL

```bash
# Analyze sentiment
curl -X POST \
  https://<project-id>.supabase.co/functions/v1/analyze-sentiment \
  -H "Authorization: Bearer <anon-key>" \
  -H "Content-Type: application/json" \
  -d '{"text": "This is wonderful!"}'

# Parse document
curl -X POST \
  https://<project-id>.supabase.co/functions/v1/parse-document \
  -H "Authorization: Bearer <anon-key>" \
  -F "file=@document.pdf"
```

---

## Testing

### Unit Tests

```typescript
import { describe, it, expect } from 'vitest';

describe('Sentiment Analysis API', () => {
  it('should analyze positive sentiment', async () => {
    const result = await analyzeSentiment('I love this!');
    expect(result.data.sentiment).toBe('positive');
    expect(result.data.confidence_score).toBeGreaterThan(0.7);
  });

  it('should handle empty text', async () => {
    await expect(analyzeSentiment('')).rejects.toThrow();
  });
});
```

### Integration Tests

```typescript
describe('Document Parsing API', () => {
  it('should parse PDF document', async () => {
    const file = new File(['test content'], 'test.pdf', { type: 'application/pdf' });
    const result = await parseDocument(file);
    expect(result.success).toBe(true);
    expect(result.text).toBeDefined();
  });
});
```

---

## Versioning

**Current Version**: `v1`

API changes will follow semantic versioning:
- **Major version**: Breaking changes
- **Minor version**: New features (backwards compatible)
- **Patch version**: Bug fixes

---

## Support

For API support:
- Email: support@lovable.dev
- Documentation: https://docs.lovable.dev
- GitHub Issues: [your-repo-url]/issues

---

**Last Updated**: 2025-10-03
