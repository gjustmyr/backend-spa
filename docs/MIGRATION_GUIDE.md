# OJT Requirements Migration Guide

## Quick Start

### Step 1: Run Database Migration

Open your PostgreSQL terminal and run:

```bash
# Connect to your database
psql -U postgres -d your_database_name

# Or if you're already in psql:
\i server/scripts/migrate-ojt-requirements.sql
```

### Step 2: Verify Migration

Check the updated table structure:

```sql
\d ojt_requirements
```

You should see:
- `description` (text, nullable)
- `is_submission_required` (boolean, default true)
- `document_url` (string, nullable)

### Step 3: Verify Seeded Data

Check if the 16 requirements were inserted:

```sql
SELECT ojt_requirement_id, requirement_name, type, is_submission_required 
FROM ojt_requirements 
ORDER BY type, requirement_name;
```

Expected results:
- 15 Pre-OJT requirements
- 1 Post-OJT requirement (Narrative Report)

### Step 4: Start the Application

```bash
# Terminal 1 - Start backend
cd server
npm start

# Terminal 2 - Start frontend
cd client
npm run dev
```

### Step 5: Test the Features

1. **Login as OJT Head**
2. **Navigate to OJT Requirements tab**
3. **Test Create:**
   - Click "Add Requirement"
   - Fill in requirement details
   - Toggle "Submission Required" checkbox
   - Upload a PDF template (optional)
   - Submit form

4. **Test Edit:**
   - Click "Edit" on any requirement
   - Update fields
   - Save changes

5. **Test Table Display:**
   - Verify columns show correctly:
     - Requirement name with description
     - Type (Pre-OJT/Post-OJT)
     - Submission badge (Required/Optional)
     - Status badge
     - Template link or "No template"

## Troubleshooting

### Issue: Migration fails with "relation already exists"
**Solution:** The columns already exist, skip that part of the migration

### Issue: Duplicate key error on insert
**Solution:** Requirements already exist, use `ON CONFLICT DO NOTHING` (already in script)

### Issue: Frontend not showing new fields
**Solution:** 
1. Clear browser cache
2. Restart dev server
3. Check browser console for errors

### Issue: File upload not working
**Solution:** 
1. Check `server/middlewares/upload.js` is configured
2. Verify upload directory exists and has write permissions
3. Check Cloudinary configuration if using cloud storage

## Manual Data Entry (Optional)

If you prefer to add requirements manually via the UI:

1. Login as OJT Head
2. Go to OJT Requirements tab
3. Click "Add Requirement"
4. Enter each requirement from the list in `docs/OJT_REQUIREMENTS_SYSTEM.md`

## Rollback (If Needed)

```sql
-- Remove new columns
ALTER TABLE ojt_requirements 
DROP COLUMN IF EXISTS description,
DROP COLUMN IF EXISTS is_submission_required;

-- Make document_url required again (if needed)
ALTER TABLE ojt_requirements 
ALTER COLUMN document_url SET NOT NULL;

-- Re-add unique constraint (if needed)
ALTER TABLE ojt_requirements 
ADD CONSTRAINT ojt_requirements_document_url_key UNIQUE (document_url);

-- Delete seeded requirements (if needed)
DELETE FROM ojt_requirements 
WHERE requirement_name IN (
  'Recommendation/Endorsement Letter',
  'Acceptance Form',
  -- ... add all requirement names
);
```

## Success Indicators

✅ Migration script runs without errors
✅ New columns visible in database
✅ 16 requirements visible in admin panel
✅ Create/Edit modals show all new fields
✅ Table displays submission badge
✅ Template links work (or show "No template")
✅ Checkbox for "Submission Required" works

## Support

If you encounter issues:
1. Check server logs: `server/logs/` or console output
2. Check browser console for frontend errors
3. Verify database connection in `server/config/db.config.js`
4. Check file upload middleware configuration
