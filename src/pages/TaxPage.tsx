import React, { useState } from 'react';
import { CalendarClock, FileCheck2, HeartPulse, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { InsurancePolicy } from '../types/finance';
import { getDaysUntilJune30, maskCurrency } from '../utils/calculations';
import { maskSensitiveRef } from '../utils/security';

export function TaxPage() {
  const {
    state,
    updateSettings,
    addInsurance,
    updateInsurance,
    deleteInsurance,
  } = useFinance();

  const isMasked = state.settings.privacyMasked;
  const daysUntilJune30 = getDaysUntilJune30();

  const [kraInput, setKraInput] = useState(state.settings.kraPinMasked || '');
  const [kraSavedMsg, setKraSavedMsg] = useState('');

  const [showAddIns, setShowAddIns] = useState(false);
  const [insName, setInsName] = useState('');
  const [insType, setInsType] = useState('Private Medical Cover');
  const [insMemberRef, setInsMemberRef] = useState('');
  const [insMonthly, setInsMonthly] = useState('');

  const monthlyPaycheck = state.paychecks[state.paychecks.length - 1];
  const monthlyPaye = monthlyPaycheck?.paye ?? 3153.0;
  const annualProjectedPaye = monthlyPaye * 12;
  const receivedPayeTotal = state.paychecks
    .filter((p) => p.status === 'received')
    .reduce((s, p) => s + p.paye, 0);

  const handleSaveKraPin = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = kraInput.trim().toUpperCase();
    if (!trimmed) {
      updateSettings({ kraPinMasked: '' });
      setKraSavedMsg('Cleared');
      return;
    }
    const masked =
      trimmed.length >= 6
        ? `${trimmed.slice(0, 2)}•••••${trimmed.slice(-2)}`
        : maskSensitiveRef(trimmed);
    updateSettings({ kraPinMasked: masked });
    setKraInput(masked);
    setKraSavedMsg('Saved masked reference');
    setTimeout(() => setKraSavedMsg(''), 2500);
  };

  const handleAddInsurance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!insName.trim()) return;
    addInsurance({
      name: insName.trim(),
      policyType: insType,
      memberNumberMasked: insMemberRef.trim() ? maskSensitiveRef(insMemberRef) : '',
      status: 'Active',
      monthlyContribution: parseFloat(insMonthly) || 0,
    });
    setInsName('');
    setInsMemberRef('');
    setInsMonthly('');
    setShowAddIns(false);
  };

  return (
    <div className="space-y-6">
      {/* KRA Deadline & PIN */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-[20px] bg-[#5B3DF5] text-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D6F53C]">
              <CalendarClock className="w-4 h-4" />
              <span>KRA iTax Filing Reminder</span>
            </div>
            <span className="text-xs font-bold">30 June deadline</span>
          </div>
          <p className="text-2xl font-extrabold tabular-nums">
            {daysUntilJune30} days remaining
          </p>
          <p className="text-xs text-white/80">
            File your annual individual return on iTax before 30 June to avoid late-filing penalties, even if PAYE is deducted at source.
          </p>
        </div>

        <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-[#5B3DF5]" />
            <h3 className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
              KRA PIN (Masked Storage)
            </h3>
          </div>
          <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
            Stored only in masked form so your full tax ID is never exposed in exports or sync logs.
          </p>
          <form onSubmit={handleSaveKraPin} className="flex items-center gap-2">
            <input
              type="text"
              value={kraInput}
              onChange={(e) => setKraInput(e.target.value)}
              placeholder="e.g. A012345678Z"
              className="flex-1 min-w-0 rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3.5 py-2 text-sm font-mono text-[#14151F] dark:text-[#F4F4F8]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-full bg-[#D6F53C] text-[#14151F] text-xs font-bold cursor-pointer"
            >
              Save
            </button>
          </form>
          {kraSavedMsg && (
            <p className="text-xs font-medium text-[#15803D] dark:text-[#4ADE80]">
              {kraSavedMsg}
            </p>
          )}
        </div>
      </div>

      {/* PAYE & Tax Reliefs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-5 space-y-4">
          <h3 className="text-base font-bold text-[#14151F] dark:text-[#F4F4F8]">
            PAYE Summary
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-[14px] bg-[#F7F7FB] dark:bg-[#14151F]">
              <p className="text-[11px] text-[#6A6C7A] dark:text-[#A0A3B5]">
                Monthly PAYE
              </p>
              <p className="mt-1 text-base font-extrabold tabular-nums text-[#C2410C] dark:text-[#FCA582]">
                {maskCurrency(monthlyPaye, isMasked)}
              </p>
            </div>
            <div className="p-3.5 rounded-[14px] bg-[#F7F7FB] dark:bg-[#14151F]">
              <p className="text-[11px] text-[#6A6C7A] dark:text-[#A0A3B5]">
                Paid (Received)
              </p>
              <p className="mt-1 text-base font-extrabold tabular-nums text-[#14151F] dark:text-[#F4F4F8]">
                {maskCurrency(receivedPayeTotal, isMasked)}
              </p>
            </div>
            <div className="p-3.5 rounded-[14px] bg-[#F7F7FB] dark:bg-[#14151F]">
              <p className="text-[11px] text-[#6A6C7A] dark:text-[#A0A3B5]">
                Annualized (12×)
              </p>
              <p className="mt-1 text-base font-extrabold tabular-nums text-[#5B3DF5] dark:text-[#A594FF]">
                {maskCurrency(annualProjectedPaye, isMasked)}
              </p>
            </div>
          </div>
          <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
            Statutory deductions per payslip: NSSF Tier 1 (KSh 540.00), NSSF Tier 2 (KSh 1,860.00), SHIF (KSh 1,100.00), Housing Levy (KSh 600.00).
          </p>
        </div>

        <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#15803D]" />
            <h3 className="text-base font-bold text-[#14151F] dark:text-[#F4F4F8]">
              Tax Reliefs &amp; Allowable Deductions
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1">
                Insurance relief premiums (KSh/yr)
              </label>
              <input
                type="number"
                step="0.01"
                value={state.settings.taxReliefInsurance}
                onChange={(e) =>
                  updateSettings({
                    taxReliefInsurance: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-sm tabular-nums text-[#14151F] dark:text-[#F4F4F8]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1">
                Pension / Post-retirement medical (KSh/yr)
              </label>
              <input
                type="number"
                step="0.01"
                value={state.settings.taxReliefPension}
                onChange={(e) =>
                  updateSettings({
                    taxReliefPension: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-sm tabular-nums text-[#14151F] dark:text-[#F4F4F8]"
              />
            </div>
          </div>
          <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
            Keep annual certificates for life/health policies and RBA-registered pension contributions ready for June iTax filing.
          </p>
        </div>
      </div>

      {/* Insurance & SHA */}
      <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <HeartPulse className="w-4 h-4 text-[#5B3DF5]" />
              <h3 className="text-base font-bold text-[#14151F] dark:text-[#F4F4F8]">
                Insurance &amp; SHA Cover
              </h3>
            </div>
            <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
              Track your Social Health Authority (SHA / SHIF) status and add private policies as needed.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddIns(!showAddIns)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#D6F53C] text-[#14151F] text-xs font-bold self-start cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add policy
          </button>
        </div>

        {showAddIns && (
          <form
            onSubmit={handleAddInsurance}
            className="p-4 rounded-[16px] bg-[#F7F7FB] dark:bg-[#14151F] grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs"
          >
            <input
              type="text"
              required
              value={insName}
              onChange={(e) => setInsName(e.target.value)}
              placeholder="Insurer / Policy name"
              className="rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-white dark:bg-[#1C1D2B] px-3 py-2 text-[#14151F] dark:text-[#F4F4F8]"
            />
            <select
              value={insType}
              onChange={(e) => setInsType(e.target.value)}
              className="rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-white dark:bg-[#1C1D2B] px-3 py-2 text-[#14151F] dark:text-[#F4F4F8]"
            >
              <option>Private Medical Cover</option>
              <option>Life Assurance</option>
              <option>Personal Accident</option>
              <option>Education Policy</option>
              <option>Motor Insurance</option>
            </select>
            <input
              type="text"
              value={insMemberRef}
              onChange={(e) => setInsMemberRef(e.target.value)}
              placeholder="Member / Policy ref"
              className="rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-white dark:bg-[#1C1D2B] px-3 py-2 text-[#14151F] dark:text-[#F4F4F8]"
            />
            <div className="flex gap-2">
              <input
                type="number"
                step="0.01"
                value={insMonthly}
                onChange={(e) => setInsMonthly(e.target.value)}
                placeholder="KSh / mo"
                className="w-24 rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-white dark:bg-[#1C1D2B] px-2.5 py-2 text-[#14151F] dark:text-[#F4F4F8]"
              />
              <button
                type="submit"
                className="flex-1 px-3 py-2 rounded-full bg-[#5B3DF5] text-white font-semibold cursor-pointer"
              >
                Save
              </button>
            </div>
          </form>
        )}

        <div className="divide-y divide-[#ECECF4] dark:divide-[#27293B]">
          {state.insurance.map((pol) => (
            <div
              key={pol.id}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              <div>
                <p className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
                  {pol.name}{' '}
                  <span className="font-normal text-[#6A6C7A]">
                    · {pol.policyType}
                  </span>
                </p>
                {pol.note && (
                  <p className="text-[#6A6C7A] dark:text-[#A0A3B5] mt-0.5">
                    {pol.note}
                  </p>
                )}
              </div>

              <div className="flex items-center flex-wrap gap-2.5">
                <input
                  type="text"
                  value={pol.memberNumberMasked || ''}
                  onChange={(e) =>
                    updateInsurance({
                      ...pol,
                      memberNumberMasked: e.target.value,
                    })
                  }
                  onBlur={(e) => {
                    if (e.target.value.trim()) {
                      updateInsurance({
                        ...pol,
                        memberNumberMasked: maskSensitiveRef(e.target.value),
                      });
                    }
                  }}
                  placeholder="Member ref (masked)"
                  className="w-36 rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-2.5 py-1.5 font-mono text-[#14151F] dark:text-[#F4F4F8]"
                />
                <select
                  value={pol.status}
                  onChange={(e) =>
                    updateInsurance({
                      ...pol,
                      status: e.target.value as InsurancePolicy['status'],
                    })
                  }
                  className="rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-2.5 py-1.5 font-semibold text-[#14151F] dark:text-[#F4F4F8]"
                >
                  <option value="Active">Active</option>
                  <option value="Pending">Pending</option>
                  <option value="Inactive">Inactive</option>
                </select>
                <span className="font-bold tabular-nums text-[#14151F] dark:text-[#F4F4F8]">
                  {maskCurrency(pol.monthlyContribution, isMasked)}/mo
                </span>
                {pol.id !== 'ins-sha' && (
                  <button
                    type="button"
                    onClick={() => deleteInsurance(pol.id)}
                    aria-label={`Delete ${pol.name}`}
                    className="p-1 text-[#6A6C7A] hover:text-[#C2410C] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
