# Enterprise KB Chatbot - New Features

## 1. Word & PDF Summarization

### Overview
Automatic document summarization for Word (.docx), PDF, and text files with intelligent content extraction and AI-powered summaries.

### Features
- **Automatic Summarization**: Summaries are generated automatically when documents are uploaded and indexed
- **Multi-format Support**: Supports PDF, DOCX, and TXT files
- **Smart Extraction**: Uses `mammoth` for Word documents and `pdf-parse` for PDFs
- **Brief & Comprehensive Modes**: Choose between concise or detailed summaries
- **Storage**: Summaries are stored in the database for quick retrieval

### API Endpoints

#### Upload & Auto-Summarize Document
```bash
POST /documents
Content-Type: multipart/form-data

file: <your-file.pdf|.docx|.txt>
```

Response:
```json
{
  "id": "doc-uuid",
  "filename": "document.pdf",
  "status": "PROCESSING",
  "organizationId": "org-id",
  "createdAt": "2024-01-01T00:00:00Z"
}
```

#### Get Document Summary
```bash
GET /documents/{documentId}/summary
```

Response:
```json
{
  "summary": "This document covers the key principles of enterprise knowledge management..."
}
```

#### Generate/Regenerate Summary
```bash
POST /documents/{documentId}/summarize
```

Response:
```json
{
  "documentId": "doc-uuid",
  "summary": "Comprehensive summary of the document..."
}
```

### Technical Implementation
- Uses **LangChain** for text splitting and processing
- Integrates **Groq API** for AI-powered summarization
- Automatic summary generation during document ingestion
- Supports batch summarization

### Configuration
Set the following environment variables:
```env
GROQ_API_KEY=your-groq-api-key
GROQ_MODEL=llama-3.1-8b-instant
HUGGINGFACEHUB_API_TOKEN=your-hf-token
SUPABASE_URL=your-supabase-url
SUPABASE_SERVICE_ROLE_KEY=your-supabase-key
S3_BUCKET=your-storage-bucket
```

---

## 2. Memory & Personalization

### Overview
Enhanced conversational AI with user personalization, preference management, and context-aware responses based on conversation history.

### Features
- **User Preferences**: Store and manage individual user preferences
- **Response Style**: Choose between concise, detailed, or balanced responses
- **Tonality Control**: Select professional, friendly, or technical tone
- **Conversation Context**: AI remembers previous conversations for better context
- **Auto-summarization**: Optional automatic summary generation for chat sessions
- **Language Support**: Manage language preferences

### Personalization Options

```typescript
interface UserPreferences {
  responseStyle?: 'concise' | 'detailed' | 'balanced';      // Default: balanced
  tonality?: 'professional' | 'friendly' | 'technical';     // Default: professional
  includeSourceDocuments?: boolean;                          // Default: true
  language?: string;                                          // Default: 'en'
  theme?: 'light' | 'dark';                                  // Default: light
  maxResponseLength?: number;                                 // Default: 1000
  autoSummary?: boolean;                                      // Default: true
  conversationStyle?: 'contextual' | 'standalone';           // Default: contextual
}
```

### API Endpoints

#### Get User Preferences
```bash
GET /chat/preferences
Authorization: Bearer <token>
```

Response:
```json
{
  "responseStyle": "balanced",
  "tonality": "professional",
  "includeSourceDocuments": true,
  "language": "en",
  "theme": "light",
  "maxResponseLength": 1000,
  "autoSummary": true,
  "conversationStyle": "contextual"
}
```

#### Update User Preferences
```bash
PUT /chat/preferences
Authorization: Bearer <token>
Content-Type: application/json

{
  "responseStyle": "concise",
  "tonality": "friendly",
  "maxResponseLength": 500
}
```

#### Get Conversation History
```bash
GET /chat/history/{sessionId}
Authorization: Bearer <token>
```

