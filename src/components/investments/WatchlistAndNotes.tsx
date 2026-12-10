import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Check,
  ExternalLink,
  FileText,
  Pin,
  PinOff,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  ASSET_CLASS_META,
  createDefaultQuestions,
  isDateOlderThanDays,
  sanitizeSafeUrl,
} from '../../data/investmentOptions';
import {
  AssetClass,
  ResearchNote,
  WatchlistItem,
  WatchlistStatus,
} from '../../types/finance';
import { formatDisplayDate } from '../../utils/calculations';

const ASSET_CLASSES: AssetClass[] = [
  'Money Market Fund',
  'Treasury Bills & Bonds',
  'SACCO',
  'Unit Trust',
  'NSE Stocks',
  'Pension Scheme',
];

const STATUS_OPTIONS: WatchlistStatus[] = [
  'Researching',
  'Shortlisted',
  'Rejected',
  'Invested',
];

interface WatchlistSectionProps {
  watchlist: WatchlistItem[];
  onAddWatchlist: (item: Omit<WatchlistItem, 'id'>) => WatchlistItem;
  onUpdateWatchlist: (item: WatchlistItem) => void;
  onDeleteWatchlist: (id: string) => void;
  onRecordHoldingFromWatchlist: (item: WatchlistItem) => void;
  onJumpToExplore: () => void;
}

