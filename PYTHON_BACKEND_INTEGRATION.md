# Python Backend Integration Guide

This document explains how to integrate your Python questionnaire processing backend with the Arkline TrustOps web platform.

## Overview

The web platform provides:
- Customer authentication and account management
- Questionnaire and compliance document upload/storage
- Status tracking and progress monitoring
- Webhook endpoint for processing status updates
- Download functionality for completed questionnaires

Your Python backend should:
- Process uploaded questionnaires and compliance documents
- Generate AI-assisted responses
- Update the web platform with processing status
- Provide completed questionnaires for download

## Webhook Endpoint

### URL
```
POST https://arklinehq.com/api/webhooks/processing-status
```

### Authentication
Include the webhook secret in the request header:
```
X-Webhook-Secret: {WEBHOOK_SECRET}
```

The webhook secret should be set as an environment variable `WEBHOOK_SECRET` on the web server.

### Request Payload

```json
{
  "questionnaireId": 123,
  "status": "processing",
  "progress": 45,
  "errorMessage": null,
  "completedFileUrl": null,
  "completedFileName": null
}
```

### Status Values
- `pending` - Questionnaire received, waiting to be processed
- `processing` - Currently processing the questionnaire
- `completed` - Processing finished successfully
- `failed` - Processing failed

### Progress Field
- Range: 0-100
- Only used when status is `processing`
- Optional, defaults to 0

### Completed File Fields
- `completedFileUrl` - Public URL to the completed questionnaire file (S3 or similar)
- `completedFileName` - Original filename of the completed questionnaire
- Only required when status is `completed`

### Error Message Field
- `errorMessage` - Description of the error
- Only used when status is `failed`

### Example Requests

**Starting Processing:**
```bash
curl -X POST https://arklinehq.com/api/webhooks/processing-status \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Secret: your-webhook-secret" \
  -d '{
    "questionnaireId": 123,
    "status": "processing",
    "progress": 0
  }'
```

**Updating Progress:**
```bash
curl -X POST https://arklinehq.com/api/webhooks/processing-status \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Secret: your-webhook-secret" \
  -d '{
    "questionnaireId": 123,
    "status": "processing",
    "progress": 50
  }'
```

**Completing Successfully:**
```bash
curl -X POST https://arklinehq.com/api/webhooks/processing-status \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Secret: your-webhook-secret" \
  -d '{
    "questionnaireId": 123,
    "status": "completed",
    "progress": 100,
    "completedFileUrl": "https://s3.amazonaws.com/bucket/questionnaire-123-completed.xlsx",
    "completedFileName": "questionnaire-completed.xlsx"
  }'
```

**Reporting Failure:**
```bash
curl -X POST https://arklinehq.com/api/webhooks/processing-status \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Secret: your-webhook-secret" \
  -d '{
    "questionnaireId": 123,
    "status": "failed",
    "errorMessage": "Failed to parse questionnaire file: Invalid Excel format"
  }'
```

## Processing Flow

### 1. Customer Submits Questionnaire

Customer uploads:
- Security questionnaire (Excel file)
- Compliance documents (SOC 2, ISO, policies, etc.)

### 2. Web Platform Triggers Processing

When customer clicks "Submit for Processing":
1. Creates a `processingJob` record with status `pending`
2. Updates questionnaire status to `processing`
3. Your Python backend should poll or receive a notification to start processing

### 3. Python Backend Processes

Your backend should:
1. Retrieve the questionnaire file from S3
2. Retrieve compliance documents from S3
3. Use AI to draft responses based on compliance docs
4. Generate completed questionnaire file
5. Upload completed file to S3 or your storage
6. Send webhook updates to the web platform

### 4. Web Platform Tracks Status

The web platform:
- Receives webhook updates from your backend
- Updates `processingJob` table with status and progress
- Updates questionnaire status
- Stores completed file reference
- Notifies customer when complete

### 5. Customer Downloads Result

Customer can download the completed questionnaire from the dashboard.

## Database Integration

### Processing Job Table
```sql
CREATE TABLE processing_jobs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  questionnaire_id INT NOT NULL,
  status ENUM('pending', 'processing', 'completed', 'failed') DEFAULT 'pending',
  progress INT DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP,
  FOREIGN KEY (questionnaire_id) REFERENCES questionnaires(id)
);
```

