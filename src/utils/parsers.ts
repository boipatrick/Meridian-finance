import { Category, PaymentMethod, Transaction, TransactionType } from '../types/finance';

export interface ParsedTransactionDraft {
  id: string;
  date: string;
  timeStr?: string;
  amount: number;
  type: TransactionType;
  paymentMethod: PaymentMethod;
  mpesaCode?: string;
  feeAmount?: number;
  balanceAfter?: number;
  counterparty: string;
  note: string;
  source: 'mpesa_sms' | 'kcb_sms' | 'mpesa_statement' | 'kcb_statement';
  isDuplicate: boolean;
  duplicateReason?: string;
  suggestedCategoryId?: string;
  likelyFuliza?: boolean;
  rawSnippet?: string;
}

function parseKenyanAmount(raw: string): number {
  const cleaned = raw.replace(/,/g, '').trim();
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : Math.round(num * 100) / 100;
}

function parseDateFromText(text: string): string {
  // Prioritize Safaricom's "on DD/MM/YY" transaction date before any WhatsApp header timestamp
  const onDmyMatch = text.match(/\bon\s+(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/i);
  if (onDmyMatch) {
    const day = onDmyMatch[1].padStart(2, '0');
    const month = onDmyMatch[2].padStart(2, '0');
    const year = onDmyMatch[3].length === 2 ? `20${onDmyMatch[3]}` : onDmyMatch[3];
    return `${year}-${month}-${day}`;
  }

  // Format: 10/12/26 or 10/12/2026 or 2026-12-10
  const isoMatch = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (isoMatch) return isoMatch[0];

  const dmyMatch = text.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, '0');
    const month = dmyMatch[2].padStart(2, '0');
    const year = dmyMatch[3].length === 2 ? `20${dmyMatch[3]}` : dmyMatch[3];
    return `${year}-${month}-${day}`;
  }

  return new Date().toISOString().slice(0, 10);
}