export function WatchlistSection({
  watchlist,
  onAddWatchlist,
  onUpdateWatchlist,
  onDeleteWatchlist,
  onRecordHoldingFromWatchlist,
  onJumpToExplore,
}: WatchlistSectionProps) {
  const [newQuestionMap, setNewQuestionMap] = useState<Record<string, string>>({});
  const [addingAssetClass, setAddingAssetClass] = useState<AssetClass>('Money Market Fund');
  const [showQuickAdd, setShowQuickAdd] = useState(false);

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    onAddWatchlist({
      assetClass: addingAssetClass,
      providerName: '',
      status: 'Researching',
      questions: createDefaultQuestions(),
    });
    setShowQuickAdd(false);
  };

  const getStatusStyle = (status: WatchlistStatus) => {
    switch (status) {
      case 'Shortlisted':
        return 'bg-[#D6F53C] text-[#14151F]';
      case 'Invested':
        return 'bg-[#BFF2C4] text-[#14151F]';
      case 'Rejected':
        return 'bg-[#FFD3B8] text-[#14151F]';
      default:
        return 'bg-[#E3DEFA] text-[#14151F] dark:bg-[#2C2E3E] dark:text-[#F4F4F8]';
    }
  };

  return (
    <section id="inv-watchlist" className="scroll-mt-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#14151F] dark:text-[#F4F4F8]">
            Watchlist
          </h2>
          <p className="text-sm text-[#4A525D] dark:text-[#B4B8C8]">
            Track providers you are researching, record verified rates, and check off key questions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowQuickAdd((v) => !v)}
          className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] rounded-full bg-[#5B3DF5] text-white text-sm font-bold hover:brightness-110 transition-all cursor-pointer self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Add to watchlist
        </button>
      </div>

      {showQuickAdd && (
        <form
          onSubmit={handleQuickCreate}
          className="rounded-[20px] bg-white dark:bg-[#1D1F2B] border border-[#D9E6DC] dark:border-[#2C2E3E] p-5 flex flex-col sm:flex-row sm:items-end gap-3"
        >
          <label className="flex-1 space-y-1.5">
            <span className="block text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
              Investment option type
            </span>
            <select
              value={addingAssetClass}
              onChange={(e) => setAddingAssetClass(e.target.value as AssetClass)}
              className="w-full min-h-[44px] rounded-[12px] border border-[#D9E6DC] dark:border-[#2C2E3E] bg-[#EDF4EE]/60 dark:bg-[#14151F] px-3.5 text-sm text-[#14151F] dark:text-[#F4F4F8]"
            >
              {ASSET_CLASSES.map((ac) => (
                <option key={ac} value={ac}>
                  {ac}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowQuickAdd(false)}
              className="px-4 min-h-[44px] rounded-full text-sm font-semibold text-[#4A525D] dark:text-[#B4B8C8] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 min-h-[44px] rounded-full bg-[#D6F53C] text-[#14151F] text-sm font-bold cursor-pointer"
            >
              Create card
            </button>
          </div>
        </form>
      )}

      {watchlist.length === 0 ? (
        <div className="rounded-[24px] bg-white dark:bg-[#1D1F2B] border border-[#D9E6DC] dark:border-[#2C2E3E] p-6 sm:p-8 text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-[#E3DEFA] text-[#5B3DF5] flex items-center justify-center mx-auto">
            <Bookmark className="w-6 h-6" aria-hidden="true" />
          </div>
          <h3 className="text-lg font-extrabold text-[#14151F] dark:text-[#F4F4F8]">
            Your watchlist is empty
          </h3>
          <p className="text-sm text-[#4A525D] dark:text-[#B4B8C8] max-w-md mx-auto">
            Pick any option from Explore above or add a provider card here to record rates, fees, and answers as you research.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onJumpToExplore}
              className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] rounded-full bg-[#D6F53C] text-[#14151F] text-sm font-bold cursor-pointer"
            >
              Browse options
            </button>
            <button
              type="button"
              onClick={() => setShowQuickAdd(true)}
              className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] rounded-full border border-[#D9E6DC] dark:border-[#2C2E3E] text-sm font-semibold text-[#14151F] dark:text-[#F4F4F8] cursor-pointer"
            >
              Add provider manually
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {watchlist.map((item) => {
            const meta = ASSET_CLASS_META[item.assetClass];
            const stale = isDateOlderThanDays(item.dateChecked, 30);
            const draftQ = newQuestionMap[item.id] || '';

            const handleToggleQuestion = (qId: string) => {
              onUpdateWatchlist({
                ...item,
                questions: item.questions.map((q) =>
                  q.id === qId ? { ...q, checked: !q.checked } : q
                ),
              });
            };

            const handleAddQuestion = (e: React.FormEvent) => {
              e.preventDefault();
              if (!draftQ.trim()) return;
              onUpdateWatchlist({
                ...item,
                questions: [
                  ...item.questions,
                  { id: `q-${Date.now()}`, text: draftQ.trim().slice(0, 200), checked: false },
                ],
              });
              setNewQuestionMap((prev) => ({ ...prev, [item.id]: '' }));
            };

            return (
              <div
                key={item.id}
                className="rounded-[24px] bg-white dark:bg-[#1D1F2B] border border-[#D9E6DC] dark:border-[#2C2E3E] p-5 sm:p-6 space-y-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md motion-reduce:hover:translate-y-0"
              >
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 text-[#14151F]"
                      style={{ backgroundColor: meta.topBgColor }}
                    >
                      <Bookmark className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                        {item.assetClass}
                      </p>
                      <p className="text-base font-extrabold text-[#14151F] dark:text-[#F4F4F8] truncate">
                        {item.providerName.trim() || 'Unnamed provider'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Status for ${item.providerName || item.assetClass}`}
                      value={item.status}
                      onChange={(e) =>
                        onUpdateWatchlist({
                          ...item,
                          status: e.target.value as WatchlistStatus,
                        })
                      }
                      className={`min-h-[44px] rounded-full px-3.5 text-[13px] font-bold cursor-pointer border-0 ${getStatusStyle(
                        item.status
                      )}`}
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st} className="bg-white text-[#14151F]">
                          {st}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => onDeleteWatchlist(item.id)}
                      aria-label={`Remove ${item.providerName || item.assetClass} from watchlist`}
                      className="w-11 h-11 rounded-full flex items-center justify-center text-[#4A525D] dark:text-[#B4B8C8] hover:text-[#C2410C] hover:bg-[#EDF4EE] dark:hover:bg-[#14151F] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Last Checked & Stale Warning */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                  <span className="font-medium text-[#4A525D] dark:text-[#B4B8C8]">
                    Last checked:{' '}
                    <strong className="text-[#14151F] dark:text-[#F4F4F8]">
                      {item.dateChecked ? formatDisplayDate(item.dateChecked) : 'Not checked yet'}
                    </strong>
                  </span>
                  {stale && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 px-3 py-1 text-[13px] font-semibold">
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      Rate may be outdated
                    </span>
                  )}
                </div>

                {/* Editable Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <label className="space-y-1">
                    <span className="block text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                      Provider name
                    </span>
                    <input
                      type="text"
                      value={item.providerName}
                      onChange={(e) =>
                        onUpdateWatchlist({ ...item, providerName: e.target.value })
                      }
                      placeholder="e.g. CIC, Sanlam, Stima SACCO"
                      className="w-full min-h-[44px] rounded-[12px] border border-[#D9E6DC] dark:border-[#2C2E3E] bg-[#EDF4EE]/50 dark:bg-[#14151F] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="block text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                      Rate or yield (% p.a.)
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      value={item.rate ?? ''}
                      onChange={(e) => {
                        const parsed = parseFloat(e.target.value);
                        onUpdateWatchlist({
                          ...item,
                          rate: e.target.value === '' || Number.isNaN(parsed) ? undefined : parsed,
                        });
                      }}
                      placeholder="Enter verified rate"
                      className="w-full min-h-[44px] rounded-[12px] border border-[#D9E6DC] dark:border-[#2C2E3E] bg-[#EDF4EE]/50 dark:bg-[#14151F] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8] tabular-nums"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="block text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                      Date checked
                    </span>
                    <input
                      type="date"
                      value={item.dateChecked || ''}
                      onChange={(e) =>
                        onUpdateWatchlist({
                          ...item,
                          dateChecked: e.target.value || undefined,
                        })
                      }
                      className="w-full min-h-[44px] rounded-[12px] border border-[#D9E6DC] dark:border-[#2C2E3E] bg-[#EDF4EE]/50 dark:bg-[#14151F] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="block text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                      Source
                    </span>
                    <input
                      type="text"
                      value={item.source || ''}
                      onChange={(e) =>
                        onUpdateWatchlist({
                          ...item,
                          source: e.target.value || undefined,
                        })
                      }
                      placeholder="e.g. Official fact sheet"
                      className="w-full min-h-[44px] rounded-[12px] border border-[#D9E6DC] dark:border-[#2C2E3E] bg-[#EDF4EE]/50 dark:bg-[#14151F] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="block text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                      Minimum deposit
                    </span>
                    <input
                      type="text"
                      value={item.minimumDeposit || ''}
                      onChange={(e) =>
                        onUpdateWatchlist({
                          ...item,
                          minimumDeposit: e.target.value || undefined,
                        })
                      }
                      placeholder="Confirmed minimum"
                      className="w-full min-h-[44px] rounded-[12px] border border-[#D9E6DC] dark:border-[#2C2E3E] bg-[#EDF4EE]/50 dark:bg-[#14151F] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="block text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                      Fees
                    </span>
                    <input
                      type="text"
                      value={item.fees || ''}
                      onChange={(e) =>
                        onUpdateWatchlist({
                          ...item,
                          fees: e.target.value || undefined,
                        })
                      }
                      placeholder="Management / exit fees"
                      className="w-full min-h-[44px] rounded-[12px] border border-[#D9E6DC] dark:border-[#2C2E3E] bg-[#EDF4EE]/50 dark:bg-[#14151F] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                    />
                  </label>
                </div>

                {/* Questions Checklist */}
                <div className="pt-3 border-t border-[#D9E6DC] dark:border-[#2C2E3E] space-y-2.5">
                  <p className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
                    Questions to ask the provider
                  </p>
                  <div className="space-y-2">
                    {item.questions.map((q) => (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => handleToggleQuestion(q.id)}
                        className="w-full min-h-[44px] px-3 py-2 rounded-[12px] bg-[#EDF4EE]/60 dark:bg-[#14151F] flex items-center gap-3 text-left cursor-pointer hover:bg-[#EDF4EE] dark:hover:bg-[#252838] transition-colors"
                      >
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                            q.checked
                              ? 'bg-[#5B3DF5] border-[#5B3DF5] text-white'
                              : 'border-[#4A525D]/40 dark:border-[#B4B8C8]/40 bg-white dark:bg-[#1D1F2B]'
                          }`}
                        >
                          {q.checked && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                        </span>
                        <span
                          className={`text-sm ${
                            q.checked
                              ? 'line-through text-[#4A525D] dark:text-[#B4B8C8]'
                              : 'text-[#14151F] dark:text-[#F4F4F8]'
                          }`}
                        >
                          {q.text}
                        </span>
                      </button>
                    ))}
                  </div>

                  <form onSubmit={handleAddQuestion} className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={draftQ}
                      onChange={(e) =>
                        setNewQuestionMap((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="Add your own question..."
                      className="flex-1 min-h-[44px] rounded-full border border-[#D9E6DC] dark:border-[#2C2E3E] bg-[#EDF4EE]/40 dark:bg-[#14151F] px-4 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                    />
                    <button
                      type="submit"
                      className="px-4 min-h-[44px] rounded-full border border-[#D9E6DC] dark:border-[#2C2E3E] text-sm font-semibold text-[#14151F] dark:text-[#F4F4F8] hover:bg-[#EDF4EE] dark:hover:bg-[#2C2E3E] cursor-pointer whitespace-nowrap"
                    >
                      Add
                    </button>
                  </form>
                </div>

                {/* Footer Action */}
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onRecordHoldingFromWatchlist(item)}
                    className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] rounded-full bg-[#D6F53C] text-[#14151F] text-sm font-bold hover:brightness-95 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    Record holding
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

interface ResearchNotesSectionProps {
  notes: ResearchNote[];
  legacyNoteText: string;
  onAddNote: (note: Omit<ResearchNote, 'id'>) => ResearchNote;
  onUpdateNote: (note: ResearchNote) => void;
  onDeleteNote: (id: string) => void;
  onClearLegacyNote: () => void;
}

export function ResearchNotesSection({
  notes,
  legacyNoteText,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onClearLegacyNote,
}: ResearchNotesSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [pinnedOnly, setPinnedOnly] = useState(false);

  // Slide-over editor state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<ResearchNote | null>(null);
  const [title, setTitle] = useState('');
  const [linkedOption, setLinkedOption] = useState<AssetClass | 'General'>('General');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [sourceUrl, setSourceUrl] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [body, setBody] = useState('');
  const [pinned, setPinned] = useState(false);

  const openNewDrawer = () => {
    setEditingNote(null);
    setTitle('');
    setLinkedOption('General');
    setDate(new Date().toISOString().slice(0, 10));
    setSourceUrl('');
    setTagsInput('');
    setBody('');
    setPinned(false);
    setDrawerOpen(true);
  };

  const openEditDrawer = (note: ResearchNote) => {
    setEditingNote(note);
    setTitle(note.title);
    setLinkedOption(note.linkedOption);
    setDate(note.date);
    setSourceUrl(note.sourceUrl || '');
    setTagsInput(note.tags.join(', '));
    setBody(note.body);
    setPinned(note.pinned);
    setDrawerOpen(true);
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 10);

    const payload: Omit<ResearchNote, 'id'> = {
      title: title.trim(),
      linkedOption,
      date: date || new Date().toISOString().slice(0, 10),
      sourceUrl: sourceUrl.trim() || undefined,
      tags,
      body: body.trim(),
      pinned,
    };

    if (editingNote) {
      onUpdateNote({ ...payload, id: editingNote.id });
    } else {
      onAddNote(payload);
    }
    setDrawerOpen(false);
  };

  const importLegacyNote = () => {
    if (!legacyNoteText.trim()) return;
    onAddNote({
      title: 'Saved investment note',
      linkedOption: 'General',
      date: new Date().toISOString().slice(0, 10),
      tags: ['Imported'],
      body: legacyNoteText.trim(),
      pinned: true,
    });
    onClearLegacyNote();
  };

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...notes]
      .filter((n) => {
        if (pinnedOnly && !n.pinned) return false;
        if (!q) return true;
        return (
          n.title.toLowerCase().includes(q) ||
          n.body.toLowerCase().includes(q) ||
          n.linkedOption.toLowerCase().includes(q) ||
          n.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.date.localeCompare(a.date);
      });
  }, [notes, searchQuery, pinnedOnly]);

  return (
    <section id="inv-notes" className="scroll-mt-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#14151F] dark:text-[#F4F4F8]">
            Research notes
          </h2>
          <p className="text-sm text-[#4A525D] dark:text-[#B4B8C8]">
            Save source links, auction notes, and rate comparisons in structured cards.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewDrawer}
          className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] rounded-full bg-[#D6F53C] text-[#14151F] text-sm font-bold hover:brightness-95 transition-all cursor-pointer self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          New note
        </button>
      </div>

      {/* Legacy note migration banner if user had old free-text notes */}
      {legacyNoteText.trim().length > 0 && (
        <div className="rounded-[20px] bg-white dark:bg-[#1D1F2B] border border-[#D9E6DC] dark:border-[#2C2E3E] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <p className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
              Previous scratchpad note found
            </p>
            <p className="text-[13px] text-[#4A525D] dark:text-[#B4B8C8] line-clamp-2">
              {legacyNoteText}
            </p>
          </div>
          <button
            type="button"
            onClick={importLegacyNote}
            className="px-5 min-h-[44px] rounded-full bg-[#5B3DF5] text-white text-sm font-bold shrink-0 cursor-pointer"
          >
            Convert to note card
          </button>
        </div>
      )}

      {/* Search & Pin Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#4A525D] dark:text-[#B4B8C8] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes by title, tag, or option..."
            aria-label="Search research notes"
            className="w-full min-h-[44px] rounded-full border border-[#D9E6DC] dark:border-[#2C2E3E] bg-white dark:bg-[#1D1F2B] pl-11 pr-4 text-sm text-[#14151F] dark:text-[#F4F4F8]"
          />
        </div>
        <button
          type="button"
          onClick={() => setPinnedOnly((p) => !p)}
          className={`inline-flex items-center justify-center gap-2 px-5 min-h-[44px] rounded-full border text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            pinnedOnly
              ? 'bg-[#5B3DF5] border-[#5B3DF5] text-white'
              : 'bg-white dark:bg-[#1D1F2B] border-[#D9E6DC] dark:border-[#2C2E3E] text-[#14151F] dark:text-[#F4F4F8]'
          }`}
        >
          <Pin className="w-4 h-4" aria-hidden="true" />
          Pinned only
        </button>
      </div>

      {/* Notes Cards */}
      {filteredNotes.length === 0 ? (
        <div className="rounded-[24px] bg-white dark:bg-[#1D1F2B] border border-[#D9E6DC] dark:border-[#2C2E3E] p-6 sm:p-8 text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-[#BFF2C4] text-[#14151F] flex items-center justify-center mx-auto">
            <FileText className="w-6 h-6" aria-hidden="true" />
          </div>
          <h3 className="text-lg font-extrabold text-[#14151F] dark:text-[#F4F4F8]">
            {notes.length === 0 ? 'No research notes yet' : 'No matching notes'}
          </h3>
          <p className="text-sm text-[#4A525D] dark:text-[#B4B8C8] max-w-md mx-auto">
            {notes.length === 0
              ? 'Save your findings on CIC MMF fact sheets, CBK auctions, SACCO AGMs, or stock research in organized cards.'
              : 'Try clearing your search or turning off the pinned filter.'}
          </p>
          {notes.length === 0 && (
            <button
              type="button"
              onClick={openNewDrawer}
              className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] rounded-full bg-[#5B3DF5] text-white text-sm font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Create first note
            </button>
          )}
        </div>
      ) : (
        <div className="columns-1 md:columns-2 gap-5 space-y-5">
          {filteredNotes.map((note) => {
            const safeUrl = sanitizeSafeUrl(note.sourceUrl);
            return (
              <article
                key={note.id}
                className="break-inside-avoid rounded-[24px] bg-white dark:bg-[#1D1F2B] border border-[#D9E6DC] dark:border-[#2C2E3E] p-5 sm:p-6 space-y-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md motion-reduce:hover:translate-y-0"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-[#5B3DF5] dark:text-[#A996FF]">
                      {note.linkedOption} · {formatDisplayDate(note.date)}
                    </p>
                    <h3 className="mt-1 text-base font-extrabold text-[#14151F] dark:text-[#F4F4F8]">
                      {note.title}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => onUpdateNote({ ...note, pinned: !note.pinned })}
                    aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
                    className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                      note.pinned
                        ? 'bg-[#D6F53C] text-[#14151F]'
                        : 'text-[#4A525D] dark:text-[#B4B8C8] hover:bg-[#EDF4EE] dark:hover:bg-[#14151F]'
                    }`}
                  >
                    {note.pinned ? (
                      <PinOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Pin className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <p className="text-sm text-[#14151F] dark:text-[#F4F4F8] whitespace-pre-wrap leading-relaxed">
                  {note.body}
                </p>

                {safeUrl && (
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#5B3DF5] dark:text-[#A996FF] hover:underline break-all"
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    Source link
                  </a>
                )}

                {note.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {note.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-[#EDF4EE] dark:bg-[#14151F] border border-[#D9E6DC] dark:border-[#2C2E3E] px-3 py-1 text-[13px] font-medium text-[#14151F] dark:text-[#F4F4F8]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="pt-2 border-t border-[#D9E6DC] dark:border-[#2C2E3E] flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => openEditDrawer(note)}
                    className="px-4 min-h-[44px] rounded-full text-sm font-semibold text-[#14151F] dark:text-[#F4F4F8] hover:bg-[#EDF4EE] dark:hover:bg-[#14151F] cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteNote(note.id)}
                    aria-label={`Delete ${note.title}`}
                    className="w-11 h-11 rounded-full flex items-center justify-center text-[#4A525D] dark:text-[#B4B8C8] hover:text-[#C2410C] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Slide-over Note Editor */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#14151F]/50"
          role="dialog"
          aria-modal="true"
          aria-label={editingNote ? 'Edit research note' : 'New research note'}
        >
          <form
            onSubmit={handleSaveNote}
            className="w-full max-w-[480px] h-full bg-white dark:bg-[#1D1F2B] border-l border-[#D9E6DC] dark:border-[#2C2E3E] p-6 overflow-y-auto flex flex-col justify-between gap-5 shadow-2xl"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-extrabold text-[#14151F] dark:text-[#F4F4F8]">
                  {editingNote ? 'Edit research note' : 'New research note'}
                </h3>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close note editor"
                  className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-[#EDF4EE] dark:hover:bg-[#14151F] cursor-pointer"
                >
                  <X className="w-5 h-5 text-[#4A525D] dark:text-[#B4B8C8]" />
                </button>
              </div>

              <label className="block space-y-1.5">
                <span className="block text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                  Title
                </span>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. CIC MMF Q4 fact sheet check"
                  className="w-full min-h-[44px] rounded-[12px] border border-[#D9E6DC] dark:border-[#2C2E3E] bg-[#EDF4EE]/50 dark:bg-[#14151F] px-3.5 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1.5">
                  <span className="block text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                    Linked option
                  </span>
                  <select
                    value={linkedOption}
                    onChange={(e) =>
                      setLinkedOption(e.target.value as AssetClass | 'General')
                    }
                    className="w-full min-h-[44px] rounded-[12px] border border-[#D9E6DC] dark:border-[#2C2E3E] bg-[#EDF4EE]/50 dark:bg-[#14151F] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                  >
                    <option value="General">General</option>
                    {ASSET_CLASSES.map((ac) => (
                      <option key={ac} value={ac}>
                        {ac}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="block text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                    Date
                  </span>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full min-h-[44px] rounded-[12px] border border-[#D9E6DC] dark:border-[#2C2E3E] bg-[#EDF4EE]/50 dark:bg-[#14151F] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="block text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                  Source URL (optional)
                </span>
                <input
                  type="url"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full min-h-[44px] rounded-[12px] border border-[#D9E6DC] dark:border-[#2C2E3E] bg-[#EDF4EE]/50 dark:bg-[#14151F] px-3.5 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                  Tags (comma-separated)
                </span>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="e.g. CMA, fees, M-Pesa"
                  className="w-full min-h-[44px] rounded-[12px] border border-[#D9E6DC] dark:border-[#2C2E3E] bg-[#EDF4EE]/50 dark:bg-[#14151F] px-3.5 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                  Note body
                </span>
                <textarea
                  rows={6}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write what you verified, provider answers, or follow-up points..."
                  className="w-full rounded-[14px] border border-[#D9E6DC] dark:border-[#2C2E3E] bg-[#EDF4EE]/50 dark:bg-[#14151F] p-3.5 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                />
              </label>

              <label className="inline-flex items-center gap-2.5 min-h-[44px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="w-4 h-4 accent-[#5B3DF5]"
                />
                <span className="text-sm font-semibold text-[#14151F] dark:text-[#F4F4F8]">
                  Pin this note to the top
                </span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#D9E6DC] dark:border-[#2C2E3E]">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="px-5 min-h-[44px] rounded-full text-sm font-semibold text-[#4A525D] dark:text-[#B4B8C8] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 min-h-[44px] rounded-full bg-[#D6F53C] text-[#14151F] text-sm font-bold cursor-pointer"
              >
                Save note
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