### Questionnaires Table
```sql
CREATE TABLE questionnaires (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  title VARCHAR(255),
  status ENUM('draft', 'uploaded', 'processing', 'completed', 'failed') DEFAULT 'draft',
  progress INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

### Files Table
```sql
CREATE TABLE files (
  id INT PRIMARY KEY AUTO_INCREMENT,
  questionnaire_id INT NOT NULL,
  file_type ENUM('questionnaire', 'compliance_doc', 'completed_questionnaire') NOT NULL,
  file_name VARCHAR(255),
  file_key VARCHAR(255),
  file_url TEXT,
  mime_type VARCHAR(100),
  size INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (questionnaire_id) REFERENCES questionnaires(id)
);
```

## File Storage

### Uploaded Files
- **Location**: S3 bucket under `questionnaires/{user_id}/{questionnaire_id}/`
- **Types**: Excel files (.xlsx, .xls)
- **Access**: Private, presigned URLs for download

### Compliance Documents
- **Location**: S3 bucket under `compliance-docs/{user_id}/{questionnaire_id}/`
- **Types**: PDF, DOCX, TXT, etc.
- **Access**: Private, presigned URLs for download

### Completed Questionnaires
- **Location**: S3 bucket or your storage
- **Type**: Excel file (.xlsx)
- **Access**: Private, presigned URLs for download
- **URL Format**: Provided in webhook request

## Error Handling

### Webhook Validation
- Always validate the `X-Webhook-Secret` header
- Return 401 Unauthorized if secret doesn't match
- Return 400 Bad Request if payload is invalid

### Retry Logic
- Web platform doesn't retry failed webhooks
- Implement your own retry logic in Python backend
- Use exponential backoff for retries

### Notifications
- Web platform automatically notifies owner on completion/failure
- Notifications appear in Manus dashboard

## Environment Variables

Set these on your Python backend:

```bash
# Web platform webhook secret (must match WEBHOOK_SECRET on web server)
WEBHOOK_SECRET=your-secret-key

# Web platform webhook URL
WEBHOOK_URL=https://arklinehq.com/api/webhooks/processing-status

# S3 credentials for file access
AWS_ACCESS_KEY_ID=your-key
AWS_SECRET_ACCESS_KEY=your-secret
AWS_REGION=us-east-1
S3_BUCKET=your-bucket

# Database connection (if needed)
DATABASE_URL=mysql://user:password@host:port/database
```

## Python Backend Example

```python
import requests
import json
from typing import Optional

class ArklineWebhookClient:
    def __init__(self, webhook_url: str, webhook_secret: str):
        self.webhook_url = webhook_url
        self.webhook_secret = webhook_secret
    
    def update_status(
        self,
        questionnaire_id: int,
        status: str,
        progress: int = 0,
        error_message: Optional[str] = None,
        completed_file_url: Optional[str] = None,
        completed_file_name: Optional[str] = None
    ):
        """Send status update to web platform"""
        payload = {
            "questionnaireId": questionnaire_id,
            "status": status,
            "progress": progress,
            "errorMessage": error_message,
            "completedFileUrl": completed_file_url,
            "completedFileName": completed_file_name,
        }
        
        headers = {
            "X-Webhook-Secret": self.webhook_secret,
            "Content-Type": "application/json",
        }
        
        response = requests.post(
            self.webhook_url,
            json=payload,
            headers=headers,
            timeout=30
        )
        
        if response.status_code != 200:
            raise Exception(f"Webhook failed: {response.status_code} {response.text}")
        
        return response.json()

# Usage
client = ArklineWebhookClient(
    webhook_url="https://arklinehq.com/api/webhooks/processing-status",
    webhook_secret="your-webhook-secret"
)

# Start processing
client.update_status(questionnaire_id=123, status="processing", progress=0)

# Update progress
client.update_status(questionnaire_id=123, status="processing", progress=50)

# Complete successfully
client.update_status(
    questionnaire_id=123,
    status="completed",
    progress=100,
    completed_file_url="https://s3.amazonaws.com/bucket/result.xlsx",
    completed_file_name="questionnaire-completed.xlsx"
)

# Report failure
client.update_status(
    questionnaire_id=123,
    status="failed",
    error_message="Failed to process questionnaire"
)
```

## Testing

### Test Webhook Locally
```bash
# Using curl
curl -X POST http://localhost:3000/api/webhooks/processing-status \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Secret: default-secret-change-me" \
  -d '{
    "questionnaireId": 1,
    "status": "processing",
    "progress": 50
  }'
```

### Check Status in Dashboard
1. Login to customer dashboard
2. Navigate to questionnaire detail page
3. Monitor progress bar and status updates
4. Verify notifications appear when complete

## Security Considerations

1. **Webhook Secret**: Change `WEBHOOK_SECRET` environment variable in production
2. **HTTPS**: Always use HTTPS for webhook calls
3. **Validation**: Validate all webhook payloads
4. **Rate Limiting**: Implement rate limiting on webhook endpoint
5. **File Access**: Use presigned URLs with expiration for file downloads
6. **Data Privacy**: Don't log sensitive customer data

## Support

For issues or questions:
1. Check the webhook logs in the web platform
2. Verify webhook secret matches on both sides
3. Test webhook locally before deploying
4. Review error messages in processing job records