function parseTimeFromText(text: string): string | undefined {
  const atTimeMatch = text.match(/\bat\s+(\d{1,2}:\d{2}\s*(?:AM|PM)?)\b/i);
  if (atTimeMatch) return atTimeMatch[1].trim().toUpperCase();
  const waTimeMatch = text.match(/\[(\d{1,2}:\d{2})/);
  if (waTimeMatch) return waTimeMatch[1];
  return undefined;
}

function stripSmsBoilerplate(raw: string): string {
  return raw
    // Strip leading WhatsApp export / copy-paste headers: "[12:11, 12/10/2026] P.N: " or "10/12/2026, 12:11 - P.N: "
    .replace(/^\[\d{1,2}:\d{2}(?::\d{2})?,\s*\d{1,2}\/\d{1,2}\/\d{2,4}\]\s*[^:\n]{1,40}:\s*/i, '')
    .replace(/^\d{1,2}\/\d{1,2}\/\d{2,4},\s*\d{1,2}:\d{2}(?:\s*[APap][Mm])?\s*-\s*[^:\n]{1,40}:\s*/i, '')
    // Strip Safaricom trailing ads / URLs / daily limits
    .replace(/Amount you can transact within the day is[\s\S]*$/i, '')
    .replace(/See all your balances now[\s\S]*$/i, '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function checkDuplicate(
  draft: { mpesaCode?: string; date: string; amount: number; note: string },
  existingTransactions: Transaction[]
): { isDuplicate: boolean; duplicateReason?: string } {
  if (draft.mpesaCode) {
    const codeUpper = draft.mpesaCode.toUpperCase();
    const matchByCode = existingTransactions.find(
      (t) => t.mpesaCode && t.mpesaCode.toUpperCase() === codeUpper
    );
    if (matchByCode) {
      return {
        isDuplicate: true,
        duplicateReason: `M-Pesa code ${codeUpper} already exists (${matchByCode.date})`,
      };
    }
  }

  const matchByTuple = existingTransactions.find(
    (t) =>
      !t.isFeeEntry &&
      t.date === draft.date &&
      Math.abs(t.amount - draft.amount) < 0.01 &&
      t.note.toLowerCase() === draft.note.toLowerCase()
  );
  if (matchByTuple) {
    return {
      isDuplicate: true,
      duplicateReason: `Matching amount and note on ${draft.date}`,
    };
  }

  return { isDuplicate: false };
}

export function parseSmsMessage(
  sms: string,
  existingTransactions: Transaction[]
): ParsedTransactionDraft | null {
  const timeStr = parseTimeFromText(sms);
  const text = stripSmsBoilerplate(sms);
  if (!text) return null;

  const isKcb = /\bKCB\b/i.test(text);
  const codeMatch =
    text.match(/\b([A-Z0-9]{8,12})\s+Confirmed/i) ||
    text.match(/\bRef[:\s]+([A-Z0-9]{6,14})/i);
  const mpesaCode = codeMatch ? codeMatch[1].toUpperCase() : undefined;

  const amountMatch = text.match(/(?:Ksh|KSh|KES)\.?\s*([\d,]+(?:\.\d{1,2})?)/i);
  if (!amountMatch) return null;
  const amount = parseKenyanAmount(amountMatch[1]);
  if (amount <= 0) return null;

  const feeMatch = text.match(/Transaction cost,?\s*(?:Ksh|KSh|KES)\.?\s*([\d,]+(?:\.\d{1,2})?)/i);
  const feeAmount = feeMatch ? parseKenyanAmount(feeMatch[1]) : 0;

  const balMatch = text.match(
    /(?:New M-?PESA balance|Balance|Available bal(?:ance)?)\s*(?:is|:)?\s*(?:Ksh|KSh|KES)\.?\s*([\d,]+(?:\.\d{1,2})?)/i
  );
  const balanceAfter = balMatch ? parseKenyanAmount(balMatch[1]) : undefined;

  let type: TransactionType = 'expense';
  let paymentMethod: PaymentMethod = 'Send Money';
  let counterparty = 'Counterparty';

  if (/you have received|credited/i.test(text)) {
    type = 'income';
    const fromMatch = text.match(/from\s+(.+?)(?:\s+on\s+|\.|New\s+M-?PESA|$)/i);
    if (fromMatch) counterparty = fromMatch[1].trim();
  } else if (/partially pay your outstanding Fuliza|fully pay your outstanding Fuliza/i.test(text)) {
    type = 'transfer';
    paymentMethod = 'Paybill';
    counterparty = 'Fuliza M-PESA Repayment';
  } else if (/paid to/i.test(text)) {
    type = 'expense';
    if (/for account|paybill/i.test(text)) {
      paymentMethod = 'Paybill';
    } else if (/pochi/i.test(text)) {
      paymentMethod = 'Pochi la Biashara';
    } else {
      paymentMethod = 'Buy Goods (Till)';
    }
    const toMatch = text.match(/paid to\s+(.+?)(?:\s+on\s+|\.|New\s+M-?PESA|$)/i);
    if (toMatch) counterparty = toMatch[1].trim();
  } else if (/sent to/i.test(text)) {
    type = 'expense';
    paymentMethod = /for account|paybill/i.test(text) ? 'Paybill' : 'Send Money';
    const toMatch = text.match(/sent to\s+(.+?)(?:\s+on\s+|\.|New\s+M-?PESA|$)/i);
    if (toMatch) counterparty = toMatch[1].trim();
  } else if (/transferred to|moved to/i.test(text)) {
    type = 'transfer';
    paymentMethod = 'Paybill';
    const toMatch = text.match(/(?:transferred|moved) to\s+(.+?)(?:\s+on\s+|\.|$)/i);
    if (toMatch) counterparty = toMatch[1].trim();
  } else if (/withdraw/i.test(text)) {
    type = 'transfer';
    paymentMethod = 'Cash';
    const fromAgent = text.match(/from\s+(.+?)(?:\s+New\s+M-?PESA|\.|$)/i);
    if (fromAgent) counterparty = fromAgent[1].trim();
  } else if (/bought\s+(?:Ksh|KES)?[\d,.]+\s+of\s+airtime/i.test(text) || /airtime/i.test(text)) {
    type = 'expense';
    paymentMethod = 'Paybill';
    counterparty = 'Safaricom Airtime';
  } else if (/debited/i.test(text)) {
    type = 'expense';
    paymentMethod = 'Paybill';
    counterparty = 'KCB Debit';
  }

  counterparty = counterparty.replace(/\s+/g, ' ').replace(/[.,;:\s]+$/, '').trim() || 'Counterparty';
  const date = parseDateFromText(sms);
  const note = counterparty;
  const dup = checkDuplicate({ mpesaCode, date, amount, note }, existingTransactions);
  const source: ParsedTransactionDraft['source'] = isKcb ? 'kcb_sms' : 'mpesa_sms';
  const likelyFuliza =
    type === 'expense' &&
    source === 'mpesa_sms' &&
    (balanceAfter === 0 || /fuliza\s+m-?pesa\s+amount/i.test(text));

  return {
    id: `sms-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date,
    timeStr,
    amount,
    type,
    paymentMethod,
    mpesaCode,
    feeAmount: feeAmount > 0 ? feeAmount : undefined,
    balanceAfter,
    counterparty,
    note,
    source,
    likelyFuliza,
    rawSnippet: text.slice(0, 140),
    ...dup,
  };
}

export function splitSmsMessages(raw: string): string[] {
  const normalized = raw.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  // Insert explicit delimiter before WhatsApp headers or M-Pesa confirmation codes
  const marked = normalized
    .replace(
      /(?:^|\n)(?=\[\d{1,2}:\d{2}(?::\d{2})?,\s*\d{1,2}\/\d{1,2}\/\d{2,4}\]\s*[^:\n]{1,40}:)/g,
      '\n<<<MERIDIAN_SMS_SPLIT>>>'
    )
    .replace(
      /(?:^|\n)(?=\d{1,2}\/\d{1,2}\/\d{2,4},\s*\d{1,2}:\d{2}(?:\s*[APap][Mm])?\s*-\s*[^:\n]{1,40}:)/g,
      '\n<<<MERIDIAN_SMS_SPLIT>>>'
    )
    .replace(
      /(?:^|\n|\s)(?=[A-Z0-9]{8,12}\s+Confirmed\b)/g,
      '\n<<<MERIDIAN_SMS_SPLIT>>>'
    )
    .replace(/(?:^|\n)(?=Dear\s+Customer,?\s)/gi, '\n<<<MERIDIAN_SMS_SPLIT>>>');

  const primaryChunks = marked
    .split('<<<MERIDIAN_SMS_SPLIT>>>')
    .flatMap((chunk) => chunk.split(/\n\s*\n+/))
    .map((c) => c.trim())
    .filter((c) => c.length > 10 && /(?:ksh|kes|confirmed|debited|credited)/i.test(c));

  if (primaryChunks.length > 0) return primaryChunks;

  // Fallback: single block if it looks like an SMS
  return [normalized];
}

export function suggestCategoryForDraft(
  draft: Pick<ParsedTransactionDraft, 'type' | 'counterparty' | 'note'>,
  categories: Category[],
  existingTransactions: Transaction[]
): string {
  const targetCatType = draft.type === 'income' ? 'income' : 'expense';
  const validCats = categories.filter((c) => c.type === targetCatType);
  if (validCats.length === 0) return 'cat-other';

  const haystack = `${draft.counterparty} ${draft.note}`.toLowerCase();

  // 1. Check user's own previous transactions for a matching counterparty/merchant name
  const cleanedWords = haystack
    .replace(/for account\s+\S+/gi, '')
    .replace(/\b0[17]\d{8}\b/g, '')
    .replace(/\b\d{4,}\b/g, '')
    .trim();

  if (cleanedWords.length >= 4) {
    const historyMatch = existingTransactions.find((tx) => {
      if (tx.isFeeEntry || tx.type !== draft.type) return false;
      const txNote = tx.note.toLowerCase();
      return (
        txNote.includes(cleanedWords) ||
        cleanedWords.includes(txNote.split('(')[0].trim())
      );
    });
    if (historyMatch && validCats.some((c) => c.id === historyMatch.categoryId)) {
      return historyMatch.categoryId;
    }
  }

  // 2. Kenyan merchant/keyword heuristics
  const pickIfExists = (id: string) => validCats.find((c) => c.id === id)?.id;

  if (targetCatType === 'income') {
    if (/salary|payroll|net pay/i.test(haystack)) {
      return pickIfExists('cat-salary') || validCats[0].id;
    }
    return pickIfExists('cat-side') || validCats[0].id;
  }

  if (/\b(fare|matatu|uber|bolt|little|super metro|lipakitu|fuel|total|rubis|shell|stage|boda|bus|sgr)\b/i.test(haystack)) {
    return pickIfExists('cat-transport') || validCats[0].id;
  }
  if (/\b(airtime|bundles|safaricom|airtel|telkom|data|faiba)\b/i.test(haystack)) {
    return pickIfExists('cat-airtime') || validCats[0].id;
  }
  if (/\b(kplc|kenya power|zuku|nairobi water|stima|token|electricity|water)\b/i.test(haystack)) {
    return pickIfExists('cat-utilities') || validCats[0].id;
  }
  if (/\b(spotify|netflix|showmax|youtube|icloud|apple|google|dstv)\b/i.test(haystack)) {
    return pickIfExists('cat-subscriptions') || validCats[0].id;
  }
  if (/\b(naivas|carrefour|quickmart|cleanshelf|chandarana|kfc|java|nuts|banana|lunch|dinner|supper|breakfast|groceries|shop|supermarket|cafe|restaurant|hotel|bakery)\b/i.test(haystack)) {
    return pickIfExists('cat-food') || validCats[0].id;
  }
  if (/\b(pharmacy|chemist|hospital|clinic|aga khan|goodlife|doctor|medical)\b/i.test(haystack)) {
    return pickIfExists('cat-health') || validCats[0].id;
  }
  if (/\b(tithe|offering|church|charity|harambee|donation)\b/i.test(haystack)) {
    return pickIfExists('cat-charity') || validCats[0].id;
  }

  return pickIfExists('cat-other') || validCats[0].id;
}

export function parseSmsBatch(
  raw: string,
  existingTransactions: Transaction[],
  categories: Category[]
): ParsedTransactionDraft[] {
  const chunks = splitSmsMessages(raw);
  const results: ParsedTransactionDraft[] = [];
  const seenInBatch: Transaction[] = [];

  chunks.forEach((chunk, index) => {
    const parsed = parseSmsMessage(chunk, existingTransactions);
    if (!parsed) return;

    // Also check intra-batch duplicates if not already flagged from stored history
    let { isDuplicate, duplicateReason } = parsed;
    if (!isDuplicate) {
      const batchDup = checkDuplicate(
        {
          mpesaCode: parsed.mpesaCode,
          date: parsed.date,
          amount: parsed.amount,
          note: parsed.note,
        },
        seenInBatch
      );
      if (batchDup.isDuplicate) {
        isDuplicate = true;
        duplicateReason = 'Duplicate inside this pasted batch';
      }
    }

    const suggestedCategoryId = suggestCategoryForDraft(
      parsed,
      categories,
      existingTransactions
    );

    const draft: ParsedTransactionDraft = {
      ...parsed,
      id: `sms-${index}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      isDuplicate,
      duplicateReason,
      suggestedCategoryId,
    };

    results.push(draft);

    seenInBatch.push({
      id: draft.id,
      date: draft.date,
      amount: draft.amount,
      type: draft.type,
      accountId: '',
      categoryId: suggestedCategoryId,
      paymentMethod: draft.paymentMethod,
      mpesaCode: draft.mpesaCode,
      note: draft.note,
    });
  });

  return results;
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseStatementCsv(
  csvText: string,
  source: 'mpesa_statement' | 'kcb_statement',
  existingTransactions: Transaction[]
): ParsedTransactionDraft[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const headerIdx = lines.findIndex(
    (l) => /receipt|date|details|description|paid in|withdrawn|debit|credit/i.test(l)
  );
  if (headerIdx === -1) return [];

  const headers = splitCsvLine(lines[headerIdx]).map((h) => h.toLowerCase());
  const results: ParsedTransactionDraft[] = [];

  for (let i = headerIdx + 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    if (cols.length < 3) continue;

    const getCol = (patterns: RegExp[]) => {
      const idx = headers.findIndex((h) => patterns.some((p) => p.test(h)));
      return idx >= 0 ? cols[idx] || '' : '';
    };

    const rawCode = getCol([/receipt/, /ref/, /code/]);
    const rawDate = getCol([/completion/, /date/, /time/]);
    const rawDetails = getCol([/details/, /description/, /narration/, /particulars/]) || cols[2] || 'Imported transaction';
    const rawIn = getCol([/paid in/, /credit/, /deposit/]);
    const rawOut = getCol([/withdrawn/, /debit/, /paid out/]);
    const rawAmount = getCol([/amount/]);

    let amount = 0;
    let type: TransactionType = 'expense';

    const inVal = parseKenyanAmount(rawIn);
    const outVal = parseKenyanAmount(rawOut);
    if (inVal > 0) {
      amount = inVal;
      type = 'income';
    } else if (outVal > 0) {
      amount = outVal;
      type = 'expense';
    } else if (rawAmount) {
      const parsed = parseKenyanAmount(rawAmount.replace(/[()]/g, ''));
      amount = Math.abs(parsed);
      type = rawAmount.includes('-') || rawAmount.includes('(') ? 'expense' : 'income';
    }

    if (amount <= 0) continue;

    const date = parseDateFromText(rawDate);
    const mpesaCode = /^[A-Z0-9]{6,14}$/i.test(rawCode)
      ? rawCode.toUpperCase()
      : undefined;

    let paymentMethod: PaymentMethod = source === 'kcb_statement' ? 'Paybill' : 'Send Money';
    if (/till|buy goods/i.test(rawDetails)) paymentMethod = 'Buy Goods (Till)';
    else if (/paybill/i.test(rawDetails)) paymentMethod = 'Paybill';
    else if (/pochi/i.test(rawDetails)) paymentMethod = 'Pochi la Biashara';
    else if (/cash|withdraw/i.test(rawDetails)) paymentMethod = 'Cash';

    const dup = checkDuplicate(
      { mpesaCode, date, amount, note: rawDetails },
      existingTransactions
    );

    results.push({
      id: `imp-${i}-${Date.now()}`,
      date,
      amount,
      type,
      paymentMethod,
      mpesaCode,
      counterparty: rawDetails.slice(0, 80),
      note: rawDetails.slice(0, 160),
      source,
      ...dup,
    });
  }

  return results;
}

export async function extractTextFromPdfFile(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString();

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
  let fullText = '';

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter(Boolean);
    fullText += strings.join(' ') + '\n';
  }
  return fullText;
}

