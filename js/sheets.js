// Parse CSV text while keeping commas, quotes, and line breaks inside quoted fields.
function parseCsv(csvText) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i += 1) {
    const character = csvText[i];
    if (inQuotes) {
      if (character === '"' && csvText[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (character === '"') {
        inQuotes = false;
      } else {
        field += character;
      }
    } else if (character === '"') {
      inQuotes = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\n" || character === "\r") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      if (character === "\r" && csvText[i + 1] === "\n") i += 1;
    } else {
      field += character;
    }
  }

  // Keep the final row, including a final field without a trailing newline.
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }

  if (!rows.length) return [];
  const headers = rows.shift().map((header, index) => (index === 0 ? header.replace(/^\uFEFF/, "") : header).trim().toLowerCase());
  return rows.filter((values) => values.some((value) => value.trim() !== "")).map((values) => {
    const record = {};
    headers.forEach((header, index) => {
      if (header) record[header] = (values[index] || "").trim();
    });
    return record;
  });
}

// Fetch a published CSV and add a timestamp so the browser asks for fresh data.
async function fetchSheetCsv(csvUrl) {
  if (!csvUrl) throw new Error("No published CSV URL was provided.");
  const url = new URL(csvUrl, window.location.href);
  url.searchParams.set("_", Date.now().toString());
  const response = await fetch(url);
  if (!response.ok) throw new Error(`CSV request failed (${response.status}).`);
  return parseCsv(await response.text());
}
