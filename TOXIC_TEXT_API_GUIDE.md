# Toxic Text API Guide

## Overview

The Toxic Text API allows browser extensions to submit toxic text data for monitoring and analysis. This API is designed to work with the SafeText Guardian system to track and manage toxic content detected by browser extensions.

## 🚀 Quick Start

### 1. Database Setup
```bash
# Add the toxic texts table to your database
python add_toxic_texts_table.py
```

### 2. Start the Server
```bash
python run.py
# Server runs on http://localhost:8001
```

### 3. Test the API
```bash
python test_toxic_text_api.py
```

## 📊 Database Schema

### Toxic Texts Table
```sql
CREATE TABLE toxic_texts (
    toxic_id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES users(user_id),
    class_id INTEGER NOT NULL REFERENCES classes(class_id),
    toxic_data JSONB NOT NULL,
    severity_level VARCHAR(20) CHECK (severity_level IN ('low', 'medium', 'high', 'critical')),
    detected_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    is_resolved BOOLEAN DEFAULT FALSE,
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by INTEGER REFERENCES users(user_id),
    notes TEXT
);
```

## 🔌 API Endpoints

### Browser Extension Endpoints (No Authentication Required)

#### Submit Toxic Text from Browser Extension
```http
POST /toxic-texts/browser-extension
Content-Type: application/json

{
  "student_id": 3,
  "class_id": 1,
  "toxic_data": {
    "text": "This is toxic content detected by browser extension",
    "url": "https://social-media.com/post/123",
    "timestamp": "2024-01-15T11:45:00Z",
    "context": "Social media post",
    "detected_by": "browser_extension_v1.0",
    "confidence_score": 0.85,
    "detection_method": "ai_analysis"
  },
  "severity_level": "high"
}
```

**Response:**
```json
{
  "toxic_id": 1,
  "student_id": 3,
  "class_id": 1,
  "toxic_data": { ... },
  "severity_level": "high",
  "detected_at": "2024-01-15T11:45:00Z",
  "is_resolved": false,
  "resolved_at": null,
  "resolved_by": null,
  "student_info": {
    "user_id": 3,
    "username": "student1",
    "email": "student1@school.edu"
  },
  "class_info": {
    "class_id": 1,
    "class_name": "Mathematics 101",
    "class_code": "MATH101"
  }
}
```

### Authenticated Endpoints

#### Create Toxic Text (Authenticated)
```http
POST /toxic-texts/
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json

{
  "student_id": 3,
  "class_id": 1,
  "toxic_data": {
    "text": "Toxic message content",
    "url": "https://example.com",
    "timestamp": "2024-01-15T10:30:00Z"
  },
  "severity_level": "medium",
  "notes": "Additional notes"
}
```

#### Get Toxic Texts List
```http
GET /toxic-texts/?page=1&size=10&student_id=3&severity_level=high&is_resolved=false
Authorization: Bearer YOUR_JWT_TOKEN
```

**Query Parameters:**
- `page`: Page number (default: 1)
- `size`: Page size (default: 10, max: 100)
- `student_id`: Filter by student ID
- `class_id`: Filter by class ID
- `severity_level`: Filter by severity (low, medium, high, critical)
- `is_resolved`: Filter by resolution status (true/false)
- `start_date`: Filter by start date (ISO format)
- `end_date`: Filter by end date (ISO format)

#### Get Specific Toxic Text
```http
GET /toxic-texts/{toxic_id}
Authorization: Bearer YOUR_JWT_TOKEN
```

#### Update Toxic Text
```http
PUT /toxic-texts/{toxic_id}
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json

{
  "severity_level": "critical",
  "notes": "Updated notes"
}
```

#### Resolve Toxic Text
```http
PUT /toxic-texts/{toxic_id}/resolve
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json

{
  "is_resolved": true,
  "notes": "Resolved after investigation"
}
```

#### Delete Toxic Text (Admin Only)
```http
DELETE /toxic-texts/{toxic_id}
Authorization: Bearer ADMIN_JWT_TOKEN
```

### Statistics and Reporting

#### Get Overall Statistics (Admin Only)
```http
GET /toxic-texts/statistics/overview?class_id=1&days=30
Authorization: Bearer ADMIN_JWT_TOKEN
```

#### Get Student Summary
```http
GET /toxic-texts/student/{student_id}/summary
Authorization: Bearer YOUR_JWT_TOKEN
```

#### Get Class Summary (Teacher Only)
```http
GET /toxic-texts/class/{class_id}/summary
Authorization: Bearer TEACHER_JWT_TOKEN
```

#### Get Teacher's Toxic Texts
```http
GET /toxic-texts/teacher/my-classes?limit=100
Authorization: Bearer TEACHER_JWT_TOKEN
```

#### Get Student's Own Toxic Texts
```http
GET /toxic-texts/student/my-toxic-texts?limit=50
Authorization: Bearer STUDENT_JWT_TOKEN
```

## 🔐 Authentication & Authorization

### Role-Based Access Control

#### **Admin**
- ✅ Full access to all toxic text operations
- ✅ Can view statistics and reports
- ✅ Can delete toxic texts
- ✅ Can resolve any toxic text

#### **Teacher**
- ✅ Can view toxic texts from their classes
- ✅ Can resolve toxic texts from their classes
- ✅ Can view class summaries
- ❌ Cannot delete toxic texts
- ❌ Cannot view other teachers' classes

