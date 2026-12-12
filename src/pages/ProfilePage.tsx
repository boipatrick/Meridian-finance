import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  HeartPulse,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { useLife } from '../context/LifeContext';
import { PersonalProfile } from '../types/finance';
import { maskCurrency } from '../utils/calculations';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ProfilePage() {
  const { user, state, totals, setActiveAspect, setIsSettingsOpen } = useFinance();
  const { profile, updateProfile, tasks, pillars } = useLife();

  const [draft, setDraft] = useState<PersonalProfile>(profile);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDraft(profile);
  }, [profile]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile(draft);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2200);
  };

  const initials = getInitials(draft.fullName || profile.fullName);
  const openTaskCount = tasks.filter((t) => !t.completed).length;
  const isMasked = state.settings.privacyMasked;

  return (
    <div className="w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#6A6C7A] dark:text-[#A0A3B5]">
            Personal Profile · Synced across your hub
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#14151F] dark:text-[#F4F4F8]">
            {profile.fullName}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setActiveAspect('overview')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] hover:border-[#5B3DF5] text-xs sm:text-sm font-semibold text-[#14151F] dark:text-[#F4F4F8] transition-colors cursor-pointer"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to Overview</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Identity Summary Column */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-[24px] bg-[#5B3DF5] text-white p-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-[#D6F53C] text-[#14151F] text-xl font-bold flex items-center justify-center shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <h2 className="text-xl font-bold truncate">{profile.fullName}</h2>
                <p className="text-xs text-white/80 truncate">
                  {profile.tagline || 'Personal Hub'}
                </p>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-white/15 space-y-2.5 text-xs text-white/90">
              <p className="flex items-center gap-2.5">
                <Mail size={14} className="text-[#D6F53C] shrink-0" aria-hidden="true" />
                <span className="truncate">{user?.email || 'Local device profile'}</span>
              </p>
              {profile.location && (
                <p className="flex items-center gap-2.5">
                  <MapPin size={14} className="text-[#D6F53C] shrink-0" aria-hidden="true" />
                  <span className="truncate">{profile.location}</span>
                </p>
              )}
              {profile.phone && (
                <p className="flex items-center gap-2.5 tabular-nums">
                  <Phone size={14} className="text-[#D6F53C] shrink-0" aria-hidden="true" />
                  <span>{profile.phone}</span>
                </p>
              )}
              {profile.birthday && (
                <p className="flex items-center gap-2.5 tabular-nums">
                  <Calendar size={14} className="text-[#D6F53C] shrink-0" aria-hidden="true" />
                  <span>Born {profile.birthday}</span>
                </p>
              )}
              {profile.bloodGroup && (
                <p className="flex items-center gap-2.5">
                  <HeartPulse size={14} className="text-[#D6F53C] shrink-0" aria-hidden="true" />
                  <span>Blood group {profile.bloodGroup}</span>
                </p>
              )}
            </div>
          </div>

          {/* Hub Quick Stats */}
          <div className="rounded-[24px] bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
              Across your hub
            </h3>
            <div className="divide-y divide-[#ECECF4] dark:divide-[#27293B] text-xs">
              <div className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-[#6A6C7A] dark:text-[#A0A3B5]">Finance Net Worth</span>
                <span className="font-bold text-[#14151F] dark:text-[#F4F4F8] tabular-nums">
                  {maskCurrency(totals.netWorth, isMasked)}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-[#6A6C7A] dark:text-[#A0A3B5]">Open To-Do tasks</span>
                <span className="font-bold text-[#14151F] dark:text-[#F4F4F8] tabular-nums">
                  {openTaskCount}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-[#6A6C7A] dark:text-[#A0A3B5]">Habits streak</span>
                <span className="font-bold text-[#14151F] dark:text-[#F4F4F8] tabular-nums">
                  {pillars.habits.metricValue} {pillars.habits.metricUnit}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#EFEBFD] dark:bg-[#222436] hover:bg-[#E4E0F7] dark:hover:bg-[#2C2E42] text-[#5B3DF5] dark:text-[#A996FF] text-xs font-semibold transition-colors cursor-pointer"
            >
              <ShieldCheck size={15} aria-hidden="true" />
              <span>Security, PIN & Cloud Sync</span>
            </button>
          </div>
        </div>

        {/* Right Editable Personal Profile Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-8 rounded-[24px] bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] p-6 sm:p-7 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#14151F] dark:text-[#F4F4F8]">
                Personal details
              </h2>
              <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                Updates your name in the top bar, overview greeting, and personal card.
              </p>
            </div>
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B3DF5] dark:text-[#D6F53C]">
                <UserCheck size={14} aria-hidden="true" />
                <span>Profile saved</span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-full-name"
                className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5"
              >
                Full name
              </label>
              <input
                id="profile-full-name"
                type="text"
                required
                maxLength={80}
                value={draft.fullName}
                onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
                className="w-full rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] px-3.5 py-2.5 text-sm text-[#14151F] dark:text-[#F4F4F8] focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-preferred-name"
                className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5"
              >
                Greeting name
              </label>
              <input
                id="profile-preferred-name"
                type="text"
                required
                maxLength={40}
                value={draft.preferredName}
                onChange={(e) =>
                  setDraft({ ...draft, preferredName: e.target.value })
                }
                className="w-full rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] px-3.5 py-2.5 text-sm text-[#14151F] dark:text-[#F4F4F8] focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-tagline"
                className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5"
              >
                Hub subtitle
              </label>
              <input
                id="profile-tagline"
                type="text"
                maxLength={60}
                value={draft.tagline}
                onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                placeholder="e.g. Personal Hub"
                className="w-full rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] px-3.5 py-2.5 text-sm text-[#14151F] dark:text-[#F4F4F8] focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-location"
                className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5"
              >
                City / Location
              </label>
              <input
                id="profile-location"
                type="text"
                maxLength={80}
                value={draft.location}
                onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                placeholder="e.g. Nairobi, Kenya"
                className="w-full rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] px-3.5 py-2.5 text-sm text-[#14151F] dark:text-[#F4F4F8] focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-phone"
                className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5"
              >
                Phone number
              </label>
              <input
                id="profile-phone"
                type="tel"
                maxLength={32}
                value={draft.phone}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                placeholder="+254 ..."
                className="w-full rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] px-3.5 py-2.5 text-sm tabular-nums text-[#14151F] dark:text-[#F4F4F8] focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-birthday"
                className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5"
              >
                Date of birth
              </label>
              <input
                id="profile-birthday"
                type="date"
                value={draft.birthday}
                onChange={(e) => setDraft({ ...draft, birthday: e.target.value })}
                className="w-full rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] px-3.5 py-2.5 text-sm tabular-nums text-[#14151F] dark:text-[#F4F4F8] focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-blood"
                className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5"
              >
                Blood group (optional)
              </label>
              <input
                id="profile-blood"
                type="text"
                maxLength={12}
                value={draft.bloodGroup}
                onChange={(e) =>
                  setDraft({ ...draft, bloodGroup: e.target.value })
                }
                placeholder="e.g. O+"
                className="w-full rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] px-3.5 py-2.5 text-sm text-[#14151F] dark:text-[#F4F4F8] focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-emergency"
                className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5"
              >
                Emergency contact (optional)
              </label>
              <input
                id="profile-emergency"
                type="text"
                maxLength={100}
                value={draft.emergencyContact}
                onChange={(e) =>
                  setDraft({ ...draft, emergencyContact: e.target.value })
                }
                placeholder="Name & phone"
                className="w-full rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] px-3.5 py-2.5 text-sm text-[#14151F] dark:text-[#F4F4F8] focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-vision"
              className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5"
            >
              Personal vision / North Star
            </label>
            <textarea
              id="profile-vision"
              rows={3}
              maxLength={600}
              value={draft.vision}
              onChange={(e) => setDraft({ ...draft, vision: e.target.value })}
              placeholder="What you are building toward across finance, health, and life..."
              className="w-full rounded-[16px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] p-3.5 text-sm text-[#14151F] dark:text-[#F4F4F8] focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-full bg-[#D6F53C] hover:bg-[#cceb2e] text-[#14151F] text-sm font-semibold transition-colors cursor-pointer"
            >
              Save profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
