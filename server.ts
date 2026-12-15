import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

interface AdvisorAccountSummary {
  name: string;
  type: string;
  balance: number;
  balanceSet: boolean;
}

interface AdvisorDebtSummary {
  name: string;
  debtType: string;
  balance: number;
  creditLimit?: number;
  interestRate?: number;
  monthlyRepayment?: number;
  dueDate?: string;
  note?: string;
}

interface AdvisorGoalSummary {
  name: string;
  targetAmount: number;
  savedAmount: number;
  isEmergencyFund?: boolean;
  deadline?: string;
}

interface AdvisorHoldingSummary {
  name: string;
  assetClass: string;
  currentValue: number;
  currentRate?: number;
}

interface AdvisorSnapshot {
  totalAssets: number;
  totalDebts: number;
  netWorth: number;
  monthlyNetSalary: number;
  pendingSalaryCount: number;
  cycleIncome: number;
  cycleExpenses: number;
  accounts: AdvisorAccountSummary[];
  debts: AdvisorDebtSummary[];
  goals: AdvisorGoalSummary[];
  holdings: AdvisorHoldingSummary[];
  cycleStart: string;
  cycleEnd: string;
}

interface AllocateRequestBody {
  amount: number;
  sourceType: string;
  priority: string;
  customGoal?: string;
  snapshot: AdvisorSnapshot;
}

interface AskRequestBody {
  question: string;
  snapshot: AdvisorSnapshot;
  history?: { role: 'user' | 'advisor'; text: string }[];
  lastPlanSummary?: string;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const statusMatch = rawMessage.match(/\b(400|401|403|404|429|500|503)\b/);
  const status = statusMatch ? Number(statusMatch[1]) : 500;

  if (
    rawMessage.includes('API_KEY_INVALID') ||
    rawMessage.includes('PERMISSION_DENIED') ||
    status === 403
  ) {
    return {
      status: 403,
      message:
        'Gemini API key was rejected or lacks permission. Please verify your key in Settings > Secrets.',
    };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || status === 429) {
    return {
      status: 429,
      message:
        'Gemini API quota limit reached. Please wait a moment or check your billing/quota in Settings > Secrets.',
    };
  }
  if (rawMessage.includes('NOT_FOUND') || status === 404) {
    return {
      status: 404,
      message: 'Requested Gemini model was not found. Please try again.',
    };
  }
  if (rawMessage.includes('not configured')) {
    return { status: 500, message: rawMessage };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage || 'Unable to generate financial advice right now.',
  };
}

async function generateWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isNonRetryable =
        /API_KEY_INVALID|PERMISSION_DENIED|RESOURCE_EXHAUSTED|NOT_FOUND|\b(400|401|403|404|429)\b/.test(
          msg
        );
      if (isNonRetryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt)));
    }
  }
  throw lastErr;
}