Response:
```json
[
  {
    "id": "session-uuid",
    "title": "Project Discussion",
    "messages": [
      {
        "id": "msg-uuid",
        "role": "user",
        "content": "Tell me about project X"
      },
      {
        "id": "msg-uuid-2",
        "role": "assistant",
        "content": "Project X is..."
      }
    ]
  }
]
```

#### Send Chat Message (with personalization)
```bash
POST /chat/message
Authorization: Bearer <token>
Content-Type: application/json

{
  "query": "What are the key points from the document?",
  "sessionId": "session-uuid"
}
```

Response:
```json
{
  "answer": "The key points are...",
  "sources": ["doc-id-1", "doc-id-2"],
  "sessionId": "session-uuid"
}
```

### How It Works

1. **Preference Loading**: When a user sends a message, their preferences are automatically loaded
2. **System Prompt Enhancement**: User preferences are incorporated into the AI system prompt
3. **Context Awareness**: Recent conversation history is added for better context
4. **Response Styling**: Responses are formatted according to user preferences
5. **Memory Integration**: Each message is stored in the chat history for future reference

### Usage Examples

#### Example 1: Concise Professional Response
User preferences:
```json
{
  "responseStyle": "concise",
  "tonality": "professional"
}
```

The AI will provide brief, formal answers optimized for quick reading.

#### Example 2: Detailed Friendly Response
User preferences:
```json
{
  "responseStyle": "detailed",
  "tonality": "friendly",
  "conversationStyle": "contextual"
}
```

The AI will provide comprehensive, conversational answers while referencing previous topics.

#### Example 3: Technical Documentation Style
User preferences:
```json
{
  "responseStyle": "detailed",
  "tonality": "technical",
  "includeSourceDocuments": true
}
```

The AI will provide detailed technical explanations with source citations.

### Technical Implementation
- **Service**: `PersonalizationService` manages all preference-related operations
- **Integration**: Integrated into `ChatService` for automatic preference application
- **Storage**: Preferences stored as JSON in PostgreSQL User model
- **Context Awareness**: Uses recent conversation history for contextual understanding

### Database Schema
User preferences are stored in the `User.preferences` JSON field:
```sql
ALTER TABLE "User" ADD COLUMN preferences JSONB;
```

Chat history is managed through:
- `ChatSession` model: Tracks conversation sessions
- `ChatMessage` model: Stores individual messages

---

## Combined Usage: Summarization + Personalization

### Workflow Example
1. Upload a PDF document → Auto-summarized
2. Query: "Summarize the key points"
3. AI respects user preferences (response style, tonality)
4. Response includes relevant document excerpts
5. Conversation is stored for future reference

### Benefits
- Faster document understanding through auto-summaries
- Personalized interactions based on user style preferences
- Better context through conversation memory
- More relevant responses for enterprise use cases

---

## Migration Steps

### Database Schema Updates
If starting fresh, the existing Prisma schema includes all necessary fields:
- `User.preferences` (JSON)
- `Document.summary` (Text)
- `ChatSession` and `ChatMessage` models

If migrating from an older version:
```bash
# Run migrations
npm run prisma:migrate

# Or if using Prisma directly
npx prisma migrate dev --name add_personalization
```

### Backend Services
1. Ensure all new services are properly imported in modules
2. Run backend tests: `npm test`
3. Build backend: `npm run build`

---

## Testing

### Test Endpoints
```bash
# Test summarization
curl -X GET http://localhost:3000/documents/{id}/summary

# Test preferences
curl -X GET http://localhost:3000/chat/preferences \
  -H "Authorization: Bearer <token>"

# Update preferences
curl -X PUT http://localhost:3000/chat/preferences \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"responseStyle": "concise"}'

# Send personalized message
curl -X POST http://localhost:3000/chat/message \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"query": "What are the key points?"}'
```

---

## Future Enhancements
- Multi-language summarization
- Summarization customization (length, format)
- User behavior analytics
- Personalization profiles/templates
- Document comparison summaries
- Conversation export and archiving