export function parseStatementTextLines(
  rawText: string,
  source: 'mpesa_statement' | 'kcb_statement',
  existingTransactions: Transaction[]
): ParsedTransactionDraft[] {
  // Match lines/segments containing a receipt code + date + amount
  const regex =
    /([A-Z0-9]{8,12})\s+(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})\s+(.+?)\s+(?:Completed\s+)?(?:Ksh|KES)?\s*([\d,]+\.\d{2})/gi;
  const results: ParsedTransactionDraft[] = [];
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = regex.exec(rawText)) !== null) {
    const mpesaCode = match[1].toUpperCase();
    const date = parseDateFromText(match[2]);
    const details = match[3].trim();
    const amount = parseKenyanAmount(match[4]);
    if (amount <= 0) continue;

    const type: TransactionType = /received|credited|deposit/i.test(details)
      ? 'income'
      : 'expense';
    const paymentMethod: PaymentMethod = /till/i.test(details)
      ? 'Buy Goods (Till)'
      : /paybill/i.test(details)
      ? 'Paybill'
      : /pochi/i.test(details)
      ? 'Pochi la Biashara'
      : 'Send Money';

    const dup = checkDuplicate(
      { mpesaCode, date, amount, note: details },
      existingTransactions
    );

    results.push({
      id: `pdf-${idx++}-${Date.now()}`,
      date,
      amount,
      type,
      paymentMethod,
      mpesaCode,
      counterparty: details.slice(0, 80),
      note: details.slice(0, 160),
      source,
      ...dup,
    });
  }

  return results;
}
