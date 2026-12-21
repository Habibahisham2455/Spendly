/**
 * bankSmsParser.js — Bank Transaction SMS Parser & Mobile Integration Logic
 *
 * Architecture for Mobile App Transition:
 * When porting SmartSpend AI to a mobile app (e.g., React Native or Flutter):
 * 1. Android Permission Request: Requires `android.permission.RECEIVE_SMS` and `android.permission.READ_SMS`.
 * 2. Background Receiver: A BroadcastReceiver listens for incoming SMS messages matching bank sender IDs.
 * 3. Parser Pipeline: Extracts amount, currency, merchant, card/account suffix, and automatically classifies category.
 * 4. Fallback (Web App): Active bank accounts are managed manually in the user profile, with manual SMS test simulation.
 */

const CATEGORY_KEYWORDS = {
  'Food': ['restaurant', 'mcdonald', 'burger', 'kfc', 'pizza', 'groceries', 'supermarket', 'market', 'carrefour', 'walmart', 'bakery', 'dinner', 'lunch'],
  'Drinks': ['coffee', 'starbucks', 'costa', 'cafe', 'espresso', 'barista', 'dunkin'],
  'Transport': ['uber', 'lyft', 'careem', 'metro', 'taxi', 'bus', 'fuel', 'petrol', 'gas station', 'shell', 'total'],
  'Shopping': ['amazon', 'zara', 'h&m', 'nike', 'apple', 'store', 'mall', 'boutique', 'fashion'],
  'Entertainment': ['netflix', 'spotify', 'cinema', 'theatre', 'steam', 'playstation', 'disney'],
  'Healthcare': ['pharmacy', 'hospital', 'clinic', 'dentist', 'health', 'medical', 'chemist'],
};

/**
 * Predict transaction category from merchant or SMS text.
 * @param {string} text
 * @returns {string}
 */
export function detectCategoryFromText(text = '') {
  const lower = text.toLowerCase();
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some((kw) => lower.includes(kw))) {
      return category;
    }
  }
  return 'Other';
}

/**
 * Parses an incoming bank SMS notification into a standardized transaction.
 *
 * Example SMS formats:
 * - "Purchase of USD 42.50 with card ending 4321 at STARBUCKS on 2026-11-20. Avail Bal: $1,200.00"
 * - "Debit: $18.90 spent at Uber on Nov 15 using A/C **8899"
 * - "Your account ending 5555 was debited by EUR 120.00 at ZARA on 2026-11-22"
 *
 * @param {string} smsText
 * @returns {{
 *   success: boolean,
 *   transaction?: {
 *     amount: number,
 *     type: 'expense'|'income',
 *     category: string,
 *     note: string,
 *     date: string,
 *     accountEnding?: string,
 *     rawSms: string
 *   },
 *   error?: string
 * }}
 */
export function parseBankSms(smsText = '') {
  if (!smsText || typeof smsText !== 'string') {
    return { success: false, error: 'Empty SMS text provided.' };
  }

  const clean = smsText.replace(/,/g, '');

  // 1. Amount Extraction (supports $, USD, EUR, EGP, AED, GBP or plain number before/after keywords)
  const amountRegex = /(?:(?:USD|EUR|GBP|EGP|AED|\$|€|£)\s*(\d+(?:\.\d{1,2})?))|(?:(\d+(?:\.\d{1,2})?)\s*(?:USD|EUR|GBP|EGP|AED))/i;
  const amountMatch = clean.match(amountRegex);
  const rawAmount = amountMatch ? parseFloat(amountMatch[1] || amountMatch[2]) : null;

  if (!rawAmount || isNaN(rawAmount) || rawAmount <= 0) {
    return { success: false, error: 'Could not detect a valid transaction amount from SMS.' };
  }

  // 2. Transaction Type (defaults to expense unless credit/deposited/refund mentioned)
  const isIncome = /\b(credited|credit|deposited|refund|received|salary)\b/i.test(clean);
  const type = isIncome ? 'income' : 'expense';

  // 3. Merchant / Note Extraction
  const merchantRegex = /(?:at|to|in|at\s+merchant)\s+([A-Za-z0-9\s&'-]{2,25})(?:\s+on|\.|\s+using|\s+with|\s+Avail|$)/i;
  const merchantMatch = clean.match(merchantRegex);
  const note = merchantMatch ? merchantMatch[1].trim() : 'Bank SMS Transaction';

  // 4. Card or Account Ending Digits
  const accountRegex = /(?:card|account|a\/c)(?:\s+ending|\s+no\.?|\s*\*{1,4})?\s*(\d{4})/i;
  const accountMatch = clean.match(accountRegex);
  const accountEnding = accountMatch ? accountMatch[1] : undefined;

  // 5. Category Detection
  const category = isIncome ? 'Other' : detectCategoryFromText(note + ' ' + clean);

  // 6. Date (defaults to today ISO YYYY-MM-DD)
  const todayStr = new Date().toISOString().slice(0, 10);

  return {
    success: true,
    transaction: {
      amount: Math.round(rawAmount * 100) / 100,
      type,
      category,
      note,
      date: todayStr,
      accountEnding,
      rawSms: smsText,
    },
  };
}
