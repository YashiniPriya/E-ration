#!/bin/bash
# Diagnostic script to check database state

echo "=========================================="
echo "E-Ration System - Database Diagnostic"
echo "=========================================="
echo ""

echo "Checking connection to MySQL..."
mysql -u root -e "SELECT 1" > /dev/null 2>&1
if [ $? -eq 0 ]; then
  echo "✅ MySQL connection OK"
else
  echo "❌ Cannot connect to MySQL"
  echo "Make sure MySQL is running"
  exit 1
fi

echo ""
echo "Checking database tables..."
DB_NAME=${1:-ration_management}

# List tables
echo "📊 Tables in '$DB_NAME':"
mysql -u root $DB_NAME -e "SHOW TABLES;" 2>/dev/null

echo ""
echo "Checking ration_requests columns..."
mysql -u root $DB_NAME -e "DESCRIBE ration_requests;" 2>/dev/null

echo ""
echo "Checking complaints columns..."
mysql -u root $DB_NAME -e "DESCRIBE complaints;" 2>/dev/null

echo ""
echo "Checking for missing columns..."
COLUMNS=$(mysql -u root $DB_NAME -e "
  SELECT GROUP_CONCAT(COLUMN_NAME) as cols
  FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_NAME = 'ration_requests'
  AND COLUMN_NAME IN ('created_at', 'updated_at')
" 2>/dev/null | tail -1)

if [[ "$COLUMNS" == "created_at,updated_at" ]]; then
  echo "✅ All timestamp columns exist in ration_requests"
else
  echo "⚠️  Missing timestamp columns. Running migrations..."
  # Run migrations
  mysql -u root $DB_NAME < DATABASE_SETUP.sql
  echo "✅ Migrations completed"
fi

echo ""
echo "✅ Diagnostic complete!"
echo ""
echo "Next steps:"
echo "1. Restart backend: npm run dev"
echo "2. Restart frontend: npm start"
echo "3. Test the app"
