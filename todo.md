# Arkline TrustOps SaaS Upgrade TODO

## Phase 1: Database Schema
- [x] Create users table (id, email, password_hash, name, company_name, created_at, updated_at)
- [x] Create questionnaires table (id, user_id, title, status, created_at, updated_at)
- [x] Create files table (id, questionnaire_id, file_type, file_key, file_url, mime_type, size, created_at)
- [x] Create processing_jobs table (id, questionnaire_id, status, progress, error_message, started_at, completed_at)
- [x] Run database migrations with pnpm db:push

## Phase 2: Authentication System
- [x] Create signup page with form validation
- [x] Create login page with form validation
- [x] Implement password hashing and verification
- [x] Set up session management
- [x] Create protected route middleware
- [x] Add logout functionality
- [x] Create useAuth hook for frontend (already exists)

## Phase 3: Customer Portal Pages
- [x] Create dashboard page (list questionnaires with status)
- [x] Create upload questionnaire page (Excel file upload)
- [x] Create upload compliance docs page (multi-file upload)
- [x] Create questionnaire detail page (view status, download)
- [ ] Create account settings page (profile, password change)
- [x] Add navigation between portal pages
- [x] Style portal with consistent design

## Phase 4: Backend API Endpoints
- [x] POST /api/auth/signup - Create new account
- [x] POST /api/auth/login - Login with email/password
- [x] POST /api/auth/logout - Logout
- [x] GET /api/questionnaires - List user's questionnaires
- [x] POST /api/questionnaires - Create new questionnaire
- [x] GET /api/questionnaires/:id - Get questionnaire details
- [x] POST /api/questionnaires/:id/upload-questionnaire - Upload Excel
- [x] POST /api/questionnaires/:id/upload-compliance-docs - Upload compliance files
- [x] GET /api/questionnaires/:id/status - Check processing status
- [x] GET /api/questionnaires/:id/download - Download completed questionnaire
- [x] POST /api/questionnaires/:id/submit - Submit for processing
- [ ] DELETE /api/questionnaires/:id - Delete questionnaire

## Phase 5: File Storage Integration
- [x] Integrate S3 storage helpers (storagePut, storageGet)
- [x] Implement file upload for questionnaires
- [x] Implement file upload for compliance docs
- [x] Implement file download for completed questionnaires
- [x] Add file size validation
- [x] Add file type validation
- [x] Store file metadata in database

## Phase 6: Webhook Integration for Python Backend
- [x] Create webhook endpoint POST /api/webhooks/processing-status
- [x] Implement webhook secret validation (X-Webhook-Secret header)
- [x] Set up processing job status tracking
- [x] Implement error handling and notifications
- [x] Create webhook documentation for Python backend

## Phase 7: Testing & Verification
- [ ] Write vitest tests for auth endpoints
- [ ] Write vitest tests for questionnaire endpoints
- [ ] Write vitest tests for file upload endpoints
- [ ] Test signup/login flow in browser
- [ ] Test file uploads work correctly
- [ ] Test file downloads work correctly
- [ ] Verify protected routes are secure
- [ ] Test status tracking workflow

## Phase 8: Delivery & Documentation
- [x] Create checkpoint with all features
- [x] Document API endpoints for Python backend integration (PYTHON_BACKEND_INTEGRATION.md)
- [x] Prepare webhook endpoint for processing status updates
- [ ] Deliver to user with integration instructions
