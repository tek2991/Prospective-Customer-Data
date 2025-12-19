const fs = require('fs');

console.log('Starting CSV to JSON conversion...\n');

// Read your CSV file
const csvData = fs.readFileSync('offices.csv', 'utf8');
const lines = csvData.split('\n');

// Parse headers
const headers = lines[0].split(',').map(h => h.trim());
console.log('CSV Headers found:', headers);
console.log('Total rows (including header):', lines.length);
console.log('\n');

// Expected headers for the new structure
const expectedHeaders = [
  'office_id',
  'office_name',
  'pincode',
  'office_address1',
  'state_name',
  'circle_name',
  'division_name',
  'sub_division_name'
];

// Validate headers
const missingHeaders = expectedHeaders.filter(h => !headers.includes(h));
if (missingHeaders.length > 0) {
  console.error('⚠️  WARNING: Missing expected headers:', missingHeaders);
  console.log('Expected:', expectedHeaders);
  console.log('Found:', headers);
  console.log('\n');
}

const offices = [];
let skippedRows = 0;

// Parse data rows
for (let i = 1; i < lines.length; i++) {
  const line = lines[i].trim();
  if (!line) {
    skippedRows++;
    continue;
  }
  
  // Split by comma, handling quoted values that might contain commas
  const values = [];
  let currentValue = '';
  let insideQuotes = false;
  
  for (let j = 0; j < line.length; j++) {
    const char = line[j];
    
    if (char === '"') {
      insideQuotes = !insideQuotes;
    } else if (char === ',' && !insideQuotes) {
      values.push(currentValue.trim());
      currentValue = '';
    } else {
      currentValue += char;
    }
  }
  values.push(currentValue.trim()); // Push last value
  
  // Skip rows that don't have enough values
  if (values.length < headers.length) {
    skippedRows++;
    console.log(`⚠️  Skipping row ${i + 1}: has ${values.length} columns, expected ${headers.length}`);
    continue;
  }
  
  const office = {};
  headers.forEach((header, index) => {
    // Remove quotes from values if present
    let value = values[index] || '';
    value = value.replace(/^"(.*)"$/, '$1'); // Remove surrounding quotes
    office[header] = value;
  });
  
  // Validate required fields
  if (!office.office_id || !office.office_name) {
    skippedRows++;
    console.log(`⚠️  Skipping row ${i + 1}: missing office_id or office_name`);
    continue;
  }
  
  offices.push(office);
}

// Save as JSON
fs.writeFileSync('offices.json', JSON.stringify(offices, null, 2));

console.log('\n✓ Conversion completed successfully!');
console.log(`  - Total offices converted: ${offices.length}`);
console.log(`  - Rows skipped: ${skippedRows}`);
console.log(`  - Output file: offices.json`);

// Show sample of converted data
if (offices.length > 0) {
  console.log('\nSample office data (first record):');
  console.log(JSON.stringify(offices[0], null, 2));
}

// Calculate file sizes
const csvSize = (fs.statSync('offices.csv').size / 1024).toFixed(2);
const jsonSize = (fs.statSync('offices.json').size / 1024).toFixed(2);
const reduction = ((1 - (jsonSize / csvSize)) * 100).toFixed(1);

console.log(`\nFile sizes:`);
console.log(`  - CSV: ${csvSize} KB`);
console.log(`  - JSON: ${jsonSize} KB`);
if (jsonSize < csvSize) {
  console.log(`  - Size reduction: ${reduction}% smaller`);
} else {
  console.log(`  - Size increase: ${((jsonSize / csvSize - 1) * 100).toFixed(1)}% larger`);
}

// Group by division for statistics
const divisionStats = {};
offices.forEach(office => {
  const div = office.division_name || 'Unknown';
  divisionStats[div] = (divisionStats[div] || 0) + 1;
});

console.log('\nOffices per Division:');
Object.entries(divisionStats)
  .sort((a, b) => b[1] - a[1])
  .forEach(([division, count]) => {
    console.log(`  - ${division}: ${count} offices`);
  });

// Validation summary
console.log('\n--- Validation Summary ---');
console.log(`Total rows processed: ${lines.length - 1 - skippedRows}`);
console.log(`Successfully converted: ${offices.length}`);
console.log(`Skipped/Invalid: ${skippedRows}`);

// Check for duplicates
const officeIds = offices.map(o => o.office_id);
const duplicateIds = officeIds.filter((id, index) => officeIds.indexOf(id) !== index);
if (duplicateIds.length > 0) {
  console.log(`\n⚠️  WARNING: Found ${duplicateIds.length} duplicate office_id values!`);
  console.log('Duplicates:', [...new Set(duplicateIds)]);
} else {
  console.log('✓ No duplicate office_id values found');
}

console.log('\n✓ Ready to upload to Firebase! Run: node upload-offices.js');