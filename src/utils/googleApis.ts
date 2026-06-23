/**
 * Google Drive and Sheets API Integrations
 * Communicates directly with Google API endpoints using the dynamic client OAuth token.
 */

export interface GoogleFile {
  id: string;
  name: string;
  webViewLink?: string;
}

export interface SheetRow {
  values: string[];
}

/**
 * List spreadsheet files from Google Drive
 */
export async function fetchSpreadsheetsFromDrive(accessToken: string): Promise<GoogleFile[]> {
  try {
    const response = await fetch(
      'https://www.googleapis.com/drive/v3/files?q=mimeType%3D%27application%2Fvnd.google-apps.spreadsheet%27+and+trashed%3Dfalse&fields=files(id%2Cname%2CwebViewLink)&pageSize=30',
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || 'Gagal memuat Drive files');
    }

    const data = await response.json();
    return data.files || [];
  } catch (error) {
    console.error('Error fetching spreadsheets:', error);
    throw error;
  }
}

/**
 * Create a new empty Google Spreadsheet in user's Drive, pre-formatted for Automation
 */
export async function createAutomationSpreadsheet(accessToken: string, title: string): Promise<GoogleFile> {
  try {
    // 1. Create spreadsheet using Sheets API
    const createResp = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        properties: {
          title: title,
        },
        sheets: [
          {
            properties: {
              title: 'Workflow_Data_Automated',
              gridProperties: {
                frozenRowCount: 1,
              },
            },
            data: [
              {
                startRow: 0,
                startColumn: 0,
                rowData: [
                  {
                    values: [
                      { userEnteredValue: { stringValue: 'Timestamp' } },
                      { userEnteredValue: { stringValue: 'ID Transaksi (E2E Encrypted)' } },
                      { userEnteredValue: { stringValue: 'Kategori' } },
                      { userEnteredValue: { stringValue: 'Nomor Rahasia (E2E Encrypted)' } },
                      { userEnteredValue: { stringValue: 'Petugas' } },
                      { userEnteredValue: { stringValue: 'Status Integrasi' } },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      }),
    });

    if (!createResp.ok) {
      const err = await createResp.json();
      throw new Error(err.error?.message || 'Gagal membuat file Google Sheet baru');
    }

    const sheetData = await createResp.json();
    
    return {
      id: sheetData.spreadsheetId,
      name: sheetData.properties.title,
      webViewLink: `https://docs.google.com/spreadsheets/d/${sheetData.spreadsheetId}/edit`,
    };
  } catch (error) {
    console.error('Error creating spreadsheet:', error);
    throw error;
  }
}

/**
 * Get rows from specific Sheet
 */
export async function fetchSpreadsheetRows(
  accessToken: string,
  spreadsheetId: string,
  sheetName: string = 'Workflow_Data_Automated'
): Promise<string[][]> {
  try {
    const response = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(sheetName)}!A2:F100`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (!response.ok) {
      // If the sheet doesn't exist yet, we will fallback to query sheet metadata to find names
      const metadataResp = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}`, {
         headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (metadataResp.ok) {
         const meta = await metadataResp.json();
         const firstSheetName = meta.sheets?.[0]?.properties?.title || 'Sheet1';
         const retryResp = await fetch(
           `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(firstSheetName)}!A2:F100`,
           { headers: { Authorization: `Bearer ${accessToken}` } }
         );
         if (retryResp.ok) {
           const retryData = await retryResp.json();
           return retryData.values || [];
         }
      }
      throw new Error('Gagal mengambil data baris');
    }

    const data = await response.json();
    return data.values || [];
  } catch (error) {
    console.error('Error fetching spreadsheet rows:', error);
    return [];
  }
}

/**
 * Append row values to a specific Google Sheet
 */
export async function appendRowToSpreadsheet(
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
  rowValues: string[]
): Promise<boolean> {
  try {
    const range = `${sheetName || 'Workflow_Data_Automated'}!A1`;
    const response = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          range: range,
          majorDimension: 'ROWS',
          values: [rowValues],
        }),
      }
    );

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error?.message || 'Gagal menambahkan baris ke Google Sheet');
    }

    return true;
  } catch (error) {
    console.error('Error appending row to Google Sheet:', error);
    throw error;
  }
}