#### **Student**
- ✅ Can view their own toxic texts
- ✅ Can view their own summary
- ❌ Cannot resolve toxic texts
- ❌ Cannot view other students' data

#### **Parent**
- ✅ Can view their children's toxic texts
- ✅ Can view their children's summaries
- ❌ Cannot resolve toxic texts

## 📱 Browser Extension Integration

### Example JavaScript Integration

```javascript
// Submit toxic text from browser extension
async function submitToxicText(studentId, classId, toxicData) {
  try {
    const response = await fetch('http://localhost:8001/toxic-texts/browser-extension', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        student_id: studentId,
        class_id: classId,
        toxic_data: {
          text: toxicData.text,
          url: window.location.href,
          timestamp: new Date().toISOString(),
          context: toxicData.context,
          detected_by: 'browser_extension_v1.0',
          confidence_score: toxicData.confidence,
          detection_method: 'ai_analysis'
        },
        severity_level: toxicData.severity
      })
    });
    
    if (response.ok) {
      const result = await response.json();
      console.log('Toxic text submitted:', result.toxic_id);
      return result;
    } else {
      console.error('Failed to submit toxic text:', response.statusText);
    }
  } catch (error) {
    console.error('Error submitting toxic text:', error);
  }
}

// Usage example
const toxicData = {
  text: "This is a toxic message",
  context: "Chat message",
  confidence: 0.85,
  severity: "medium"
};

submitToxicText(3, 1, toxicData);
```

## 📊 Data Structure

### Toxic Data JSON Format
```json
{
  "text": "The actual toxic text content",
  "url": "https://example.com/page",
  "timestamp": "2024-01-15T10:30:00Z",
  "context": "Chat message, social media post, etc.",
  "detected_by": "browser_extension_v1.0",
  "confidence_score": 0.85,
  "detection_method": "ai_analysis",
  "additional_metadata": {
    "browser": "Chrome",
    "extension_version": "1.0.0",
    "page_title": "Example Page"
  }
}
```

### Severity Levels
- **low**: Minor toxic content
- **medium**: Moderate toxic content
- **high**: Serious toxic content
- **critical**: Extremely serious toxic content

## 🧪 Testing

### Run the Test Suite
```bash
# Test the toxic text API
python test_toxic_text_api.py
```

### Manual Testing with curl

#### Submit from Browser Extension
```bash
curl -X POST "http://localhost:8001/toxic-texts/browser-extension" \
  -H "Content-Type: application/json" \
  -d '{
    "student_id": 3,
    "class_id": 1,
    "toxic_data": {
      "text": "Test toxic content",
      "url": "https://example.com",
      "timestamp": "2024-01-15T10:30:00Z"
    },
    "severity_level": "medium"
  }'
```

#### Get Toxic Texts (with authentication)
```bash
curl -X GET "http://localhost:8001/toxic-texts/" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## 📈 Monitoring and Analytics

### Key Metrics
- Total toxic texts detected
- Resolution rate
- Severity distribution
- Student-specific summaries
- Class-specific summaries
- Time-based trends

### Dashboard Integration
The API provides comprehensive statistics that can be integrated into dashboards for:
- Real-time monitoring
- Trend analysis
- Student behavior tracking
- Class performance metrics

## 🔧 Configuration

### Environment Variables
```bash
# Database configuration
DATABASE_URL=postgresql://username:password@localhost:5432/database

# JWT configuration
SECRET_KEY=your-secret-key-here
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

### CORS Configuration
The API supports CORS for browser extension integration. Configure allowed origins in `main.py`:

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

## 🚨 Error Handling

### Common Error Responses

#### 400 Bad Request
```json
{
  "detail": "Toxic data must contain text field"
}
```

#### 401 Unauthorized
```json
{
  "detail": "Could not validate credentials"
}
```

#### 403 Forbidden
```json
{
  "detail": "Access denied"
}
```

#### 404 Not Found
```json
{
  "detail": "Toxic text not found"
}
```

## 📚 API Documentation

Once the server is running, you can access:
- **Swagger UI**: http://localhost:8001/docs
- **ReDoc**: http://localhost:8001/redoc

## 🎯 Use Cases

### 1. Browser Extension Integration
- Real-time toxic content detection
- Automatic submission to monitoring system
- Student behavior tracking

### 2. Teacher Dashboard
- Monitor student online behavior
- Identify at-risk students
- Track class-wide trends

### 3. Administrative Reporting
- System-wide analytics
- Compliance monitoring
- Policy enforcement

### 4. Parent Notifications
- Child safety monitoring
- Behavioral insights
- Intervention alerts

## 🔒 Security Considerations

1. **Data Privacy**: Toxic text data is stored securely and access is role-based
2. **Audit Trail**: All actions are logged for compliance
3. **Input Validation**: All data is validated before storage
4. **Rate Limiting**: Consider implementing rate limiting for browser extensions
5. **Data Retention**: Implement data retention policies for toxic text data

## 🚀 Production Deployment

### Database Migration
```bash
# Run the migration script
python add_toxic_texts_table.py
```

### Server Configuration
```bash
# Production server
uvicorn main:app --host 0.0.0.0 --port 8001 --workers 4
```

### Monitoring
- Set up logging for toxic text submissions
- Monitor API performance
- Track error rates
- Set up alerts for critical issues

---

**Need help?** Check the main README.md or contact the development team.
