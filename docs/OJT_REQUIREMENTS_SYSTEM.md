# OJT Requirements System Documentation

## Overview
The OJT Requirements system has been enhanced to support **two distinct use cases**:

1. **Requirements Checklist** - Requirements that students must accomplish/submit (tracked in the system)
2. **Downloadable Templates** - Reference documents/templates that students can download

## Database Schema

### `ojt_requirements` Table

| Field | Type | Description |
|-------|------|-------------|
| `ojt_requirement_id` | INTEGER | Primary key |
| `requirement_name` | STRING | Name of the requirement (unique) |
| `description` | TEXT | Instructions or details about the requirement |
| `document_url` | STRING (nullable) | URL to the template file for download |
| `is_submission_required` | BOOLEAN | Whether students must submit this for tracking (default: true) |
| `type` | ENUM | Either "pre-ojt" or "post-ojt" |
| `status` | ENUM | Either "active", "expired", or "terminated" |

## Key Concepts

### 1. Submission Required vs Optional
- **`is_submission_required: true`** - Creates tracking records in `student_requirements` table
- **`is_submission_required: false`** - For reference/information only, no submission tracking

### 2. Template Documents
- Optional field (`document_url` can be null)
- Provides downloadable templates for students
- Can be PDF forms, guides, or reference materials

### 3. Requirements Flow

```
OJT Head Creates Requirement
         ↓
   [Requirement Details]
   - Name
   - Description
   - Type (Pre/Post OJT)
   - Template (optional)
   - Submission Required? (checkbox)
         ↓
   If Submission Required:
         ↓
   Student Internship Created
         ↓
   System Creates student_requirements Records
         ↓
   Student Submits Documents
         ↓
   OJT Coordinator Reviews/Approves
```

## Pre-OJT Requirements (Standard List)

1. **Recommendation/Endorsement Letter**
   - Submission: Required
   - Description: Official letter from the school endorsing the student for internship

2. **Acceptance Form**
   - Submission: Required
   - Description: Form confirming the company has accepted the student as an intern

3. **Internship Training Agreement**
   - Submission: Required
   - Description: Agreement outlining the terms and conditions of the internship

4. **Student-Trainee's Personal History Statement**
   - Submission: Required
   - Description: Detailed personal and academic background of the student

5. **Resume/CV**
   - Submission: Required
   - Description: Current curriculum vitae or resume of the student

6. **Parent's Consent for Internship Training**
   - Submission: Required
   - Description: Written consent from parents/guardians allowing the student to undergo internship

7. **Parent/Guardian's Valid ID**
   - Submission: Required
   - Description: Copy of a valid government-issued ID of parent or guardian

8. **Registration Form**
   - Submission: Required
   - Description: Official registration form for the internship program

9. **OJT Time Frame**
   - Submission: Required
   - Description: Document specifying the start and end dates of the internship period

10. **Location Map**
    - Submission: Required
    - Description: Map showing the location of the internship site

11. **Vaccination Card and PhilHealth ID**
    - Submission: Required
    - Description: Proof of vaccination and PhilHealth membership

12. **Certificate of Employment with Job Description**
    - Submission: Required
    - Description: Certificate from the company with detailed job description

13. **Pre-OJT Counseling Slip from OGC**
    - Submission: Required
    - Description: Slip confirming attendance at pre-OJT counseling session

14. **Notarized Memorandum of Agreement (MOA)**
    - Submission: Required
    - Description: Notarized MOA between student, school, and company

15. **Medical Certificate**
    - Submission: Required
    - Description: Certificate of good health from a licensed physician

## Post-OJT Requirements

1. **Narrative Report**
   - Submission: Required
   - Description: Comprehensive narrative report documenting the internship experience, activities, and learnings

## API Endpoints

### Create Requirement
```
POST /api/ojt-requirements
Content-Type: multipart/form-data

Body:
- requirement_name (required)
- type (required): "pre-ojt" | "post-ojt"
- description (optional)
- is_submission_required (optional, default: true)
- file (optional): PDF template
```

### Update Requirement
```
PUT /api/ojt-requirements/:ojt_requirement_id
Content-Type: multipart/form-data

Body:
- requirement_name (optional)
- type (optional)
- description (optional)
- is_submission_required (optional)
- status (optional)
- file (optional): PDF template
```

### Get All Requirements
```
GET /api/ojt-requirements

Query Parameters:
- type: "pre-ojt" | "post-ojt" (optional)
- status: "active" | "expired" | "terminated" (optional)
- search: string (optional)
```

## Frontend Components

### OJTRequirementsTab
Location: `client/src/features/ojt-heads/tabs/OJTRequirementsTab.tsx`

**Features:**
- Create/Edit requirements with full form
- Upload PDF templates
- Set submission tracking
- View/download templates
- Toggle requirement status
- Search and filter by type

**Form Fields:**
- Requirement Name (required) - with FaFileAlt icon
- Description/Instructions (optional) - with FaInfoCircle icon
- Type dropdown (Pre-OJT/Post-OJT)
- Submission Required checkbox - with FaCheckSquare icon
- Upload Template PDF (optional) - with FaUpload icon

**Table Columns:**
1. Requirement (with description below)
2. Type (Pre-OJT/Post-OJT)
3. Submission (Required/Optional badge)
4. Status (Active/Expired/Terminated)
5. Template (link to PDF or "No template")
6. Actions (Edit, Toggle Status)

## Database Migration

Run the migration script to update your database:

```bash
psql -U your_username -d your_database -f server/scripts/migrate-ojt-requirements.sql
```

This will:
1. Add `description` column
2. Add `is_submission_required` column
3. Make `document_url` nullable
4. Remove unique constraint on `document_url`
5. Insert all 15 pre-OJT requirements
6. Insert 1 post-OJT requirement (Narrative Report)

## Use Cases

### Use Case 1: Tracked Requirement with Template
**Example:** Acceptance Form
- `is_submission_required: true`
- `document_url: "path/to/acceptance-form-template.pdf"`

**Student Experience:**
1. Downloads template from requirements list
2. Fills out the form
3. Uploads completed form
4. OJT Coordinator reviews and approves

### Use Case 2: Tracked Requirement without Template
**Example:** Certificate of Employment
- `is_submission_required: true`
- `document_url: null`

**Student Experience:**
1. Reads description/instructions
2. Obtains document from company
3. Uploads received document
4. OJT Coordinator reviews and approves

### Use Case 3: Reference Only (Not Tracked)
**Example:** OJT Guidelines Handbook
- `is_submission_required: false`
- `document_url: "path/to/guidelines.pdf"`

**Student Experience:**
1. Downloads reference document
2. Reads for information
3. No submission required
4. Not tracked in student_requirements

## Benefits

✅ **Flexibility** - Support both tracked and reference-only requirements
✅ **Template Management** - Centralized storage of downloadable forms
✅ **Clear Tracking** - Only relevant requirements create tracking records
✅ **Better UX** - Students see exactly what they need to submit vs. reference
✅ **Reduced Clutter** - Optional requirements don't create unnecessary tracking entries
✅ **Scalability** - Easy to add new requirements without code changes

## Future Enhancements

- [ ] Bulk upload templates
- [ ] Version control for templates
- [ ] Student-facing requirements portal with download center
- [ ] Automatic email notifications when new requirements/templates are added
- [ ] Template usage analytics
- [ ] Multi-file template support (ZIP files)