function summarizeSnapshotForPrompt(snapshot: AdvisorSnapshot): string {
  const fmt = (n: number) =>
    `KSh ${n.toLocaleString('en-KE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const accLines = (snapshot.accounts || [])
    .map(
      (a) =>
        `- ${a.name} (${a.type}): ${a.balanceSet ? fmt(a.balance) : 'Balance not set'}`
    )
    .join('\n');

  const debtLines = (snapshot.debts || [])
    .map((d) => {
      const extras = [
        d.creditLimit ? `limit ${fmt(d.creditLimit)}` : '',
        d.interestRate !== undefined ? `rate ${d.interestRate}%` : '',
        d.monthlyRepayment ? `monthly ${fmt(d.monthlyRepayment)}` : '',
        d.dueDate ? `due ${d.dueDate}` : '',
        d.note || '',
      ]
        .filter(Boolean)
        .join(', ');
      return `- ${d.name} (${d.debtType}): ${fmt(d.balance)}${extras ? ` [${extras}]` : ''}`;
    })
    .join('\n');

  const goalLines = (snapshot.goals || [])
    .map(
      (g) =>
        `- ${g.name}${g.isEmergencyFund ? ' [6-mo Emergency Fund]' : ''}: saved ${fmt(
          g.savedAmount
        )} / target ${g.targetAmount > 0 ? fmt(g.targetAmount) : 'Pending spend history'}${
          g.deadline ? ` (due ${g.deadline})` : ''
        }`
    )
    .join('\n');

  const holdingLines = (snapshot.holdings || []).length
    ? snapshot.holdings
        .map(
          (h) =>
            `- ${h.name} (${h.assetClass}): ${fmt(h.currentValue)}${
              h.currentRate !== undefined ? ` @ user-recorded ${h.currentRate}%` : ''
            }`
        )
        .join('\n')
    : '- No recorded investment holdings yet';

  return `USER FINANCIAL SNAPSHOT (Kenya, KES):
- Net worth: ${fmt(snapshot.netWorth)} (Assets: ${fmt(snapshot.totalAssets)}, Debts: ${fmt(
    snapshot.totalDebts
  )})
- Monthly net salary: ${fmt(snapshot.monthlyNetSalary)} (Pending unpaid salaries: ${
    snapshot.pendingSalaryCount
  })
- Current pay cycle (${snapshot.cycleStart} to ${snapshot.cycleEnd}): Logged income ${fmt(
    snapshot.cycleIncome
  )}, Logged expenses ${fmt(snapshot.cycleExpenses)}

ACCOUNTS:
${accLines || '- None'}

DEBTS:
${debtLines || '- None'}

GOALS:
${goalLines || '- None'}

INVESTMENT HOLDINGS:
${holdingLines}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/advisor/allocate', async (req: Request, res: Response) => {
    try {
      const body = req.body as Partial<AllocateRequestBody>;
      const amount = Number(body.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        res.status(400).json({ error: 'Please enter an amount greater than KSh 0.' });
        return;
      }
      if (!body.snapshot || typeof body.snapshot !== 'object') {
        res.status(400).json({ error: 'Missing financial snapshot.' });
        return;
      }

      const sourceType = (body.sourceType || 'Side income').slice(0, 60);
      const priority = (body.priority || 'Balanced freedom plan').slice(0, 80);
      const customGoal = (body.customGoal || '').trim().slice(0, 400);

      const ai = getGeminiClient();
      const snapshotText = summarizeSnapshotForPrompt(body.snapshot);

      const systemInstruction = `You are Friday, Meridian's calm, perceptive female financial advisor for Patrick in Kenya (currency KES / KSh).
Your goal is to help Patrick reach financial freedom faster—clearing high-cost short-term debt, protecting cash flow, building a resilient emergency cushion, and compounding long-term investments.

IMPORTANT KENYAN PERSONAL FINANCE RULES TO APPLY:
1. Fuliza rule: If Patrick has an active Fuliza balance (> 0), any money sent directly to his M-Pesa wallet is automatically swept by Safaricom to repay Fuliza first. Also remind him that Fuliza is debt—not earned income—if relevant. Warn him clearly if Fuliza > 0 so he either plans that auto-deduction or routes other allocations via his KCB bank account / direct Paybill.
2. Debt math & urgency: Short-term mobile credit (Fuliza daily fees, M-Shwari due before year-end) costs much more than a Money Market Fund yields after tax. Compare toxic short-term debt, family obligations (e.g., personal loans), and long-term HELB realistically.
3. Investments & never inventing rates: Never invent or guess specific current MMF/T-bill/SACCO interest rates or tax percentages that were not provided in the user's snapshot. Only cite rates if present in the snapshot.
4. Exact split math: Every allocation item in the "allocations" array must have "amountKes" rounded to 2 decimals such that ALL "amountKes" values sum to EXACTLY ${amount.toFixed(
        2
      )}, and all "percentage" integers sum to 100.
5. Target names: Use exact names from Patrick's accounts, debts, or goals (e.g., "M-Shwari loan", "Fuliza", "Sister (personal loan)", "HELB loan", "CIC Money Market Fund", "KCB bank account", "Emergency Fund"). Speak warmly in plain language, free of generic filler.`;

      const prompt = `${snapshotText}

EXTRA INFLOW TO ALLOCATE:
- Amount: KSh ${amount.toFixed(2)}
- Source: ${sourceType}
- Strategy priority: ${priority}
${customGoal ? `- User note / question: ${customGoal}` : ''}

Provide an actionable KSh allocation plan toward financial freedom.`;

      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                headline: {
                  type: Type.STRING,
                  description: 'One sharp sentence summarizing the recommended move.',
                },
                freedomSummary: {
                  type: Type.STRING,
                  description:
                    '2 concise sentences explaining how this accelerates financial freedom given current debts, cash, and goals.',
                },
                fulizaWarning: {
                  type: Type.STRING,
                  description:
                    'Warning about M-Pesa Fuliza auto-sweep or routing via KCB if Fuliza balance > 0; otherwise empty string.',
                },
                allocations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      targetName: {
                        type: Type.STRING,
                        description:
                          'Exact debt, account, or goal name from snapshot.',
                      },
                      actionType: {
                        type: Type.STRING,
                        description:
                          'One of: debt_repayment, transfer_investment, emergency_buffer, budget_buffer, holding_topup',
                      },
                      percentage: { type: Type.INTEGER },
                      amountKes: { type: Type.NUMBER },
                      urgency: {
                        type: Type.STRING,
                        description: 'One of: high, medium, low',
                      },
                      reason: { type: Type.STRING },
                    },
                    required: [
                      'title',
                      'targetName',
                      'actionType',
                      'percentage',
                      'amountKes',
                      'urgency',
                      'reason',
                    ],
                  },
                },
                tradeoffs: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '2-3 practical trade-offs or risks to keep in mind.',
                },
                nextSteps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '2-3 concrete steps Patrick can take right now.',
                },
              },
              required: [
                'headline',
                'freedomSummary',
                'fulizaWarning',
                'allocations',
                'tradeoffs',
                'nextSteps',
              ],
            },
          },
        })
      );

      const text = (response.text ?? '').trim();
      if (!text) {
        throw new Error('Empty response received from Gemini.');
      }

      const parsed = JSON.parse(text) as {
        headline: string;
        freedomSummary: string;
        fulizaWarning: string;
        allocations: {
          title: string;
          targetName: string;
          actionType: string;
          percentage: number;
          amountKes: number;
          urgency: string;
          reason: string;
        }[];
        tradeoffs: string[];
        nextSteps: string[];
      };

      // Ensure exact KSh sum consistency after rounding
      if (Array.isArray(parsed.allocations) && parsed.allocations.length > 0) {
        const rounded = parsed.allocations.map((a) => ({
          ...a,
          amountKes: Math.round(Number(a.amountKes) * 100) / 100,
          percentage: Math.round(Number(a.percentage)),
        }));
        const sumKes = rounded.reduce((s, a) => s + a.amountKes, 0);
        const diff = Math.round((amount - sumKes) * 100) / 100;
        if (Math.abs(diff) > 0 && Math.abs(diff) <= amount) {
          rounded[0].amountKes = Math.round((rounded[0].amountKes + diff) * 100) / 100;
        }
        const sumPct = rounded.reduce((s, a) => s + a.percentage, 0);
        if (sumPct !== 100) {
          rounded[0].percentage += 100 - sumPct;
        }
        parsed.allocations = rounded;
      }

      res.json(parsed);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/advisor/ask', async (req: Request, res: Response) => {
    try {
      const body = req.body as Partial<AskRequestBody>;
      const question = (body.question || '').trim().slice(0, 600);
      if (!question) {
        res.status(400).json({ error: 'Please enter a question.' });
        return;
      }
      if (!body.snapshot || typeof body.snapshot !== 'object') {
        res.status(400).json({ error: 'Missing financial snapshot.' });
        return;
      }

      const ai = getGeminiClient();
      const snapshotText = summarizeSnapshotForPrompt(body.snapshot);
      const recentHistory = (body.history || [])
        .slice(-6)
        .map((h) => `${h.role === 'user' ? 'Patrick' : 'Friday'}: ${h.text}`)
        .join('\n');

      const systemInstruction = `You are Friday, Meridian's warm, insightful female personal finance and lifestyle assistant for Patrick in Kenya (KES / KSh).
Give grounded, practical, concise guidance in plain English focused on accelerating debt freedom, protecting liquidity (e.g. explaining Fuliza as short-term debt rather than earned income and avoiding unnecessary daily fees), building an emergency cushion, and investing steadily.
Never invent specific current MMF, T-bill, SACCO, or bank interest rates that aren't in the snapshot. Use exact KSh figures from Patrick's data where helpful.`;

      const prompt = `${snapshotText}

${body.lastPlanSummary ? `LATEST ALLOCATION PLAN CONTEXT:\n${body.lastPlanSummary}\n` : ''}
${recentHistory ? `RECENT CONVERSATION:\n${recentHistory}\n` : ''}
PATRICK'S QUESTION:
${question}`;

      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                answer: {
                  type: Type.STRING,
                  description: 'Direct, clear answer in 2-4 concise sentences.',
                },
                keyTakeaways: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '2-3 crisp bullet takeaways referencing Patrick’s real balances/debts.',
                },
              },
              required: ['answer', 'keyTakeaways'],
            },
          },
        })
      );

      const text = (response.text ?? '').trim();
      if (!text) {
        throw new Error('Empty response received from Gemini.');
      }
      res.json(JSON.parse(text));
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  const distDir = path.resolve(import.meta.dirname, 'dist');
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (process.env.npm_lifecycle_event === 'start' && fs.existsSync(distDir));

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    process.env.DISABLE_HMR = 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Meridian server running on http://0.0.0.0:${port}`);
  });
}

startServer();
