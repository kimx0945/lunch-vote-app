import { google } from 'googleapis';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  try {
    const { menu } = req.body;

    // Best Practice: Server-side validation
    const validMenus = ['bibimbap', 'donkatsu', 'gukbap', 'salad'];
    if (!menu || !validMenus.includes(menu)) {
      return res.status(400).json({ message: 'Invalid or missing menu option' });
    }

    // 1. Authenticate with Google API using Service Account
    // Vercel Environment Variables need to have these configured:
    // GOOGLE_CLIENT_EMAIL, GOOGLE_PRIVATE_KEY
    const client = new google.auth.JWT(
      process.env.GOOGLE_CLIENT_EMAIL,
      null,
      // Replace instances of \n with actual newlines
      (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
      ['https://www.googleapis.com/auth/spreadsheets']
    );

    const sheets = google.sheets({ version: 'v4', auth: client });
    
    // Best Practice: Store sensitive or environment-specific IDs in Environment Variables
    const SPREADSHEET_ID = process.env.GOOGLE_SHEET_ID || '1jID4wRx1tRAV_MwKJXYUKVGmKVhhtmRHL2HKOC44-K0'; 

    // Menu mapping to Korean text to log
    const menuMap = {
        'bibimbap': '비빔밥',
        'donkatsu': '돈까스',
        'gukbap': '국밥',
        'salad': '샐러드'
    };

    const korMenu = menuMap[menu] || menu;
    const timestamp = new Date().toISOString();

    // 2. Append row to Google Sheet
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: 'A:C', // Column A: timestamp, B: menu, C: voter
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [
          [timestamp, korMenu, 'Anonymous']
        ]
      }
    });

    return res.status(200).json({ success: true, message: 'Vote recorded!' });
  } catch (error) {
    console.error('Error writing to Google Sheets:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
}
